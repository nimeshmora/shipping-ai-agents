# The Glass AI Server: gateway
#
# Sits in front of the vLLM pods. Every question goes through here, so it can
# time each step and show it live:
#   waiting for a seat -> sent to a pod -> prefill (first token) -> answer -> done
#
# Seats: each vLLM pod runs with --max-num-seqs N, and the gateway never sends a pod
# more than N questions at once. So when you wait, you wait here, where it can be timed.
#
# Energy: the GPU's own energy counter (NVML) is read every 0.2 s. The energy used in
# each 0.2 s is split between the questions being answered, by how many tokens each
# one handled in that slice. Idle power while you are served is included.
import asyncio, ctypes, json, math, os, re, ssl, time, uuid
from collections import deque

import httpx
from fastapi import FastAPI, Request
from fastapi.responses import FileResponse, JSONResponse, StreamingResponse

NAMESPACE = os.environ.get('NAMESPACE', 'glass')
SERVICE = os.environ.get('VLLM_SERVICE', 'vllm')
VLLM_PORT = int(os.environ.get('GLASS_VLLM_PORT', '8000'))   # not VLLM_PORT: Kubernetes sets that one for a Service named vllm
STATIC_PODS = [u for u in os.environ.get('VLLM_URLS', '').split(',') if u]  # for testing without Kubernetes
SEATS = int(os.environ.get('SEATS_PER_POD', '8'))
MAX_TOKENS = int(os.environ.get('MAX_TOKENS', '400'))
MAX_CHARS = int(os.environ.get('MAX_CHARS', '400'))
PER_IP_MINUTE = int(os.environ.get("PER_IP_MINUTE", "6"))
MAX_QUEUE = int(os.environ.get('MAX_QUEUE', '200'))
SYSTEM = os.environ.get('SYSTEM_PROMPT', 'You are a helpful assistant. Answer in plain, simple English, in under 150 words.')
HERE = os.path.dirname(os.path.abspath(__file__))
WEB = os.environ.get('WEB_DIR', os.path.join(HERE, 'web'))

app = FastAPI()
client = httpx.AsyncClient(timeout=httpx.Timeout(120, connect=5))

# ---------------- GPU energy (NVML through ctypes) ----------------
class GPU:
    def __init__(self):
        self.ok = False
        try:
            self.nv = ctypes.CDLL('libnvidia-ml.so.1')
            if self.nv.nvmlInit_v2() != 0:
                return
            self.h = ctypes.c_void_p()
            if self.nv.nvmlDeviceGetHandleByIndex_v2(0, ctypes.byref(self.h)) != 0:
                return
            name = ctypes.create_string_buffer(96)
            self.nv.nvmlDeviceGetName(self.h, name, 96)
            self.name = name.value.decode()
            self.ok = self.energy_mj() is not None
        except OSError:
            pass

    def energy_mj(self):
        e = ctypes.c_ulonglong()
        return e.value if self.nv.nvmlDeviceGetTotalEnergyConsumption(self.h, ctypes.byref(e)) == 0 else None

    def power_w(self):
        p = ctypes.c_uint()
        return p.value / 1000 if self.nv.nvmlDeviceGetPowerUsage(self.h, ctypes.byref(p)) == 0 else None

    def util(self):
        class U(ctypes.Structure):
            _fields_ = [('gpu', ctypes.c_uint), ('memory', ctypes.c_uint)]
        u = U()
        return u.gpu if self.nv.nvmlDeviceGetUtilizationRates(self.h, ctypes.byref(u)) == 0 else None

    def mem(self):
        class M(ctypes.Structure):
            _fields_ = [('total', ctypes.c_ulonglong), ('free', ctypes.c_ulonglong), ('used', ctypes.c_ulonglong)]
        m = M()
        return (m.used, m.total) if self.nv.nvmlDeviceGetMemoryInfo(self.h, ctypes.byref(m)) == 0 else (None, None)

gpu = GPU()

# ---------------- state ----------------
class Pod:
    def __init__(self, name, url):
        self.name, self.url = name, url
        self.ready = False
        self.terminating = False
        self.model = None
        self.block_size = None
        self.gpu_blocks = None
        self.kv_pct = None
        self.running = None
        self.waiting = None
        self.seats_used = 0
        self.first_seen = time.time()

class Ask:
    def __init__(self, ip, question):
        self.id = uuid.uuid4().hex[:8]
        self.ip = ip
        self.question = question
        self.phase = 'waiting'          # waiting -> prefill -> answering -> done / failed
        self.pod = None
        self.t_arrive = time.time()
        self.t_sent = self.t_first = self.t_done = None
        self.prompt_tokens = None
        self.prompt_tokens_estimated = False
        self.answer_tokens = 0
        self.tick_tokens = 0             # tokens handled since the last energy tick
        self.energy_j = 0.0
        self.watts = []
        self.batch_mates = set()
        self.max_batch = 0
        self.events = asyncio.Queue()

pods = {}            # name -> Pod
queue = deque()      # Ask objects waiting for a seat
active = {}          # id -> Ask (sent to a pod, not finished)
recent = deque(maxlen=40)   # finished asks, for the live view
ip_log = {}          # ip -> deque of times
seat_free = asyncio.Condition()
stats = {'served': 0, 'failed': 0, 'energy_j': 0.0, 'idle_j': 0.0, 'power_w': None, 'util': None,
         'mem_used': None, 'mem_total': None, 'started': time.time()}
power_hist = deque(maxlen=150)   # (time, watts) for the last 30 s

# ---------------- finding the vLLM pods ----------------
SA = '/var/run/secrets/kubernetes.io/serviceaccount'

async def list_endpoints():
    if STATIC_PODS:
        return [(f'pod-{i}', u, True, False) for i, u in enumerate(STATIC_PODS)]
    token = open(f'{SA}/token').read()
    ctx = ssl.create_default_context(cafile=f'{SA}/ca.crt')
    url = (f'https://kubernetes.default.svc/apis/discovery.k8s.io/v1/namespaces/{NAMESPACE}'
           f'/endpointslices?labelSelector=kubernetes.io/service-name={SERVICE}')
    async with httpx.AsyncClient(verify=ctx, timeout=5) as k:
        r = await k.get(url, headers={'Authorization': f'Bearer {token}'})
        r.raise_for_status()
    out = []
    for s in r.json().get('items', []):
        for ep in s.get('endpoints') or []:
            c = ep.get('conditions', {})
            name = (ep.get('targetRef') or {}).get('name', ep['addresses'][0])
            out.append((name, f'http://{ep["addresses"][0]}:{VLLM_PORT}', bool(c.get('ready')), bool(c.get('terminating'))))
    return out

def metric(text, name):
    m = re.search(r'^' + re.escape(name) + r'(?:\{[^}]*\})?\s+([0-9.eE+-]+)\s*$', text, re.M)
    return float(m.group(1)) if m else None

async def watch_pods():
    while True:
        try:
            found = await list_endpoints()
            names = set()
            for name, url, ready, term in found:
                names.add(name)
                p = pods.get(name) or Pod(name, url)
                p.url, p.ready, p.terminating = url, ready, term
                pods[name] = p
            for name in list(pods):
                if name not in names:
                    p = pods[name]
                    p.ready, p.terminating = False, True
                    if p.seats_used == 0:
                        del pods[name]
            for p in list(pods.values()):
                if not p.ready:
                    continue
                try:
                    if p.model is None:
                        r = await client.get(p.url + '/v1/models', timeout=3)
                        d = r.json()['data'][0]
                        p.model = d.get('root') or d['id']
                    r = await client.get(p.url + '/metrics', timeout=3)
                    t = r.text
                    p.kv_pct = metric(t, 'vllm:kv_cache_usage_perc')
                    if p.kv_pct is None:
                        p.kv_pct = metric(t, 'vllm:gpu_cache_usage_perc')
                    p.running = metric(t, 'vllm:num_requests_running')
                    p.waiting = metric(t, 'vllm:num_requests_waiting')
                    m = re.search(r'^vllm:cache_config_info\{([^}]*)\}', t, re.M)
                    if m:
                        lab = dict(re.findall(r'(\w+)="([^"]*)"', m.group(1)))
                        if lab.get('block_size', '').isdigit():
                            p.block_size = int(lab['block_size'])
                        if lab.get('num_gpu_blocks', '').isdigit():
                            p.gpu_blocks = int(lab['num_gpu_blocks'])
                except Exception:
                    pass
            async with seat_free:
                seat_free.notify_all()
        except Exception as e:
            print('watch_pods:', repr(e), flush=True)
        await asyncio.sleep(0.5)

# ---------------- energy ticks ----------------
async def energy_ticks():
    last = gpu.energy_mj() if gpu.ok else None
    while True:
        await asyncio.sleep(0.2)
        if not gpu.ok:
            continue
        now = time.time()
        e = gpu.energy_mj()
        w = gpu.power_w()
        stats['power_w'], stats['util'] = w, gpu.util()
        stats['mem_used'], stats['mem_total'] = gpu.mem()
        power_hist.append((now, w))
        if e is None or last is None:
            last = e
            continue
        j = (e - last) / 1000
        last = e
        stats['energy_j'] += j
        busy = [a for a in active.values() if a.tick_tokens > 0]
        total = sum(a.tick_tokens for a in busy)
        if total == 0:
            stats['idle_j'] += j
        for a in busy:
            a.energy_j += j * a.tick_tokens / total
        for a in active.values():
            a.tick_tokens = 0
            if w is not None:
                a.watts.append(w)

# ---------------- seats ----------------
def free_pod():
    best = None
    for p in pods.values():
        if p.ready and not p.terminating and p.seats_used < SEATS:
            if best is None or p.seats_used < best.seats_used:
                best = p
    return best

async def take_seat(a):
    async with seat_free:
        while True:
            if queue and queue[0] is a:
                p = free_pod()
                if p:
                    queue.popleft()
                    p.seats_used += 1
                    seat_free.notify_all()
                    return p
            await seat_free.wait()

async def give_seat(p):
    async with seat_free:
        p.seats_used -= 1
        seat_free.notify_all()

# ---------------- one question ----------------
def receipt(a, p):
    total_tokens = (a.prompt_tokens or 0) + a.answer_tokens
    blocks = math.ceil(total_tokens / p.block_size) if p.block_size else None
    decode_s = (a.t_done - a.t_first) if a.t_first else None
    return {
        'id': a.id, 'model': p.model, 'pod': p.name,
        'wait_ms': round((a.t_sent - a.t_arrive) * 1000),
        'prefill_ms': round((a.t_first - a.t_sent) * 1000) if a.t_first else None,
        'answer_ms': round(decode_s * 1000) if decode_s is not None else None,
        'total_ms': round((a.t_done - a.t_arrive) * 1000),
        'prompt_tokens': a.prompt_tokens, 'prompt_tokens_estimated': a.prompt_tokens_estimated,
        'answer_tokens': a.answer_tokens,
        'tokens_per_s': round(a.answer_tokens / decode_s, 1) if decode_s else None,
        'batch_mates': len(a.batch_mates), 'max_batch': a.max_batch,
        'kv_blocks': blocks, 'block_size': p.block_size, 'gpu_blocks': p.gpu_blocks,
        'energy_j': round(a.energy_j, 2) if gpu.ok else None,
        'energy_mwh': round(a.energy_j / 3.6, 3) if gpu.ok else None,
        'avg_watts': round(sum(a.watts) / len(a.watts), 1) if a.watts else None,
        'gpu': gpu.name if gpu.ok else None,
    }

async def run_ask(a):
    def send(**ev):
        a.events.put_nowait(ev)
    send(type='hello', id=a.id, position=max(0, queue.index(a)) if a in queue else 0)
    p = await take_seat(a)
    a.pod, a.t_sent = p.name, time.time()
    active[a.id] = a
    for b in active.values():
        if b is not a:
            b.batch_mates.add(a.id)
            a.batch_mates.add(b.id)
    try:
        messages = [{'role': 'system', 'content': SYSTEM}, {'role': 'user', 'content': a.question}]
        try:
            r = await client.post(p.url + '/tokenize', json={'model': 'glass', 'messages': messages,
                                  'add_generation_prompt': True}, timeout=5)
            a.prompt_tokens = r.json()['count']
        except Exception:
            a.prompt_tokens, a.prompt_tokens_estimated = max(1, len(a.question) // 4) + 30, True
        a.phase = 'prefill'
        send(type='sent', pod=p.name, model=p.model, wait_ms=round((a.t_sent - a.t_arrive) * 1000),
             prompt_tokens=a.prompt_tokens, seats=SEATS, seats_used=p.seats_used)
        body = {'model': 'glass', 'messages': messages, 'max_tokens': MAX_TOKENS, 'temperature': 0.7,
                'stream': True, 'stream_options': {'include_usage': True, 'continuous_usage_stats': True},
                'chat_template_kwargs': {'enable_thinking': False}}
        async with client.stream('POST', p.url + '/v1/chat/completions', json=body) as r:
            r.raise_for_status()
            async for line in r.aiter_lines():
                if not line.startswith('data: ') or line == 'data: [DONE]':
                    continue
                d = json.loads(line[6:])
                u = d.get('usage') or {}
                text = ''
                if d.get('choices'):
                    text = d['choices'][0].get('delta', {}).get('content') or ''
                n = u.get('completion_tokens')
                if u.get('prompt_tokens'):
                    a.prompt_tokens, a.prompt_tokens_estimated = u['prompt_tokens'], False
                new = (n - a.answer_tokens) if n is not None else (1 if text else 0)
                if new > 0 and a.t_first is None:
                    a.t_first = time.time()
                    a.phase = 'answering'
                    a.tick_tokens += a.prompt_tokens or 0
                    send(type='first', prefill_ms=round((a.t_first - a.t_sent) * 1000), prompt_tokens=a.prompt_tokens)
                if new > 0:
                    a.answer_tokens += new
                    a.tick_tokens += new
                a.max_batch = max(a.max_batch, sum(1 for b in active.values() if b.pod == p.name))
                if text:
                    send(type='token', text=text, n=a.answer_tokens)
        a.t_done = time.time()
        await asyncio.sleep(0.25)   # let the last energy tick count this answer's tokens
        a.phase = 'done'
        stats['served'] += 1
        send(type='done', receipt=receipt(a, p))
    except Exception as e:
        a.phase, a.t_done = 'failed', time.time()
        stats['failed'] += 1
        send(type='error', message='The AI server had a problem with this one. Try again in a moment.')
        print('ask failed:', a.id, repr(e), flush=True)
    finally:
        active.pop(a.id, None)
        recent.append(a)
        await give_seat(p)
        send(type='end')

@app.post('/api/ask')
async def ask(request: Request):
    data = await request.json()
    q = str(data.get('question', '')).strip()
    if not q:
        return JSONResponse({'error': 'Type a question first.'}, 400)
    if len(q) > MAX_CHARS:
        return JSONResponse({'error': f'Please keep it under {MAX_CHARS} characters.'}, 400)
    ip = request.headers.get('x-forwarded-for', request.client.host).split(',')[0].strip()
    now = time.time()
    log = ip_log.setdefault(ip, deque())
    while log and now - log[0] > 60:
        log.popleft()
    if len(log) >= PER_IP_MINUTE:
        return JSONResponse({'error': 'That is a lot of questions in one minute. Wait a little and try again.'}, 429)
    if any(x.ip == ip for x in list(queue) + list(active.values())):
        return JSONResponse({'error': 'Your last question is still being answered.'}, 429)
    if len(queue) >= MAX_QUEUE:
        return JSONResponse({'error': 'The queue is full right now. Try again in a minute.'}, 503)
    log.append(now)
    a = Ask(ip, q)
    queue.append(a)
    asyncio.create_task(run_ask(a))

    async def stream():
        while True:
            ev = await a.events.get()
            if ev['type'] == 'end':
                break
            yield f'data: {json.dumps(ev)}\n\n'
    return StreamingResponse(stream(), media_type='text/event-stream', headers={'Cache-Control': 'no-cache', 'X-Accel-Buffering': 'no'})

def snapshot():
    now = time.time()
    def dot(a):
        return {'id': a.id, 'phase': a.phase, 'pod': a.pod, 'tokens': a.answer_tokens}
    return {
        'now': now,
        'pods': [{'name': p.name, 'model': p.model, 'ready': p.ready, 'terminating': p.terminating,
                  'seats': SEATS, 'seats_used': p.seats_used, 'kv_pct': p.kv_pct,
                  'block_size': p.block_size, 'gpu_blocks': p.gpu_blocks,
                  'vllm_running': p.running, 'vllm_waiting': p.waiting} for p in pods.values()],
        'queue': [dot(a) for a in queue],
        'active': [dot(a) for a in active.values()],
        'recent': [dot(a) for a in recent if a.t_done and now - a.t_done < 3],
        'gpu': {'name': gpu.name if gpu.ok else None, 'power_w': stats['power_w'], 'util': stats['util'],
                'mem_used': stats['mem_used'], 'mem_total': stats['mem_total']},
        'power': [round(w, 1) for t, w in power_hist if w is not None],
        'served': stats['served'],
    }

@app.get('/api/live')
async def live(request: Request):
    async def stream():
        while not await request.is_disconnected():
            yield f'data: {json.dumps(snapshot())}\n\n'
            await asyncio.sleep(0.25)
    return StreamingResponse(stream(), media_type='text/event-stream', headers={'Cache-Control': 'no-cache', 'X-Accel-Buffering': 'no'})

@app.get('/api/state')
async def state():
    return snapshot() | {'stats': stats}

@app.get('/healthz')
async def healthz():
    return {'ok': True}

@app.get('/')
async def index():
    return FileResponse(os.path.join(WEB, 'index.html'))

@app.on_event('startup')
async def start():
    print('GPU energy counter:', gpu.name if gpu.ok else 'not available', flush=True)
    asyncio.create_task(watch_pods())
    asyncio.create_task(energy_ticks())
