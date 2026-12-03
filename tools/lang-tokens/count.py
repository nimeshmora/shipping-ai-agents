#!/usr/bin/env python3
# count.py: how many tokens does the same question take in different languages?
#
# It counts tokens for the 48 questions in questions/<lang>.txt with the tokenizers of
# several popular models. It only downloads each model's tokenizer file (a few MB), never
# the model, so it runs on any small CPU server. No GPU needed.
#
#   pip install tokenizers tiktoken
#   python3 count.py            prints the tables and writes results.csv and per-question.csv
import csv, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
LANGS = [('en', 'English'), ('si', 'Sinhala'), ('ta', 'Tamil'), ('hi', 'Hindi'),
         ('es', 'Spanish'), ('zh', 'Chinese'), ('ar', 'Arabic')]

# Tokenizers from Hugging Face. These copies don't need a login. Only tokenizer.json is downloaded.
HF = [('Llama 3.1', 'unsloth/Meta-Llama-3.1-8B-Instruct'),
      ('Qwen 2.5', 'Qwen/Qwen2.5-7B-Instruct'),
      ('Gemma 2', 'unsloth/gemma-2-9b-it'),
      ('Mistral 7B v0.3', 'unsloth/mistral-7b-instruct-v0.3'),
      ('DeepSeek V3', 'deepseek-ai/DeepSeek-V3')]
# OpenAI's tokenizers are published in the tiktoken library.
OPENAI = [('GPT-4o (o200k)', 'o200k_base'), ('GPT-4 (cl100k)', 'cl100k_base')]

def questions(lang):
    return [l.rstrip('\n') for l in open(os.path.join(HERE, 'questions', f'{lang}.txt'), encoding='utf-8') if l.strip()]

def load():
    out = []
    from tokenizers import Tokenizer
    for name, repo in HF:
        try:
            t = Tokenizer.from_pretrained(repo)
            out.append((name, lambda s, t=t: len(t.encode(s, add_special_tokens=False).ids)))
        except Exception as e:
            print(f'skipped {name} ({repo}): {e}', file=sys.stderr)
    import tiktoken
    for name, enc in OPENAI:
        try:
            t = tiktoken.get_encoding(enc)
            out.append((name, lambda s, t=t: len(t.encode(s))))
        except Exception as e:
            print(f'skipped {name}: {e}', file=sys.stderr)
    return out

def main():
    qs = {code: questions(code) for code, _ in LANGS}
    n = len(qs['en'])
    assert all(len(v) == n for v in qs.values()), 'every language needs the same number of questions'
    toks = load()

    # Size of the text itself
    print(f'{n} questions in each language\n')
    print(f"{'language':<9} {'characters':>10} {'UTF-8 bytes':>11} {'words':>6}")
    for code, name in LANGS:
        text = qs[code]
        print(f"{name:<9} {sum(len(q) for q in text):>10} {sum(len(q.encode()) for q in text):>11} {sum(len(q.split()) for q in text):>6}")

    # Tokens, and how many times English
    rows, per_q = [], []
    totals = {}
    for tname, count in toks:
        for code, name in LANGS:
            c = [count(q) for q in qs[code]]
            totals[(tname, code)] = sum(c)
            for i, x in enumerate(c):
                per_q.append({'tokenizer': tname, 'lang': code, 'question': i + 1, 'tokens': x})
    print('\nTokens for all questions, and how many times English it is')
    w = max(len(t) for t, _ in toks) + 1
    print(f"{'tokenizer':<{w}}" + ''.join(f'{name:>15}' for _, name in LANGS))
    for tname, _ in toks:
        en = totals[(tname, 'en')]
        cells = ''.join(f"{totals[(tname, code)]:>7} ({totals[(tname, code)] / en:4.1f}x)" for code, _ in LANGS)
        print(f'{tname:<{w}}{cells}')
        for code, name in LANGS:
            rows.append({'tokenizer': tname, 'lang': code, 'language': name, 'tokens': totals[(tname, code)],
                         'tokens_per_question': round(totals[(tname, code)] / n, 1), 'times_english': round(totals[(tname, code)] / en, 2)})

    with open(os.path.join(HERE, 'results.csv'), 'w', newline='') as f:
        wr = csv.DictWriter(f, fieldnames=list(rows[0])); wr.writeheader(); wr.writerows(rows)
    with open(os.path.join(HERE, 'per-question.csv'), 'w', newline='') as f:
        wr = csv.DictWriter(f, fieldnames=list(per_q[0])); wr.writeheader(); wr.writerows(per_q)
    print('\nSaved results.csv and per-question.csv')

if __name__ == '__main__':
    main()
