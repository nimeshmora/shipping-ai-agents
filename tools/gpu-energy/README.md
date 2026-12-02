# gpu-energy

Measures how much energy the GPU uses to answer questions with a local model on Ollama.

It reads the GPU's own energy counter (NVML) before and after each run, and reads the power draw
10 times a second as a second check. It only sees the GPU. CPU, memory, fans, power supply and
cooling are not measured.

```bash
python3 energy.py info      # the GPU, and whether it has an energy counter
python3 energy.py idle 300  # 5 minutes of the GPU doing nothing, with the model loaded
python3 energy.py run 1     # the 48 questions in questions.txt, one at a time
python3 energy.py run 16    # the same questions, 16 at a time
python3 energy.py summary
```

Needs an NVIDIA GPU (Volta or newer for the energy counter), Python 3 and Ollama with the model pulled.
Set `MODEL=...` to use another model. For `run 16`, start Ollama with `OLLAMA_NUM_PARALLEL=16`.
