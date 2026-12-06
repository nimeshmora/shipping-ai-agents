# gpu-vs-cpu

One C++/CUDA file with four small tests. Each one runs on the CPU (1 core and all cores) and on the GPU, and checks that both give the same answer.

1. Mandelbrot, 4096 x 4096 pixels. Every pixel is its own job.
2. Brighten: `y = 1.5 * x + 0.25` on 1,000 up to 100,000,000 numbers.
3. One chain of 100,000,000 steps, where each step needs the one before.
4. 1,048,576 separate chains of 2,000 steps each.

GPU times include copying the data to the GPU and back. The time for the GPU work alone is shown too. Each time is the middle (median) of the runs, after one warm-up run. With `./bench 3` that's 3 runs, with two changes: brighten sizes under 10 million get 9 runs because they're so short, and the slow "many chains, CPU 1 core" gets 1 run.

## Run it

You need an NVIDIA GPU and Docker with GPU support. If `nvcc` is already installed you can skip Docker and run the `nvcc` line directly.

```bash
mkdir -p ~/gpu-vs-cpu && cd ~/gpu-vs-cpu
curl -sSfO https://raw.githubusercontent.com/nimeshmora/shipping-ai-agents/main/tools/gpu-vs-cpu/bench.cu
docker run --rm --gpus all -v $PWD:/w -w /w nvidia/cuda:12.6.3-devel-ubuntu24.04 \
  nvcc -O3 -arch=sm_75 --fmad=false -Xcompiler -ffp-contract=off -o bench bench.cu
stdbuf -oL ./bench 3 | tee output.txt
```

`-arch=sm_75` is for a T4. Change it for your card (for example `sm_86` for an RTX 30xx, `sm_89` for an L4 or RTX 40xx).

`--fmad=false` and `-ffp-contract=off` stop both compilers from joining a multiply and an add into one step. That keeps the CPU and GPU answers exactly the same, so the program can compare them bit for bit.

The `3` is how many runs per test. `stdbuf -oL` makes each line show up as soon as it's printed, instead of all at the end.

It writes `results.csv` and `mandelbrot.pgm` (the GPU's picture).

## CPU only

On a machine with no NVIDIA GPU it builds as plain C++ and runs only the CPU side of each test:

```bash
clang++ -O3 -std=c++17 -ffp-contract=off -x c++ -o bench_cpu bench.cu
./bench_cpu 3
```
