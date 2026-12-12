// paint.cu: blur a photo on the GPU, and write down which part of the GPU did each tile, and when.
//   ./paint photo.jpg        every pixel gets its own GPU thread
//   ./paint photo.jpg one    one GPU thread does every pixel, one after another
//   ./paint photo.jpg cpu    one CPU core does every pixel, one after another
#define STB_IMAGE_IMPLEMENTATION
#include "stb_image.h"
#define STB_IMAGE_WRITE_IMPLEMENTATION
#include "stb_image_write.h"
#include <chrono>
#include <cstdio>
#include <cstring>

#define R 6     // blur radius: every pixel averages the 13 x 13 pixels around it
#define TILE 32 // one block of threads = one 32 x 32 tile of the photo

double ms_since(std::chrono::steady_clock::time_point t) {
  return std::chrono::duration<double, std::milli>(std::chrono::steady_clock::now() - t).count();
}

// The work for one pixel. __host__ __device__ means the CPU and the GPU both get this same code.
__host__ __device__ void blur_pixel(const unsigned char* in, unsigned char* out, int w, int h, int x, int y) {
  int r = 0, g = 0, b = 0, n = 0;
  for (int dy = -R; dy <= R; dy++)
    for (int dx = -R; dx <= R; dx++) {
      int xx = x + dx, yy = y + dy;              // stay inside the photo at the edges
      xx = xx < 0 ? 0 : xx >= w ? w - 1 : xx;
      yy = yy < 0 ? 0 : yy >= h ? h - 1 : yy;
      const unsigned char* p = in + 3 * (yy * w + xx);
      r += p[0]; g += p[1]; b += p[2]; n++;
    }
  unsigned char* o = out + 3 * (y * w + x);
  o[0] = r / n; o[1] = g / n; o[2] = b / n;
}

// Two numbers only the GPU knows: a nanosecond clock, and which SM this code is running on.
__device__ unsigned long long gpu_clock() { unsigned long long t; asm volatile("mov.u64 %0, %%globaltimer;" : "=l"(t)); return t; }
__device__ unsigned which_sm() { unsigned s; asm volatile("mov.u32 %0, %%smid;" : "=r"(s)); return s; }

struct Note { unsigned sm; unsigned long long start, end; };

// Every thread runs this. blockIdx and threadIdx tell each thread which pixel is its own.
__global__ void paint(const unsigned char* in, unsigned char* out, int w, int h, Note* notes) {
  int x = blockIdx.x * TILE + threadIdx.x;
  int y = blockIdx.y * TILE + threadIdx.y;
  bool first = threadIdx.x == 0 && threadIdx.y == 0;
  __shared__ unsigned long long start;
  if (first) start = gpu_clock();
  __syncthreads();
  if (x < w && y < h) blur_pixel(in, out, w, h, x, y);
  __syncthreads();
  if (first) notes[blockIdx.y * gridDim.x + blockIdx.x] = Note{which_sm(), start, gpu_clock()};
}

__global__ void paint_one_thread(const unsigned char* in, unsigned char* out, int w, int h) {
  for (int y = 0; y < h; y++)
    for (int x = 0; x < w; x++) blur_pixel(in, out, w, h, x, y);
}

int main(int argc, char** argv) {
  const char* mode = argc > 2 ? argv[2] : "gpu";
  int w, h, c;
  unsigned char* img = stbi_load(argv[1], &w, &h, &c, 3);
  if (!img) { printf("can't read %s\n", argv[1]); return 1; }
  size_t bytes = (size_t)w * h * 3;
  unsigned char* result = (unsigned char*)malloc(bytes);
  printf("photo: %d x %d = %d pixels\n", w, h, w * h);

  if (!strcmp(mode, "cpu")) {
    auto t = std::chrono::steady_clock::now();
    for (int y = 0; y < h; y++)
      for (int x = 0; x < w; x++) blur_pixel(img, result, w, h, x, y);
    printf("1 CPU core:     %10.1f ms\n", ms_since(t));
    stbi_write_png("painted-cpu.png", w, h, 3, result, w * 3);
    return 0;
  }

  auto t = std::chrono::steady_clock::now();
  cudaFree(0); // wakes the GPU up
  printf("waking the GPU: %10.1f ms\n", ms_since(t));
  cudaDeviceProp p;
  cudaGetDeviceProperties(&p, 0);
  printf("GPU: %s, %d SMs\n", p.name, p.multiProcessorCount);

  unsigned char *d_in, *d_out;
  cudaMalloc(&d_in, bytes);
  cudaMalloc(&d_out, bytes);
  t = std::chrono::steady_clock::now();
  cudaMemcpy(d_in, img, bytes, cudaMemcpyHostToDevice);
  printf("copy to GPU:    %10.1f ms  (%.1f MB)\n", ms_since(t), bytes / 1e6);

  dim3 threads(TILE, TILE), blocks((w + TILE - 1) / TILE, (h + TILE - 1) / TILE);
  int nblocks = blocks.x * blocks.y;
  Note* d_notes;
  cudaMalloc(&d_notes, nblocks * sizeof(Note));

  t = std::chrono::steady_clock::now();
  if (!strcmp(mode, "one")) {
    paint_one_thread<<<1, 1>>>(d_in, d_out, w, h);
    cudaDeviceSynchronize();
    printf("1 GPU thread:   %10.1f ms\n", ms_since(t));
  } else {
    paint<<<blocks, threads>>>(d_in, d_out, w, h, d_notes);
    cudaDeviceSynchronize();
    printf("all GPU threads:%10.1f ms  (%d blocks of %d threads)\n", ms_since(t), nblocks, TILE * TILE);
  }
  cudaError_t err = cudaGetLastError();
  if (err != cudaSuccess) { printf("CUDA error: %s\n", cudaGetErrorString(err)); return 1; }

  t = std::chrono::steady_clock::now();
  cudaMemcpy(result, d_out, bytes, cudaMemcpyDeviceToHost);
  printf("copy back:      %10.1f ms\n", ms_since(t));
  stbi_write_png(!strcmp(mode, "one") ? "painted-one.png" : "painted.png", w, h, 3, result, w * 3);

  if (strcmp(mode, "one")) {
    Note* notes = (Note*)malloc(nblocks * sizeof(Note));
    cudaMemcpy(notes, d_notes, nblocks * sizeof(Note), cudaMemcpyDeviceToHost);
    unsigned long long first = notes[0].start, last = 0;
    for (int i = 0; i < nblocks; i++) {
      if (notes[i].start < first) first = notes[i].start;
      if (notes[i].end > last) last = notes[i].end;
    }
    FILE* f = fopen("notes.csv", "w");
    fprintf(f, "tile_x,tile_y,sm,start_us,end_us\n");
    for (int i = 0; i < nblocks; i++)
      fprintf(f, "%d,%d,%u,%.1f,%.1f\n", i % blocks.x, i / blocks.x, notes[i].sm,
              (notes[i].start - first) / 1e3, (notes[i].end - first) / 1e3);
    fclose(f);
    printf("notes.csv: %d tiles, first start to last end %.1f us\n", nblocks, (last - first) / 1e3);
  }
  return 0;
}
