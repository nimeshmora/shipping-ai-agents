#!/usr/bin/env python3
# crowd.py: pretend to be N people asking questions at the same time, for testing.
#   python3 crowd.py 12 60     12 people, for 60 seconds, each asks again as soon as they get an answer
# Each fake person uses its own X-Forwarded-For, so the one-question-at-a-time rule applies per person.
import json, random, sys, threading, time, urllib.request

URL = 'http://127.0.0.1:30080/api/ask'
QUESTIONS = ['Why is the sky blue?', 'How do plants make food?', 'What is a GPU?', 'Explain rain to a child.',
             'Why do cats purr?', 'How does a fridge stay cold?', 'What is Kubernetes in one paragraph?',
             'Give me three tips for better sleep.', 'Why is the sea salty?', 'How do airplanes stay up?']
people, seconds = int(sys.argv[1]), int(sys.argv[2])
end = time.time() + seconds
done, lock = [], threading.Lock()

def person(i):
    while time.time() < end:
        req = urllib.request.Request(URL, json.dumps({'question': random.choice(QUESTIONS)}).encode(),
                                     {'Content-Type': 'application/json', 'X-Forwarded-For': f'10.9.0.{i}'})
        try:
            with urllib.request.urlopen(req, timeout=180) as r:
                for line in r:
                    if line.startswith(b'data: '):
                        ev = json.loads(line[6:])
                        if ev['type'] == 'done':
                            with lock:
                                done.append(ev['receipt'])
        except Exception as e:
            print('person', i, e)
            time.sleep(2)
        time.sleep(random.uniform(0.5, 3))

ts = [threading.Thread(target=person, args=(i,)) for i in range(people)]
[t.start() for t in ts]; [t.join() for t in ts]
print(f'{len(done)} answers from {people} people in {seconds} s')
for k in ['wait_ms', 'prefill_ms', 'tokens_per_s', 'batch_mates', 'energy_j']:
    v = sorted(r[k] for r in done if r.get(k) is not None)
    if v:
        print(f'{k:14} median {v[len(v)//2]}  min {v[0]}  max {v[-1]}')
