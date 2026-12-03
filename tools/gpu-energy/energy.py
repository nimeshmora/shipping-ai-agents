#!/usr/bin/env python3
# energy.py: how much energy does the GPU use to answer questions?
#
# It reads the GPU's own energy counter (NVML, in millijoules) before and after a run,
# and also reads the power draw 10 times a second as a second check.
# It talks to NVML through ctypes, so nothing needs to be installed. Ollama must be running.
#
#   python3 energy.py info              what GPU this is, and whether it has an energy counter
#   python3 energy.py idle 300          GPU energy over 300 seconds of doing nothing
#   python3 energy.py run 1             every question, one at a time (1 user)
#   python3 energy.py run 16            the same questions, 16 users asking at once
#   python3 energy.py summary           a table of every run in results.jsonl
#
# Optional settings (environment variables):
#   QUESTIONS=path/to/file.txt   ask these questions instead of questions.txt
#   LABEL=si                     a name for this set of questions, saved with each run (e.g. a language)
#   NUM_PREDICT=1024             the most tokens an answer may have (default 512)
#   NUM_CTX=4096                 the model's context: question plus answer must fit (default 2048)
#
# Every result is added to results.jsonl. Every answer is saved in answers/.
import ctypes, json, os, queue, statistics, subprocess, sys, threading, time, urllib.error, urllib.request

MODEL = os.environ.get('MODEL', 'llama3.1:8b-instruct-q4_K_M')
OLLAMA = os.environ.get('OLLAMA', 'http://localhost:11434')
HERE = os.path.dirname(os.path.abspath(__file__))
RESULTS = os.path.join(HERE, 'results.jsonl')
QUESTIONS = os.environ.get('QUESTIONS', os.path.join(HERE, 'questions.txt'))
LABEL = os.environ.get('LABEL', '')
OPTIONS = {'temperature': 0, 'seed': 42, 'num_predict': int(os.environ.get('NUM_PREDICT', 512)), 'num_ctx': int(os.environ.get('NUM_CTX', 2048))}

# ---- NVML (the library nvidia-smi uses) ----
nv = ctypes.CDLL('libnvidia-ml.so.1')
assert nv.nvmlInit_v2() == 0, 'could not start NVML'
gpu = ctypes.c_void_p()
assert nv.nvmlDeviceGetHandleByIndex_v2(0, ctypes.byref(gpu)) == 0

class Util(ctypes.Structure):
    _fields_ = [('gpu', ctypes.c_uint), ('memory', ctypes.c_uint)]

def energy_mj():
    e = ctypes.c_ulonglong()
    rc = nv.nvmlDeviceGetTotalEnergyConsumption(gpu, ctypes.byref(e))
    return e.value if rc == 0 else None

def power_w():
    p = ctypes.c_uint()
    nv.nvmlDeviceGetPowerUsage(gpu, ctypes.byref(p))
    return p.value / 1000

def util_pct():
    u = Util()
    nv.nvmlDeviceGetUtilizationRates(gpu, ctypes.byref(u))
    return u.gpu

class Meter:
    """Energy from the counter, plus power samples every 0.1 s as a cross-check."""
    def __enter__(self):
        self.samples = []
        self.stop = threading.Event()
        self.t0 = time.time()
        self.e0 = energy_mj()
        self.th = threading.Thread(target=self._sample, daemon=True)
        self.th.start()
        return self
    def _sample(self):
        while not self.stop.is_set():
            self.samples.append((time.time(), power_w(), util_pct()))
            time.sleep(0.1)
    def __exit__(self, *a):
        self.e1 = energy_mj()
        self.t1 = time.time()
        self.stop.set(); self.th.join()
        s = self.samples
        self.seconds = self.t1 - self.t0
        self.joules = (self.e1 - self.e0) / 1000 if self.e0 is not None else None
        self.joules_sampled = sum((b[0] - a[0]) * (a[1] + b[1]) / 2 for a, b in zip(s, s[1:]))
        self.watts_avg = statistics.mean(x[1] for x in s)
        self.watts_max = max(x[1] for x in s)
        self.util_avg = statistics.mean(x[2] for x in s)

def text(buf_fn, size=96):
    b = ctypes.create_string_buffer(size)
    buf_fn(b)
    return b.value.decode()

def save(rec):
    with open(RESULTS, 'a') as f:
        f.write(json.dumps(rec) + '\n')

def last_idle_watts():
    if not os.path.exists(RESULTS):
        return None
    idle = [json.loads(l) for l in open(RESULTS) if '"idle"' in l]
    return idle[-1]['watts'] if idle else None

# ---- Ollama ----
RETRIES = []  # every failed attempt, so the results say how many requests had to be asked again

def ask(question, tries=3):
    body = {'model': MODEL, 'messages': [{'role': 'user', 'content': question}],
            'stream': False, 'keep_alive': -1, 'options': OPTIONS}
    for attempt in range(1, tries + 1):
        req = urllib.request.Request(OLLAMA + '/api/chat', json.dumps(body).encode(),
                                     {'Content-Type': 'application/json'})
        try:
            with urllib.request.urlopen(req, timeout=1800) as r:
                return json.loads(r.read())
        except urllib.error.URLError as e:
            RETRIES.append({'question': question[:60], 'attempt': attempt, 'error': str(e)})
            print(f'  request failed ({e}), attempt {attempt} of {tries}', flush=True)
            if attempt == tries:
                raise
            time.sleep(2)

def questions():
    return [l.strip() for l in open(QUESTIONS, encoding='utf-8') if l.strip() and not l.startswith('#')]

# ---- commands ----
def info():
    print('GPU          :', text(lambda b: nv.nvmlDeviceGetName(gpu, b, 96)))
    print('Driver       :', text(lambda b: nv.nvmlSystemGetDriverVersion(b, 80), 80))
    lim = ctypes.c_uint(); nv.nvmlDeviceGetEnforcedPowerLimit(gpu, ctypes.byref(lim))
    print('Power limit  :', lim.value / 1000, 'W')
    print('Power now    :', power_w(), 'W')
    e = energy_mj()
    print('Energy count :', 'not supported on this GPU' if e is None else f'{e} mJ since the driver loaded')
    rapl = '/sys/class/powercap/intel-rapl:0/energy_uj'
    print('CPU energy   :', 'readable (RAPL)' if os.access(rapl, os.R_OK) else 'not readable on this machine')
    print('Model        :', MODEL, OPTIONS)

def idle(seconds):
    print(f'Measuring {seconds} s of idle GPU. Do not run anything else...')
    with Meter() as m:
        time.sleep(seconds)
    w = m.joules / m.seconds
    rec = {'kind': 'idle', 'seconds': round(m.seconds, 1), 'joules': round(m.joules, 1), 'watts': round(w, 2),
           'watts_sampled': round(m.joules_sampled / m.seconds, 2), 'when': time.strftime('%Y-%m-%d %H:%M:%S %Z')}
    save(rec)
    print(f'Idle: {m.joules:.0f} J over {m.seconds:.0f} s = {w:.2f} W (sampled: {rec["watts_sampled"]} W)')

def run(users):
    qs = questions()
    print(f'Warm-up (loads the model if it is not loaded yet)...')
    ask('Say OK.')
    todo = queue.Queue()
    for i, q in enumerate(qs):
        todo.put((i, q))
    out = [None] * len(qs)
    def worker():
        while True:
            try:
                i, q = todo.get_nowait()
            except queue.Empty:
                return
            t = time.time()
            r = ask(q)
            out[i] = (q, r, time.time() - t)
    RETRIES.clear()
    print(f'{len(qs)} questions{" (" + LABEL + ")" if LABEL else ""}, {users} user(s) at once, model {MODEL}...')
    with Meter() as m:
        th = [threading.Thread(target=worker) for _ in range(users)]
        [t.start() for t in th]; [t.join() for t in th]
    n = len(qs)
    out_tokens = sum(r['eval_count'] for _, r, _ in out)
    in_tokens = sum(r.get('prompt_eval_count', 0) for _, r, _ in out)
    idle_w = last_idle_watts()
    extra = (m.joules - idle_w * m.seconds) if idle_w is not None else None
    wh = m.joules / 3600
    past = [json.loads(l) for l in open(RESULTS)] if os.path.exists(RESULTS) else []
    run_no = 1 + sum(1 for r in past if r['kind'] == 'run' and r['users'] == users and r.get('label', '') == LABEL)
    rec = {'kind': 'run', 'users': users, 'run': run_no, 'model': MODEL, 'answers': n,
           'label': LABEL, 'num_predict': OPTIONS['num_predict'],
           'retries': len(RETRIES),
           'capped': sum(1 for _, r, _ in out if r['eval_count'] >= OPTIONS['num_predict']),
           'out_tokens': out_tokens, 'in_tokens': in_tokens, 'seconds': round(m.seconds, 1),
           'joules': round(m.joules, 1), 'joules_sampled': round(m.joules_sampled, 1),
           'watts_avg': round(m.watts_avg, 1), 'watts_max': round(m.watts_max, 1), 'gpu_util_avg': round(m.util_avg, 1),
           'idle_watts': idle_w, 'joules_above_idle': round(extra, 1) if extra is not None else None,
           'wh_per_answer': round(wh / n, 4), 'wh_per_1000_tokens': round(wh / out_tokens * 1000, 4),
           'wh_per_answer_above_idle': round(extra / 3600 / n, 4) if extra is not None else None,
           'answer_seconds_median': round(statistics.median(x[2] for x in out), 1),
           'when': time.strftime('%Y-%m-%d %H:%M:%S %Z')}
    save(rec)
    os.makedirs(os.path.join(HERE, 'answers'), exist_ok=True)
    name = (f'{LABEL}-' if LABEL else '') + f'users-{users}-run-{run_no}'
    with open(os.path.join(HERE, 'answers', name + '.txt'), 'w', encoding='utf-8') as f:
        for q, r, s in out:
            f.write(f'Q: {q}\n[{r["eval_count"]} tokens, {s:.1f} s]\n{r["message"]["content"]}\n\n')
    with open(os.path.join(HERE, 'answers', name + '.jsonl'), 'w', encoding='utf-8') as f:
        for q, r, s in out:
            f.write(json.dumps({'q': q, 'in_tokens': r.get('prompt_eval_count', 0), 'out_tokens': r['eval_count'],
                                'seconds': round(s, 2), 'answer': r['message']['content']}, ensure_ascii=False) + '\n')
    print(f'Done in {m.seconds:.0f} s. {n} answers, {out_tokens} tokens written.')
    print(f'GPU energy      : {m.joules:.0f} J = {wh:.2f} Wh (power samples say {m.joules_sampled:.0f} J)')
    print(f'Average power   : {m.watts_avg:.0f} W (max {m.watts_max:.0f} W), GPU busy {m.util_avg:.0f}% on average')
    print(f'Per answer      : {wh / n:.3f} Wh')
    print(f'Per 1000 tokens : {wh / out_tokens * 1000:.3f} Wh')
    if extra is not None:
        print(f'Above idle      : {extra / 3600 / n:.3f} Wh per answer (idle was {idle_w} W)')

def summary():
    rows = [json.loads(l) for l in open(RESULTS)]
    for r in rows:
        if r['kind'] == 'idle':
            print(f"idle   {r['seconds']:>6} s  {r['watts']:>6} W")
    print(f"{'label':>5} {'users':>5} {'run':>3} {'answers':>7} {'tokens':>6} {'secs':>6} {'avg W':>6} {'Wh':>6} {'Wh/answer':>9} {'above idle':>10} {'Wh/1k tok':>9}")
    for r in rows:
        if r['kind'] == 'run':
            print(f"{r.get('label', ''):>5} {r['users']:>5} {r['run']:>3} {r['answers']:>7} {r['out_tokens']:>6} {r['seconds']:>6} {r['watts_avg']:>6} "
                  f"{r['joules'] / 3600:>6.2f} {r['wh_per_answer']:>9.4f} {r['wh_per_answer_above_idle'] or 0:>10.4f} {r['wh_per_1000_tokens']:>9.4f}")

if __name__ == '__main__':
    cmd = sys.argv[1] if len(sys.argv) > 1 else 'info'
    if cmd == 'info': info()
    elif cmd == 'idle': idle(int(sys.argv[2]) if len(sys.argv) > 2 else 300)
    elif cmd == 'run': run(int(sys.argv[2]) if len(sys.argv) > 2 else 1)
    elif cmd == 'summary': summary()
    else: print(__doc__ or 'see the top of this file')
