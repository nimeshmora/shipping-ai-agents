#!/usr/bin/env python3
# gpu_summary.py: the GPU results per language, from ../gpu-energy/results.jsonl and its answers/ folder.
# For each language: tokens per answer, seconds, GPU energy per answer, how many answers hit the
# token limit, and how much of each answer was really written in that language.
import glob, json, os, re, statistics

HERE = os.path.dirname(os.path.abspath(__file__))
GE = os.path.join(HERE, '..', 'gpu-energy')
LANGS = [('en', 'English'), ('si', 'Sinhala'), ('ta', 'Tamil'), ('hi', 'Hindi'),
         ('es', 'Spanish'), ('zh', 'Chinese'), ('ar', 'Arabic')]
SCRIPT = {'si': r'[඀-෿]', 'ta': r'[஀-௿]', 'hi': r'[ऀ-ॿ]',
          'zh': r'[一-鿿]', 'ar': r'[؀-ۿ]'}
ES = set('el la los las que de del en es un una para por con como se no más pero'.split())
EN = set('the is are of to and in that for with as this it be on or can you'.split())

def share(lang, text):
    """How much of an answer is in the asked language (0 to 1). Code blocks are left out."""
    text = re.sub(r'```.*?```', ' ', text, flags=re.S)
    if lang in SCRIPT:
        # Count every character of the script (vowel signs are not "letters" to Python),
        # against those plus the letters of any other script, such as English words.
        ours = len(re.findall(SCRIPT[lang], text))
        other = len(re.findall(r'[^\W\d_]', re.sub(SCRIPT[lang], '', text)))
        return ours / (ours + other) if ours + other else 0
    words = re.findall(r'[a-záéíóúñü]+', text.lower())
    es, en = sum(w in ES for w in words), sum(w in EN for w in words)
    if es + en == 0:
        return 0
    return es / (es + en) if lang == 'es' else en / (es + en)

rows = [json.loads(l) for l in open(os.path.join(GE, 'results.jsonl'))]
idle = [r['watts'] for r in rows if r['kind'] == 'idle']
print('Idle (W):', ', '.join(str(w) for w in idle))
print(f"\n{'language':<9} {'runs':>4} {'tokens/answer':>13} {'Wh/answer':>9} {'x English':>9} {'tok/s (all)':>11} {'capped':>6} {'in language':>11}")
base = None
for code, name in LANGS:
    runs = [r for r in rows if r['kind'] == 'run' and r.get('label') == code]
    if not runs:
        continue
    wh = statistics.median(r['wh_per_answer'] for r in runs)
    base = base or (wh if code == 'en' else None)
    tok = statistics.median(r['out_tokens'] / r['answers'] for r in runs)
    tps = statistics.median(r['out_tokens'] / r['seconds'] for r in runs)
    capped = sum(r.get('capped', 0) for r in runs)
    shares = []
    for f in glob.glob(os.path.join(GE, 'answers', f'{code}-users-*-run-*.jsonl')):
        shares += [share(code, json.loads(l)['answer']) for l in open(f, encoding='utf-8')]
    lang_ok = f'{100 * statistics.mean(shares):.0f}%' if shares else '-'
    times = f'{wh / base:.1f}x' if base else '-'
    print(f'{name:<9} {len(runs):>4} {tok:>13.0f} {wh:>9.4f} {times:>9} {tps:>11.1f} {capped:>3}/{48 * len(runs):<3} {lang_ok:>11}')
print('\nMedians of the runs. "in language" is the share of letters in the asked script (for English and Spanish, common words).')
