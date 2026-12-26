# llm-d by hand

The scripts behind [Case File #10: Why llm-d exists](https://nimeshmora.github.io/shipping-ai-agents/engine-room/logs/why-llm-d/).

Two copies of the same model run on one GPU. Twenty long, made-up company handbooks act as the prompts. `ask.py` sends the same questions to the two copies in two ways and times how long each one takes to give its first word:

- `random`: pick a copy at random, like a normal load balancer.
- `aware`: send every question about a handbook to the copy that already has that handbook in its prefix cache. This is the idea behind llm-d's scheduler, done by hand in a few lines.

On my NVIDIA T4, the median first word went from 5,206 ms (random) to 327 ms (aware).

## What you need

An NVIDIA GPU with about 15 GB of memory, Docker with GPU support, Python 3 and the `hf` command. A KodeBox "AI on GPU" server has all of it.

## Steps

```bash
# get the scripts
mkdir -p ~/llmd && cd ~/llmd
for f in start.sh make_handbooks.py ask.py; do
  curl -sO https://raw.githubusercontent.com/nimeshmora/shipping-ai-agents/main/tools/llm-d-by-hand/$f
done
chmod +x start.sh

# download the model and the vLLM image (the image is big, give it a few minutes)
hf download Qwen/Qwen2.5-1.5B-Instruct
docker pull vllm/vllm-openai:latest

# start two copies, each with 40% of the GPU, on ports 8001 and 8002
./start.sh
```

`start.sh` prints each copy's `GPU KV cache size`. Check how many tokens one handbook is, then pick a handbook count that one copy can't hold but two copies can. On a T4 each copy holds 65,536 tokens and a handbook is about 5,000, so I used 20.

```bash
python3 make_handbooks.py 20

# run both tests in the background, so a dropped terminal can't stop them
nohup sh -c 'python3 ask.py random --questions 160 > log-random.txt 2>&1;
             python3 ask.py aware  --questions 160 > log-aware.txt  2>&1' &
tail -f log-random.txt
```

Each test clears both caches first, then sends the same questions in the same order, 4 at a time. At the end it prints the median, p90 and slowest first word, and vLLM's own prefix cache counters for each copy. The full timings go to `results-random.csv` and `results-aware.csv`.

To see the cache with one question, ask the same thing twice:

```bash
python3 -c "import ask
for i in (1, 2): print(ask.ask(8001, 5, 'What is the notice period?')[0], 'ms')"
```

## Clean up

```bash
docker rm -f copy-a copy-b
```

Then stop the server.
