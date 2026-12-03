# lang-tokens

Does the same question cost more in some languages? The same 48 questions (from `../gpu-energy/questions.txt`) in English, Sinhala, Tamil, Hindi, Spanish, Chinese and Arabic.

Translation rule, the same for every language: commands and product names (`df -h`, Docker, Kubernetes, git) stay in Latin letters. Everything else is written the way a native speaker would type it, with borrowed tech words in that language's own script.

**Part 1, on any small server (no GPU):** count the tokens with the tokenizers of popular models. Only the tokenizer files are downloaded.

```
pip install tokenizers tiktoken
python3 count.py
```

**Part 2, on an NVIDIA GPU with Ollama:** Llama 3.1 8B answers every question in every language, and `../gpu-energy/energy.py` reads the GPU's energy meter. About 1 hour 45 minutes on a T4.

```
tmux new -s lang './run_gpu.sh'
```

**After the run:** `loops.py` counts the answers that hit the token limit because the model got stuck repeating itself, and how many tokens went into them.

```
cd ../gpu-energy && python3 ../lang-tokens/loops.py
```
