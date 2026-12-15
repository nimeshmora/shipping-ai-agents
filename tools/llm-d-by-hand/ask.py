#!/usr/bin/env python3
"""Send the same questions to two vLLM copies on one GPU, routed one of three ways, and time each answer.

  python3 ask.py random   pick a copy at random (what a plain Kubernetes Service does)
  python3 ask.py rr       take turns, A B A B (round robin)
  python3 ask.py aware    send each handbook to the copy that already has it cached
                          (the idea behind llm-d's prefix-cache-aware scheduler, done by hand)

Options: --questions 240 --inflight 4. Every mode gets the same questions in the same order,
both copies' prefix caches are cleared first, and results go to results-<mode>.csv.
Only the Python standard library is used."""
import argparse, csv, glob, http.client, json, random, threading, time

COPIES = {"A": 8001, "B": 8002}
QUESTIONS = ["How many days of annual leave do engineers get?", "What is the notice period?",
             "How much is the training budget?", "Who approves travel claims?",
             "When can new interns use remote work?", "What changed in the overtime policy?",
             "How often are performance reviews?", "What is the meal allowance?"]
BOOKS = [open(f).read() for f in sorted(glob.glob("handbooks/*.txt"), key=lambda p: int(p.split("/")[-1][:-4]))]

def call(port, method, path, body=None):
    conn = http.client.HTTPConnection("localhost", port, timeout=300)
    conn.request(method, path, body, {"Content-Type": "application/json"})
    return conn, conn.getresponse()

def ask(port, book, question):
    body = json.dumps({"model": "m", "stream": True, "max_tokens": 20, "temperature": 0,
                       "stream_options": {"include_usage": True},
                       "messages": [{"role": "system", "content": BOOKS[book]},
                                    {"role": "user", "content": question}]})
    t0 = time.perf_counter()
    conn, resp = call(port, "POST", "/v1/chat/completions", body)
    first, text, prompt_tokens = None, "", 0
    for raw in resp:
        line = raw.decode().strip()
        if not line.startswith("data: ") or line == "data: [DONE]":
            continue
        msg = json.loads(line[6:])
        if msg.get("usage"):
            prompt_tokens = msg["usage"]["prompt_tokens"]
        for ch in msg.get("choices", []):
            if ch["delta"].get("content"):
                first = first or time.perf_counter()
                text += ch["delta"]["content"]
    end = time.perf_counter()
    conn.close()
    return (first - t0) * 1000, (end - t0) * 1000, prompt_tokens, text.replace("\n", " ")

def prefix_metrics(port):
    conn, resp = call(port, "GET", "/metrics")
    out = {}
    for l in resp.read().decode().splitlines():
        if "prefix_cache" in l and not l.startswith("#"):
            name, val = l.rsplit(" ", 1)
            out[name.split("{")[0]] = float(val)
    conn.close()
    return out

def pct(xs, p):
    xs = sorted(xs)
    return xs[min(len(xs) - 1, int(round(p / 100 * (len(xs) - 1))))]

if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("mode", choices=["random", "rr", "aware"])
    ap.add_argument("--questions", type=int, default=240)
    ap.add_argument("--inflight", type=int, default=4)
    a = ap.parse_args()

    rnd = random.Random(7)                       # same questions, same order, every mode
    work = [(rnd.randrange(len(BOOKS)), rnd.choice(QUESTIONS)) for _ in range(a.questions)]
    pick = random.Random(11)
    owner, load = {}, {"A": 0, "B": 0}           # aware mode: which copy has which handbook
    plan = []
    for i, (book, q) in enumerate(work):
        if a.mode == "random":
            copy = pick.choice("AB")
        elif a.mode == "rr":
            copy = "AB"[i % 2]
        else:
            if book not in owner:                # first sight: the copy holding fewer handbooks
                owner[book] = min(load, key=load.get)
                load[owner[book]] += 1
            copy = owner[book]
        plan.append((i, book, q, copy))

    for port in COPIES.values():                 # warm up, then clear both caches
        ask(port, 0, "hi")
        conn, resp = call(port, "POST", "/reset_prefix_cache"); resp.read(); conn.close()
    before = {c: prefix_metrics(p) for c, p in COPIES.items()}

    rows, lock, nxt = [None] * len(plan), threading.Lock(), iter(plan)
    def worker():
        while True:
            with lock:
                item = next(nxt, None)
            if item is None:
                return
            i, book, q, copy = item
            started = time.perf_counter() - T0
            ttft, total, ptok, text = ask(COPIES[copy], book, q)
            rows[i] = [i + 1, book, copy, round(started * 1000), round(ttft), round(total), ptok, text]
            print(f"{i+1:4d}  handbook {book:2d} -> copy {copy}  first word {ttft:6.0f} ms   {text[:36]}", flush=True)
    T0 = time.perf_counter()
    threads = [threading.Thread(target=worker) for _ in range(a.inflight)]
    [t.start() for t in threads]; [t.join() for t in threads]
    wall = time.perf_counter() - T0

    with open(f"results-{a.mode}.csv", "w", newline="") as f:
        w = csv.writer(f)
        w.writerow(["n", "handbook", "copy", "start_ms", "first_word_ms", "total_ms", "prompt_tokens", "answer"])
        w.writerows(rows)
    t = [r[4] for r in rows]
    print(f"\n{a.mode}: {len(rows)} questions, {a.inflight} in flight, {wall:.1f} s in all")
    print(f"first word  median {pct(t,50)} ms   p90 {pct(t,90)} ms   slowest {max(t)} ms")
    print(f"copy A got {sum(r[2]=='A' for r in rows)}, copy B got {sum(r[2]=='B' for r in rows)}")
    for c, p in COPIES.items():
        after = prefix_metrics(p)
        print(f"copy {c}:", {k: after[k] - before[c].get(k, 0) for k in after})
