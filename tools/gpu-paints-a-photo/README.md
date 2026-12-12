# gpu-paints-a-photo

The code from [Bench Log #9: What is CUDA? I made a GPU paint a photo](https://nimeshmora.github.io/shipping-ai-agents/engine-room/logs/what-is-cuda/).

| File | What it does |
|---|---|
| `paint.cu` | Blurs a photo. Every pixel gets its own GPU thread, and every block of threads writes down which SM ran it and when (`notes.csv`). `cpu` and `one` run the same work on one CPU core or one GPU thread. |
| `replay.html` | Plays `notes.csv` back in the browser: the photo filling in, tile by tile, coloured by SM. |
| `rules.cu` | Two GPU rules, measured: an `if` that splits a warp, and reading memory in the wrong order. |
| `matmul.cu` | A 2048 x 2048 matrix multiply on one CPU core, a simple CUDA kernel and cuBLAS. |
| `ask.sh` | Asks a model in Ollama one question with CUDA off (`0`) or on (`99`) and prints tokens per second. |

## Run it

You need an NVIDIA GPU, its driver, and Docker with GPU support. You don't need CUDA installed: NVIDIA's container has the compiler.

```bash
mkdir -p ~/cuda && cd ~/cuda
R=https://raw.githubusercontent.com/nimeshmora/shipping-ai-agents/main/tools/gpu-paints-a-photo
for f in paint.cu rules.cu matmul.cu replay.html ask.sh; do wget -q $R/$f; done
wget -q https://raw.githubusercontent.com/nothings/stb/master/stb_image.h https://raw.githubusercontent.com/nothings/stb/master/stb_image_write.h
wget -q -O earthrise.jpg 'https://images-assets.nasa.gov/image/as08-14-2383/as08-14-2383~large.jpg'

alias cuda='docker run --rm --gpus all --entrypoint= -v $PWD:/w -w /w nvidia/cuda:12.6.3-devel-ubuntu24.04'
cuda nvcc -O3 -arch=sm_75 -o paint paint.cu
cuda ./paint earthrise.jpg        # all GPU threads, writes painted.png and notes.csv
cuda ./paint earthrise.jpg cpu    # one CPU core
cuda ./paint earthrise.jpg one    # one GPU thread (slow, about 8 s on a T4)

cuda nvcc -O3 -arch=sm_75 -o rules rules.cu && cuda ./rules
cuda nvcc -O3 -arch=sm_75 -o matmul matmul.cu -lcublas && cuda ./matmul
```

Put the `alias` line on its own line. Bash reads a whole line before it runs it, so an alias defined and used on the same line isn't found.

`-arch=sm_75` is for a T4. Use `sm_86` for an RTX 30xx or A10, `sm_89` for an L4 or RTX 40xx.

To watch the replay, serve the folder and open `replay.html` (it needs `notes.csv` and the photo next to it):

```bash
python3 -m http.server 8080
```

Then open `http://<server-ip>:8080/replay.html`, with port 8080 open to your own IP only.

For `ask.sh` you need Ollama: `ollama pull llama3.2:3b`, then `bash ask.sh 0` and `bash ask.sh 99`.

The photo is NASA's Apollo 8 Earthrise (AS08-14-2383), public domain. `stb_image.h` and `stb_image_write.h` are by Sean Barrett, public domain / MIT.
