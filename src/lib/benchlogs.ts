// Bench Logs: write-ups of real runs on a real GPU, shown on the GPU Corner page (/engine-room/).
// Each log has its own page in src/pages/engine-room/logs/ and its files in public/bench-logs/<number>/.
// Add a new log at the top.
export type BenchLog = {
  number: number;
  slug: string;     // the page's file name in src/pages/engine-room/logs/, without .astro
  title: string;
  date: string;     // the day the run was done, for example "26 Nov 2026"
  finding: string;  // one plain sentence: what the run showed
  answer: string;   // the short answer to the title's question, with its key number (shown on the GPU Corner page)
  key: { src: string; alt: string }; // a crop of the real output that shows the answer, marked in red (public/bench-logs/NN/key.webp)
  kit: string[];    // the GPU, the model and the tool, as short labels
  // The headline numbers, shown as bars on the GPU Corner page. pct is the bar length (100 = the best result).
  // tone: '' for normal, 'warn' for a result that went wrong (did not fit), 'cpu' for a CPU-only baseline.
  stats: { label: string; value: string; pct: number; tone: '' | 'warn' | 'cpu' }[];
  statsNote: string; // one line under the bars: what they measure
  // Server time and credits for the whole test, added up from the KodeBox log (the "Run this test yourself" box on its page).
  cost: { minutes: number; credits: number };
};

export const benchLogs: BenchLog[] = [
  {
    number: 8,
    slug: 'glass-ai-server',
    title: 'What happens to your question inside an AI server',
    date: '8 Dec 2026',
    finding: 'I put a glass wall on a small AI server (vLLM on Kubernetes, one T4) so every question shows its wait, its seat, its memory blocks and its GPU energy. Alone, an answer used about 49 J. In a crowd of 12, about 8 J, at almost the same speed. Then I swapped the model while 10 people kept asking, and none of 927 questions failed.',
    answer: 'It waits for a seat, shares the GPU with up to 11 other questions in one batch, borrows 6 memory blocks of 16 tokens and gives them back. In a crowd it wrote at nearly the same speed (31.7 against 33.2 tokens/s) for about 6 times less energy.',
    key: { src: 'bench-logs/08/key.webp', alt: 'Two receipts from the glass page side by side. Alone: shared the GPU with 0 others, GPU energy 49.41 J. In a 14-person crowd: shared the GPU with 11 others, GPU energy 8.1 J. Both rows marked in red' },
    kit: ['NVIDIA Tesla T4', 'Qwen3-0.6B and 1.7B', 'vLLM on k3s', 'My own gateway'],
    stats: [
      { label: 'Qwen3-0.6B, my question alone', value: '49.4 J', pct: 100, tone: '' },
      { label: 'Qwen3-1.7B, in the crowd', value: '29.0 J', pct: 59, tone: '' },
      { label: 'Qwen3-0.6B, in a crowd of 12', value: '8.1 J', pct: 16, tone: '' },
    ],
    statsNote: 'GPU energy for one answer, from the gateway\'s split of the T4\'s own energy counter. Crowd of 12: median of 171 answers. The other two are single answers. vLLM on an NVIDIA T4.',
    cost: { minutes: 33, credits: 11 },
  },
  {
    number: 7,
    slug: 'gpu-vs-cpu',
    title: 'GPU beats CPU 108x. Then CPU beats GPU 2x.',
    date: '6 Dec 2026',
    finding: 'I ran four small tests on a T4 and its 4-core CPU, with the same maths and the same answers on both. The GPU drew a Mandelbrot picture 108 times faster and ran a million short chains 289 times faster. The CPU won when the data had to travel for very little maths, and on one long chain where each step needs the last.',
    answer: 'It depends on the job. Lots of small jobs that don\'t need each other: the GPU, by 108x and 289x. One long chain: one CPU core, by 2.1x. Little maths per number: 4 CPU cores, by 5.4x once you count the copies.',
    key: { src: 'bench-logs/07/key.webp', alt: 'Terminal output: Mandelbrot CPU 4 cores 914.9273 ms against GPU with copy back 8.4829 ms, and one chain CPU 1 core 302.9553 ms against GPU 1 thread 646.4435 ms, both marked' },
    kit: ['NVIDIA Tesla T4', '4-core Intel Xeon', 'CUDA 12.6', 'C++ threads'],
    stats: [
      { label: 'Million chains: GPU wins', value: '289x', pct: 100, tone: '' },
      { label: 'Mandelbrot: GPU wins', value: '108x', pct: 37, tone: '' },
      { label: 'Brighten 100M numbers: CPU wins', value: '5.4x', pct: 4, tone: 'cpu' },
      { label: 'One long chain: CPU wins', value: '2.1x', pct: 3, tone: 'cpu' },
    ],
    statsNote: 'How many times faster the winner was, median of 3 runs. GPU times include the copies. NVIDIA T4 against 4 Intel Xeon cores (1 core for the long chain).',
    cost: { minutes: 26, credits: 8 },
  },
  {
    number: 6,
    slug: 'same-question-seven-languages',
    title: 'Does the same AI answer cost the same in English, Sinhala, Tamil, Hindi, Spanish, Chinese and Arabic?',
    date: '3 Dec 2026',
    finding: 'I asked Llama 3.1 8B the same 48 questions in 7 languages on a T4. Sinhala questions took 7.5 times the tokens of English, and a Sinhala answer took about 4 times the wait, GPU time and energy. But 103 of 144 Sinhala answers were stuck repeating themselves until the 2,048-token limit.',
    answer: 'No. A Sinhala answer took about 2 minutes against 28 seconds in English, and about 4 times the GPU time, credits and energy (0.171 against 0.043 Wh). Tamil was close behind, Chinese the cheapest. Most of the extra was the model stuck in a loop.',
    key: { src: 'bench-logs/06/key.webp', alt: 'Terminal: gpu_summary.py with the Sinhala row marked: 1595 tokens an answer, 0.1712 Wh, 4.0x English, 103 of 144 answers capped' },
    kit: ['NVIDIA Tesla T4', 'Llama 3.1 8B (4-bit)', 'Ollama', '7 tokenizers'],
    stats: [
      { label: 'Sinhala', value: '0.171 Wh', pct: 100, tone: 'warn' },
      { label: 'Tamil', value: '0.153 Wh', pct: 89, tone: 'warn' },
      { label: 'English', value: '0.043 Wh', pct: 25, tone: '' },
      { label: 'Chinese', value: '0.026 Wh', pct: 15, tone: '' },
    ],
    statsNote: 'GPU energy per answer, median of 3 runs of 48 answers, 16 at a time. Llama 3.1 8B 4-bit on Ollama, NVIDIA T4. Red: mostly answers stuck in a loop.',
    cost: { minutes: 107, credits: 42 },
  },
  {
    number: 5,
    slug: 'energy-per-answer',
    title: 'How much electricity does one AI answer use?',
    date: '2 Dec 2026',
    finding: 'I read the GPU\'s own energy meter while Llama 3.1 8B answered 48 questions on a T4. One at a time, each answer used about 0.2 Wh of GPU energy. With 16 people asking at once it was about 0.04 Wh, about 5 times less, but each person waited longer. A loaded model used 25 W doing nothing.',
    answer: 'On my T4, about 0.2 Wh of GPU energy for one person, and about 0.04 Wh each when 16 people ask at once. That is the GPU only, not the whole server.',
    key: { src: 'bench-logs/05/key.webp', alt: 'Terminal: energy.py summary with the Wh/answer column marked: about 0.20 Wh for 1 user and 0.037 to 0.041 Wh for 16 users' },
    kit: ['NVIDIA Tesla T4', 'Llama 3.1 8B (4-bit)', 'Ollama', 'NVML energy counter'],
    stats: [
      { label: '1 user', value: '0.20 Wh', pct: 100, tone: '' },
      { label: '16 users at once', value: '0.04 Wh', pct: 20, tone: '' },
    ],
    statsNote: 'GPU energy per answer, median of 3 runs of 48 answers. NVIDIA T4, Llama 3.1 8B 4-bit on Ollama. GPU only.',
    cost: { minutes: 58, credits: 21 },
  },
  {
    number: 4,
    slug: 'kubectl-why',
    title: 'Can a small AI on my own server tell me why my pod is broken?',
    date: '29 Nov 2026',
    finding: 'I broke 10 pods on purpose and asked Qwen3 on my own server why. 1.7B named 9 of the reasons on 2 CPUs but took up to 6.5 minutes an answer. On a T4 it took seconds, and 4B got all 10. Every model wrote some fixes that would not work.',
    answer: 'Mostly. Qwen3 4B on a T4 named the right reason for 10 of 10 broken pods, in seconds. Every model also wrote some fixes that would not work.',
    key: { src: 'bench-logs/04/key.webp', alt: 'Terminal: the uploads pod answer from Qwen3 4B on the T4, with the line (Qwen/Qwen3-4B, 3.2 s, 76 tokens) marked' },
    kit: ['NVIDIA Tesla T4', 'kind + k3s', 'Ollama + vLLM', 'Qwen3 1.7B and 4B'],
    stats: [
      { label: 'Qwen3 4B, T4 GPU', value: '10 / 10', pct: 100, tone: '' },
      { label: 'Qwen3 1.7B, T4 GPU', value: '8 / 10', pct: 80, tone: '' },
      { label: 'Qwen3 1.7B, 2 CPUs', value: '9 / 10', pct: 90, tone: 'cpu' },
    ],
    statsNote: 'Broken pods where the model named the right reason (half right counts as wrong). One run each, scored against an answer key written first.',
    cost: { minutes: 68, credits: 16 },
  },
  {
    number: 3,
    slug: 'k8s-gpu-sharing',
    title: 'Can four AI pods share one GPU on Kubernetes?',
    date: '27 Nov 2026',
    finding: 'Kubernetes split one T4 into 4 slots, but not its memory. Two vLLM pods on default settings crashed, and four small ones only came up when started one at a time. One bigger pod with the same memory served 16 people about 1.7 times faster.',
    answer: 'Yes, but they share its memory too, so start them one at a time. One bigger pod served 16 people about 1.7 times faster: 481.5 against 281.7 tokens a second.',
    key: { src: 'bench-logs/03/key.webp', alt: 'kubectl get pods: two vLLM pods on default settings, one 0/1 with 2 restarts and an Error, marked' },
    kit: ['NVIDIA Tesla T4', 'k3s + time-slicing', 'vLLM', 'Qwen3-0.6B'],
    stats: [
      { label: '1 pod, 16 people', value: '481.5 tok/s', pct: 100, tone: '' },
      { label: '4 pods sharing, 16 people', value: '281.7 tok/s', pct: 59, tone: '' },
      { label: '1 pod, 1 person', value: '31.8 tok/s', pct: 7, tone: 'cpu' },
      { label: '2 pods, vLLM defaults', value: 'crashed', pct: 3, tone: 'warn' },
    ],
    statsNote: 'Tokens per second for the whole GPU, Qwen3-0.6B on vLLM, NVIDIA T4. Median of 3 runs. Both setups used about 10.8 GiB.',
    cost: { minutes: 65, credits: 27 },
  },
  {
    number: 2,
    slug: 'long-context',
    title: 'How long can a chat get on a 16 GB GPU?',
    date: '26 Nov 2026',
    finding: 'Every token of context took 128 KiB of GPU memory. At 128K it no longer fit and speed fell to 6.9 tokens a second. An 8-bit cache got 32 of 33 layers back on the GPU (31 tokens a second). A really long prompt slows every new token.',
    answer: 'Each token of context takes 128 KiB. Up to 64K runs at 42 tokens a second. At 128K it no longer fits and drops to 6.9, or 31 with an 8-bit cache.',
    key: { src: 'bench-logs/02/key.webp', alt: 'Ollama at a 131072 context: offloaded 20/33 layers to GPU, 34%/66% CPU/GPU and 6.8 tokens a second, marked' },
    kit: ['NVIDIA Tesla T4', 'Llama 3.1 8B (4-bit)', 'Ollama'],
    stats: [
      { label: '4K to 64K context', value: '42 tok/s', pct: 100, tone: '' },
      { label: '128K, 8-bit cache', value: '31 tok/s', pct: 74, tone: '' },
      { label: '128K, 16-bit cache (did not fit)', value: '6.9 tok/s', pct: 16, tone: 'warn' },
      { label: '64K, prompt filled', value: '20.5 tok/s', pct: 49, tone: 'cpu' },
    ],
    statsNote: 'Tokens per second, Llama 3.1 8B (4-bit) on an NVIDIA T4 (15 GiB). Short prompt unless it says filled.',
    cost: { minutes: 44, credits: 18 },
  },
  {
    number: 1,
    slug: 'will-it-fit',
    title: 'Will an 8B model fit on a 16 GB GPU?',
    date: '26 Nov 2026',
    finding: 'The 4-bit and 8-bit versions fit and ran fast. The 16-bit one did not fit, so 15% of it ran on the CPU and it got about 5 times slower.',
    answer: 'At 4-bit and 8-bit, yes: 41 and 30 tokens a second. At 16-bit, no. 15% of it runs on the CPU and it drops to 8.6 tokens a second.',
    key: { src: 'bench-logs/01/key.webp', alt: 'Ollama with the 16-bit model: 8.6 tokens a second and 15%/85% CPU/GPU, marked' },
    kit: ['NVIDIA Tesla T4', 'Llama 3.1 8B', 'Ollama'],
    stats: [
      { label: '4-bit', value: '41 tok/s', pct: 100, tone: '' },
      { label: '8-bit', value: '30 tok/s', pct: 73, tone: '' },
      { label: '16-bit (did not fit)', value: '8.6 tok/s', pct: 21, tone: 'warn' },
      { label: 'CPU only', value: '3 tok/s', pct: 7, tone: 'cpu' },
    ],
    statsNote: 'Tokens per second, Llama 3.1 8B on an NVIDIA T4 (15 GiB).',
    cost: { minutes: 25, credits: 11 },
  },
];
