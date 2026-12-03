#!/usr/bin/env python3
# loops.py: how many answers got stuck repeating themselves, per language.
#
# An answer that hit the token limit (NUM_PREDICT, 2048 in run_gpu.sh) either had a lot to say,
# or got stuck saying the same few words again and again. Repeated text compresses very well,
# so this squeezes the last 3000 characters of each capped answer with zlib. If it shrinks
# to less than 15% of its size, the answer was looping when it was cut off.
#
#   cd tools/gpu-energy && python3 ../lang-tokens/loops.py
import glob, json, os, zlib

HERE = os.path.dirname(os.path.abspath(__file__))
ANSWERS = os.path.join(HERE, '..', 'gpu-energy', 'answers')
LIMIT = int(os.environ.get('NUM_PREDICT', 2048))

def squeeze(s):
    """Compressed size / raw size. Normal text is about 0.2 to 0.6. A loop is far lower."""
    b = s.encode()
    return len(zlib.compress(b)) / max(1, len(b))

print('lang,answers,looping,tokens_all,tokens_in_loop_answers,share_tokens_in_loops,median_tokens_finished')
for lang in ['en', 'si', 'ta', 'hi', 'es', 'zh', 'ar']:
    a = [json.loads(x) for f in sorted(glob.glob(os.path.join(ANSWERS, f'{lang}-users-16-run-*.jsonl'))) for x in open(f, encoding='utf-8')]
    if not a:
        continue
    loops = [r for r in a if r['out_tokens'] >= LIMIT and squeeze(r['answer'][-3000:]) < 0.15]
    done = sorted(r['out_tokens'] for r in a if r['out_tokens'] < LIMIT)
    total = sum(r['out_tokens'] for r in a)
    in_loops = sum(r['out_tokens'] for r in loops)
    print(lang, len(a), len(loops), total, in_loops, round(in_loops / total, 3), done[len(done) // 2] if done else '', sep=',')
