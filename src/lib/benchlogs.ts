// Case Files: write-ups of real runs on a real GPU, shown on the GPU Corner page (/engine-room/).
// Each log has its own page in src/pages/engine-room/logs/ and its files in public/bench-logs/<number>/.
// Add a new log at the top.
export type BenchLog = {
  number: number;
  mood: 'happy' | 'panic' | 'celebrating' | 'cool' | 'crying' | 'sleeping'; // how Melty feels about the result (src/components/Melty.astro)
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
    number: 11,
    mood: 'panic',
    slug: 'ai-broke-my-cluster',
    title: 'I asked AI to break my GPU Kubernetes cluster. Then I fixed it live.',
    date: '24 Dec 2026',
    finding: 'An AI agent set up Qwen3 0.6B in vLLM on a one-node k3s cluster with a Tesla T4, broke it in 5 hidden ways and sealed the answers. I fixed it with kubectl, reading only what the cluster showed me.',
    answer: 'A GPU plugin that only ran on a missing label, a GPU taint, CUDA_VISIBLE_DEVICES=1, a 2 GiB LimitRange default and a Service pointing at port 8080. About 9 minutes from the first command to the model answering again.',
    key: { src: 'bench-logs/11/key.webp', alt: 'Terminal output: after fixing the Service port, the test curl returns the answer Kubernetes is a system for managing containerized applications across cloud environments, marked in red' },
    kit: ['NVIDIA Tesla T4', 'k3s v1.36.5', 'vLLM 0.31', 'Qwen3 0.6B'],
    stats: [
      { label: 'Broken things found', value: '5 of 5', pct: 100, tone: '' },
      { label: 'First command to answer', value: '9 min', pct: 100, tone: '' },
      { label: 'Whole run, incl. the AI breaking it', value: '36 min', pct: 100, tone: '' },
    ],
    statsNote: 'One-node k3s on a Tesla T4. The AI worked in its own terminal and cleared its history; I opened its answers only after the model answered.',
    cost: { minutes: 36, credits: 12 },
  },
  {
    number: 10,
    mood: 'cool',
    slug: 'why-llm-d',
    title: 'Why llm-d exists: I tested its big idea by hand on one GPU',
    date: '15 Dec 2026',
    finding: 'Two copies of Qwen2.5 1.5B in vLLM on one Tesla T4, 20 made-up handbooks of about 5,000 tokens and 160 questions, sent at random and then to the copy that already had the handbook in its prefix cache.',
    answer: 'An AI server only remembers the prompts its own copy has read. Sending each handbook to the copy that already had it cut the median wait for the first word from 5,206 ms to 327 ms, on the same GPU. That is the job llm-d does on Kubernetes.',
    key: { src: 'bench-logs/10/key.webp', alt: 'Terminal output: random, first word median 5206 ms; aware, first word median 327 ms, marked in red; read from cache 53.8% for random and 86.8% for aware, the last marked in red' },
    kit: ['NVIDIA Tesla T4', 'vLLM 0.35', 'Qwen2.5 1.5B', 'prefix caching'],
    stats: [
      { label: 'First word, median: random', value: '5,206 ms', pct: 100, tone: '' },
      { label: 'First word, median: cache-aware', value: '327 ms', pct: 6, tone: '' },
      { label: 'All 160 answered: random', value: '385 s', pct: 100, tone: '' },
      { label: 'All 160 answered: cache-aware', value: '151 s', pct: 39, tone: '' },
    ],
    statsNote: 'Same 160 questions in the same order, 4 at a time, two vLLM copies sharing one NVIDIA T4. Shorter is better.',
    cost: { minutes: 47, credits: 17 },
  },
  {
    number: 9,
    mood: 'celebrating',
    slug: 'what-is-cuda',
    title: 'What is CUDA? I made a GPU paint a photo to find out',
    date: '12 Dec 2026',
    finding: 'I wrote a small CUDA program that blurs a 1920 x 1920 photo with one GPU thread per pixel, and made the GPU write down which of its 40 SMs painted each tile and when. Then the same job on one CPU core and on one GPU thread, two GPU rules, a matrix multiply with cuBLAS, and Llama 3.2 3B in Ollama with CUDA off and on.',
    answer: 'CUDA is how you hand an NVIDIA GPU a small function to run on thousands of threads at once. 3.7 million threads blurred the photo in 6.7 ms. One CPU core took 963 ms, and one GPU thread took 8.5 s. Same picture, byte for byte.',
    key: { src: 'bench-logs/09/key.webp', alt: 'Terminal output: 1 CPU core 963.0 ms, 1 GPU thread 8497.1 ms, and all GPU threads 6.7 ms (3600 blocks of 1024 threads), the last line marked in red' },
    kit: ['NVIDIA Tesla T4', 'CUDA 12.6', 'cuBLAS', 'Ollama, Llama 3.2 3B'],
    stats: [
      { label: 'Matrix multiply: cuBLAS over 1 CPU core', value: '512x', pct: 100, tone: '' },
      { label: 'Blur a photo: GPU threads over 1 CPU core', value: '144x', pct: 28, tone: '' },
      { label: 'Llama 3.2 3B: CUDA over CPU only', value: '12x', pct: 3, tone: '' },
      { label: 'One GPU thread vs 1 CPU core: CPU wins', value: '8.8x', pct: 2, tone: 'cpu' },
    ],
    statsNote: 'How many times faster, on an NVIDIA T4 and one core of its server\'s CPU (all 4 vCPUs for the model). GPU times leave out the copies; with them, the photo is 50x.',
    cost: { minutes: 19, credits: 5 },
  },
  {
    number: 8,
    mood: 'happy',
    slug: 'glass-ai-server',
    title: 'What happens to your question inside an AI server',
    date: '8 Dec 2026',
    finding: 'I built a small AI server (vLLM on Kubernetes, one T4) with a glass wall and followed my own question through it: the door, the waiting line, a seat on a pod, reading, writing and the KV cache. With a crowd the seats filled and a line formed, but each answer kept nearly the same speed. Then I swapped the model while 10 people kept asking: 927 answers, none dropped.',
    answer: 'It waits for one of 8 seats, gets a pod, is read in one go (77 ms for 46 tokens), is written one token at a time (42 tokens in 1.3 s) and borrows 6 of 2,213 KV cache blocks, then gives them back. In a crowd of 8 it ran at nearly the same speed.',
    key: { src: 'bench-logs/08/key.webp', alt: 'The glass page during a crowd: 6 people waiting for a seat, and all 8 seats on the vLLM pod taken, both marked in red' },
    kit: ['NVIDIA Tesla T4', 'vLLM on k3s', 'Qwen3-0.6B and 1.7B', 'My own gateway'],
    stats: [
      { label: 'Qwen3-0.6B', value: '2,213', pct: 100, tone: '' },
      { label: 'Qwen3-1.7B', value: '964', pct: 44, tone: '' },
      { label: 'My question', value: '6', pct: 1, tone: '' },
    ],
    statsNote: 'KV cache blocks (16 tokens each) with vLLM given 35% of an NVIDIA T4: each model, and what my question and answer used. Read from vLLM\'s own metrics during the run.',
    cost: { minutes: 33, credits: 11 },
  },
  {
    number: 7,
    mood: 'celebrating',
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
    mood: 'crying',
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
    mood: 'cool',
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
    mood: 'crying',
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
    mood: 'happy',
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
    mood: 'panic',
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
    mood: 'crying',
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
