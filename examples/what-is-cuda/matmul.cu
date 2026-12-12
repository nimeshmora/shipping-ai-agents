// matmul.cu: the job AI does all day. Multiply two 2048 x 2048 tables of numbers.
//   1 CPU core, a simple CUDA kernel, and cuBLAS (NVIDIA's tuned version that PyTorch uses).
#include <chrono>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <cublas_v2.h>
#define N 2048

__global__ void matmul(const float* a, const float* b, float* c) { // one thread = one number of the answer
  int row = blockIdx.y * 16 + threadIdx.y, col = blockIdx.x * 16 + threadIdx.x;
  float s = 0;
  for (int k = 0; k < N; k++) s += a[row * N + k] * b[k * N + col];
  c[row * N + col] = s;
}

int main() {
  size_t bytes = (size_t)N * N * sizeof(float);
  float *a = (float*)malloc(bytes), *b = (float*)malloc(bytes), *c = (float*)calloc(N * N, sizeof(float));
  for (int i = 0; i < N * N; i++) { a[i] = rand() / (float)RAND_MAX; b[i] = rand() / (float)RAND_MAX; }
  double flops = 2.0 * N * N * N;
  printf("%d x %d times %d x %d = %.1f billion multiply-adds\n", N, N, N, N, flops / 2e9);

  auto t = std::chrono::steady_clock::now();
  for (int i = 0; i < N; i++)
    for (int k = 0; k < N; k++) { float x = a[i * N + k]; for (int j = 0; j < N; j++) c[i * N + j] += x * b[k * N + j]; }
  double cpu = std::chrono::duration<double, std::milli>(std::chrono::steady_clock::now() - t).count();
  printf("1 CPU core:      %9.1f ms  %8.1f GFLOP/s\n", cpu, flops / cpu / 1e6);

  float *da, *db, *dc;
  cudaMalloc(&da, bytes); cudaMalloc(&db, bytes); cudaMalloc(&dc, bytes);
  cudaMemcpy(da, a, bytes, cudaMemcpyHostToDevice); cudaMemcpy(db, b, bytes, cudaMemcpyHostToDevice);
  cudaEvent_t e0, e1; cudaEventCreate(&e0); cudaEventCreate(&e1); float ms;

  matmul<<<dim3(N / 16, N / 16), dim3(16, 16)>>>(da, db, dc);  // warm-up
  cudaEventRecord(e0);
  matmul<<<dim3(N / 16, N / 16), dim3(16, 16)>>>(da, db, dc);
  cudaEventRecord(e1); cudaEventSynchronize(e1); cudaEventElapsedTime(&ms, e0, e1);
  printf("my CUDA kernel:  %9.1f ms  %8.1f GFLOP/s\n", ms, flops / ms / 1e6);

  float* check = (float*)malloc(bytes);
  cudaMemcpy(check, dc, bytes, cudaMemcpyDeviceToHost);
  double worst = 0;
  for (int i = 0; i < N * N; i++) { double d = fabs(check[i] - c[i]) / fabs(c[i]); if (d > worst) worst = d; }
  printf("GPU answer vs CPU answer: biggest difference %.6f%%\n", worst * 100);

  cublasHandle_t hd; cublasCreate(&hd); float one = 1, zero = 0;
  cublasSgemm(hd, CUBLAS_OP_N, CUBLAS_OP_N, N, N, N, &one, db, N, da, N, &zero, dc, N); // warm-up
  cudaEventRecord(e0);
  cublasSgemm(hd, CUBLAS_OP_N, CUBLAS_OP_N, N, N, N, &one, db, N, da, N, &zero, dc, N);
  cudaEventRecord(e1); cudaEventSynchronize(e1); cudaEventElapsedTime(&ms, e0, e1);
  printf("cuBLAS:          %9.1f ms  %8.1f GFLOP/s\n", ms, flops / ms / 1e6);
  return 0;
}
