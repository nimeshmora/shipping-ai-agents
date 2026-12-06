// GPU vs CPU: where each one wins, and where each one loses.
//
// Four tests, each run on the CPU (1 core and all cores) and on the GPU:
//   1. mandelbrot  : 4096 x 4096 fractal, every pixel independent
//   2. brighten    : y = 1.5 * x + 0.25 on 1,000 .. 100,000,000 numbers
//   3. chain       : one chain of 100,000,000 steps, each needs the last
//   4. many chains : 1,048,576 separate chains of 2,000 steps
// Results on a Tesla T4: Bench Log #7 (engine-room/logs/gpu-vs-cpu/).
//
// Fair play:
//   - GPU times include copying data to the GPU and back ("end to end"); the GPU-only time is shown too.
//   - The CPU uses every core where the work can be split (std::thread), and 1 core as well.
//   - Every timing is the median of several runs, after a warm-up.
//   - Every GPU result is checked against the CPU result. Fused multiply-add is turned off on both sides
//     (nvcc --fmad=false, host -ffp-contract=off), so the floating-point answers are bit-for-bit the same.
//
// Build on the GPU server:  nvcc -O3 -arch=sm_75 --fmad=false -Xcompiler -ffp-contract=off -o bench bench.cu
// Build on a Mac (CPU only): clang++ -O3 -std=c++17 -ffp-contract=off -x c++ -o bench_cpu bench.cu
#include <algorithm>
#include <chrono>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <functional>
#include <thread>
#include <vector>

#ifdef __CUDACC__
#include <cuda_runtime.h>
#define CK(x) do { cudaError_t e = (x); if (e != cudaSuccess) { std::fprintf(stderr, "CUDA error %s at %s:%d\n", cudaGetErrorString(e), __FILE__, __LINE__); std::exit(1); } } while (0)
#define HD __host__ __device__
#else
#define HD
#endif

using clk = std::chrono::steady_clock;
static double ms_since(clk::time_point t) { return std::chrono::duration<double, std::milli>(clk::now() - t).count(); }

static int NT = (int)std::max(1u, std::thread::hardware_concurrency());
static FILE* CSV = nullptr;

// Split [0, n) across all CPU cores.
template <class F> static void par_for(long n, F f) {
  std::vector<std::thread> th;
  long chunk = (n + NT - 1) / NT;
  for (int t = 0; t < NT; t++) {
    long a = t * chunk, b = std::min(n, a + chunk);
    if (a < b) th.emplace_back([=] { for (long i = a; i < b; i++) f(i); });
  }
  for (auto& x : th) x.join();
}

// Median time of `reps` runs, after one warm-up run.
static double median_ms(int reps, const std::function<double()>& run) {
  run();
  std::vector<double> t;
  for (int i = 0; i < reps; i++) t.push_back(run());
  std::sort(t.begin(), t.end());
  return t[t.size() / 2];
}

static void row(const char* test, const char* size, const char* who, double ms) {
  std::printf("  %-12s %-14s %-22s %14.4f ms\n", test, size, who, ms);
  if (CSV) std::fprintf(CSV, "%s,%s,%s,%.4f\n", test, size, who, ms);
}

// ---------- the maths, shared by CPU and GPU ----------
static const int MW = 4096, MH = 4096, MAXIT = 255;

HD inline unsigned char mandel(int px, int py) {
  float cx = -2.0f + 3.0f * px / MW, cy = -1.5f + 3.0f * py / MH;
  float x = 0.0f, y = 0.0f;
  int i = 0;
  while (i < MAXIT && x * x + y * y <= 4.0f) {
    float xt = x * x - y * y + cx;
    y = 2.0f * x * y + cy;
    x = xt;
    i++;
  }
  return (unsigned char)i;
}

HD inline float logistic(float x, long steps) {  // each step needs the one before it
  for (long s = 0; s < steps; s++) x = 3.9f * x * (1.0f - x);
  return x;
}

HD inline float start_of(long chain) { return 0.1f + 0.8f * (float)(chain % 100003) / 100003.0f; }

#ifdef __CUDACC__
__global__ void k_mandel(unsigned char* out) {
  int px = blockIdx.x * blockDim.x + threadIdx.x, py = blockIdx.y * blockDim.y + threadIdx.y;
  if (px < MW && py < MH) out[(long)py * MW + px] = mandel(px, py);
}
__global__ void k_brighten(const float* x, float* y, long n) {
  long i = (long)blockIdx.x * blockDim.x + threadIdx.x;
  if (i < n) y[i] = 1.5f * x[i] + 0.25f;
}
__global__ void k_chain(float* out, float x0, long steps) { *out = logistic(x0, steps); }
__global__ void k_chains(float* out, long chains, long steps) {
  long c = (long)blockIdx.x * blockDim.x + threadIdx.x;
  if (c < chains) out[c] = logistic(start_of(c), steps);
}
static double gpu_ms(const std::function<void()>& f) {  // wall time, including copies, after the GPU is idle
  CK(cudaDeviceSynchronize());
  auto t = clk::now();
  f();
  CK(cudaDeviceSynchronize());
  return ms_since(t);
}
#endif

// ---------- 1. mandelbrot ----------
static void test_mandel(int reps) {
  std::puts("\n1. Mandelbrot 4096 x 4096 (16.8 million independent pixels, up to 255 steps each)");
  long n = (long)MW * MH;
  std::vector<unsigned char> cpu(n), gpu(n);
  row("mandelbrot", "4096x4096", "CPU 1 core", median_ms(reps, [&] {
    auto t = clk::now();
    for (int py = 0; py < MH; py++) for (int px = 0; px < MW; px++) cpu[(long)py * MW + px] = mandel(px, py);
    return ms_since(t);
  }));
  char who[64];
  std::snprintf(who, sizeof who, "CPU %d cores", NT);
  row("mandelbrot", "4096x4096", who, median_ms(reps, [&] {
    auto t = clk::now();
    // rows are dealt out in turn (core 0 gets rows 0, NT, 2*NT...), so every core gets some of the slow middle rows
    par_for(NT, [&](long k) { for (long py = k; py < MH; py += NT) for (int px = 0; px < MW; px++) cpu[py * MW + px] = mandel(px, (int)py); });
    return ms_since(t);
  }));
#ifdef __CUDACC__
  unsigned char* d;
  CK(cudaMalloc(&d, n));
  dim3 b(16, 16), g((MW + 15) / 16, (MH + 15) / 16);
  row("mandelbrot", "4096x4096", "GPU, with copy back", median_ms(reps, [&] {
    return gpu_ms([&] { k_mandel<<<g, b>>>(d); CK(cudaMemcpy(gpu.data(), d, n, cudaMemcpyDeviceToHost)); });
  }));
  row("mandelbrot", "4096x4096", "GPU only", median_ms(reps, [&] { return gpu_ms([&] { k_mandel<<<g, b>>>(d); }); }));
  CK(cudaFree(d));
  long diff = 0;
  for (long i = 0; i < n; i++) diff += cpu[i] != gpu[i];
  std::printf("  check: %ld of %ld pixels differ between CPU and GPU\n", diff, n);
  FILE* f = std::fopen("mandelbrot.pgm", "wb");  // the picture, from the GPU's result
  if (f) { std::fprintf(f, "P5\n%d %d\n255\n", MW, MH); std::fwrite(gpu.data(), 1, n, f); std::fclose(f); }
#endif
}

// ---------- 2. brighten: who wins depends on the size ----------
static void test_brighten(int reps) {
  std::puts("\n2. Brighten: y = 1.5 * x + 0.25, from 1,000 to 100,000,000 numbers");
  const long sizes[] = {1000L, 10000L, 100000L, 1000000L, 10000000L, 100000000L};
  long maxn = sizes[5];
  std::vector<float> x(maxn), y(maxn), yg(maxn);
  for (long i = 0; i < maxn; i++) x[i] = (float)(i % 1000) / 1000.0f;
#ifdef __CUDACC__
  float *dx, *dy;
  CK(cudaMalloc(&dx, maxn * sizeof(float)));
  CK(cudaMalloc(&dy, maxn * sizeof(float)));
#endif
  char who[64];
  std::snprintf(who, sizeof who, "CPU %d cores", NT);
  for (long n : sizes) {
    char sz[32];
    std::snprintf(sz, sizeof sz, "%ld", n);
    int r = n >= 10000000L ? reps : reps * 3;
    row("brighten", sz, "CPU 1 core", median_ms(r, [&] {
      auto t = clk::now();
      for (long i = 0; i < n; i++) y[i] = 1.5f * x[i] + 0.25f;
      return ms_since(t);
    }));
    row("brighten", sz, who, median_ms(r, [&] {
      auto t = clk::now();
      par_for(NT, [&](long k) { long c = (n + NT - 1) / NT, a = k * c, b = std::min(n, a + c); for (long i = a; i < b; i++) y[i] = 1.5f * x[i] + 0.25f; });
      return ms_since(t);
    }));
#ifdef __CUDACC__
    long blocks = (n + 255) / 256;
    row("brighten", sz, "GPU, with copies", median_ms(r, [&] {
      return gpu_ms([&] {
        CK(cudaMemcpy(dx, x.data(), n * sizeof(float), cudaMemcpyHostToDevice));
        k_brighten<<<blocks, 256>>>(dx, dy, n);
        CK(cudaMemcpy(yg.data(), dy, n * sizeof(float), cudaMemcpyDeviceToHost));
      });
    }));
    row("brighten", sz, "GPU only", median_ms(r, [&] { return gpu_ms([&] { k_brighten<<<blocks, 256>>>(dx, dy, n); }); }));
    long diff = 0;
    for (long i = 0; i < n; i++) diff += y[i] != yg[i];
    if (diff) std::printf("  check: %ld of %ld numbers differ\n", diff, n);
#endif
  }
#ifdef __CUDACC__
  CK(cudaFree(dx));
  CK(cudaFree(dy));
  std::puts("  check: CPU and GPU answers compared at every size (a line above would show any difference)");
#endif
}

// ---------- 3. one long chain: nothing to share out ----------
static void test_chain(int reps) {
  const long steps = 100000000L;
  std::puts("\n3. One chain of 100,000,000 steps; each step needs the answer of the one before");
  volatile float sink = 0;
  float cpu = 0;
  row("chain", "100M steps", "CPU 1 core", median_ms(reps, [&] {
    auto t = clk::now();
    cpu = logistic(0.5f, steps);
    sink = cpu;
    return ms_since(t);
  }));
  (void)sink;
#ifdef __CUDACC__
  float* d;
  float gpu = 0;
  CK(cudaMalloc(&d, sizeof(float)));
  row("chain", "100M steps", "GPU 1 thread", median_ms(reps, [&] {
    return gpu_ms([&] { k_chain<<<1, 1>>>(d, 0.5f, steps); CK(cudaMemcpy(&gpu, d, sizeof(float), cudaMemcpyDeviceToHost)); });
  }));
  CK(cudaFree(d));
  std::printf("  check: CPU %.9g, GPU %.9g, %s\n", cpu, gpu, cpu == gpu ? "same" : "DIFFERENT");
#endif
}

// ---------- 4. many separate chains: the same maths, now in parallel ----------
static void test_chains(int reps) {
  const long chains = 1048576L, steps = 2000L;
  std::puts("\n4. 1,048,576 separate chains of 2,000 steps each (same maths as test 3, about 2 billion steps)");
  std::vector<float> cpu(chains), gpu(chains);
  row("many chains", "1M x 2k", "CPU 1 core", median_ms(std::max(1, reps / 2), [&] {
    auto t = clk::now();
    for (long c = 0; c < chains; c++) cpu[c] = logistic(start_of(c), steps);
    return ms_since(t);
  }));
  char who[64];
  std::snprintf(who, sizeof who, "CPU %d cores", NT);
  row("many chains", "1M x 2k", who, median_ms(reps, [&] {
    auto t = clk::now();
    par_for(NT, [&](long k) { for (long c = k; c < chains; c += NT) cpu[c] = logistic(start_of(c), steps); });
    return ms_since(t);
  }));
#ifdef __CUDACC__
  float* d;
  CK(cudaMalloc(&d, chains * sizeof(float)));
  row("many chains", "1M x 2k", "GPU, with copy back", median_ms(reps, [&] {
    return gpu_ms([&] { k_chains<<<(chains + 255) / 256, 256>>>(d, chains, steps); CK(cudaMemcpy(gpu.data(), d, chains * sizeof(float), cudaMemcpyDeviceToHost)); });
  }));
  CK(cudaFree(d));
  long diff = 0;
  for (long i = 0; i < chains; i++) diff += cpu[i] != gpu[i];
  std::printf("  check: %ld of %ld chains differ between CPU and GPU\n", diff, chains);
#endif
}

int main(int argc, char** argv) {
  int reps = argc > 1 ? std::atoi(argv[1]) : 3;
  CSV = std::fopen("results.csv", "w");
  if (CSV) std::fputs("test,size,who,ms\n", CSV);
  std::printf("CPU threads: %d | runs per test: %d (median shown)\n", NT, reps);
#ifdef __CUDACC__
  auto t = clk::now();
  CK(cudaFree(0));  // the first CUDA call wakes the GPU up; timed on its own, not inside any test
  double wake = ms_since(t);
  cudaDeviceProp p;
  CK(cudaGetDeviceProperties(&p, 0));
  std::printf("GPU: %s | %d SMs | %.0f MHz | %.1f GB | waking the GPU (first CUDA call): %.1f ms\n",
              p.name, p.multiProcessorCount, p.clockRate / 1000.0, p.totalGlobalMem / 1073741824.0, wake);
  if (CSV) std::fprintf(CSV, "wake,first CUDA call,GPU,%.4f\n", wake);
#else
  std::puts("GPU: not built with nvcc, CPU tests only");
#endif
  test_mandel(reps);
  test_brighten(reps);
  test_chain(reps);
  test_chains(reps);
  if (CSV) std::fclose(CSV);
  std::puts("\nresults.csv written");
  return 0;
}
