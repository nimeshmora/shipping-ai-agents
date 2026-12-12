// rules.cu: two GPU rules, measured. Same amount of work each time, only one thing changes.
#include <cstdio>

float time_ms(void (*launch)()) {
  cudaEvent_t a, b; float ms;
  cudaEventCreate(&a); cudaEventCreate(&b);
  launch();                      // warm-up run
  cudaEventRecord(a);
  launch();
  cudaEventRecord(b); cudaEventSynchronize(b);
  cudaEventElapsedTime(&ms, a, b);
  return ms;
}

// Rule 1: the 32 threads of a warp move together. If they take different turns at an "if", they wait for each other.
#define LOOPS 1000000
__device__ float path_a(float v) { for (int i = 0; i < LOOPS; i++) v = v * 1.0001f + 0.5f; return v; }
__device__ float path_b(float v) { for (int i = 0; i < LOOPS; i++) v = v * 0.9999f - 0.5f; return v; }

__global__ void same_way(float* out)    { int i = blockIdx.x * blockDim.x + threadIdx.x; out[i] = path_a(i); }
__global__ void split_in_warp(float* out){ int i = blockIdx.x * blockDim.x + threadIdx.x; out[i] = (i % 2) ? path_a(i) : path_b(i); }
__global__ void split_by_warp(float* out){ int i = blockIdx.x * blockDim.x + threadIdx.x; out[i] = ((i / 32) % 2) ? path_a(i) : path_b(i); }

// Rule 2: memory is fast when the threads of a warp read addresses next to each other.
#define N 8192
__global__ void read_side_by_side(const float* m, float* out) { // thread i reads column i: neighbours read neighbours
  int i = blockIdx.x * blockDim.x + threadIdx.x; float s = 0;
  for (int row = 0; row < N; row++) s += m[row * N + i];
  out[i] = s;
}
__global__ void read_far_apart(const float* m, float* out) {    // thread i reads row i: neighbours are 32 KB apart
  int i = blockIdx.x * blockDim.x + threadIdx.x; float s = 0;
  for (int col = 0; col < N; col++) s += m[i * N + col];
  out[i] = s;
}

float *d_out, *d_m;
void run_same()  { same_way<<<160, 256>>>(d_out); }
void run_split() { split_in_warp<<<160, 256>>>(d_out); }
void run_byw()   { split_by_warp<<<160, 256>>>(d_out); }
void run_near()  { read_side_by_side<<<N / 256, 256>>>(d_m, d_out); }
void run_far()   { read_far_apart<<<N / 256, 256>>>(d_m, d_out); }

int main() {
  cudaMalloc(&d_out, N * sizeof(float));
  cudaMalloc(&d_m, (size_t)N * N * sizeof(float));
  cudaMemset(d_m, 0, (size_t)N * N * sizeof(float));
  printf("Rule 1, an if inside a warp (40,960 threads, %d steps each)\n", LOOPS);
  printf("  everyone takes the same path:        %8.2f ms\n", time_ms(run_same));
  printf("  odd and even threads split:          %8.2f ms\n", time_ms(run_split));
  printf("  whole warps split, not inside one:   %8.2f ms\n", time_ms(run_byw));
  printf("Rule 2, reading a %d x %d table (%.0f MB) in two orders\n", N, N, (double)N * N * 4 / 1e6);
  printf("  neighbour threads read neighbours:   %8.2f ms\n", time_ms(run_near));
  printf("  neighbour threads read far apart:    %8.2f ms\n", time_ms(run_far));
  return 0;
}
