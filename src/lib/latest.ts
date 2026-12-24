// The experiment log on the front page. The first entry is shown big at the top of the page;
// every entry is a row in "The log" under it. Add a new run at the TOP of the list.
// Numbers must come from the run itself (its notes, logs or the page it links to).
export type Run = {
  date: string; // YYYY-MM-DD, the day of the run
  series: string; // What kind of run it is, in plain words: "Linux experiment", "GPU test", "AI test"
  title: string;
  href: string; // Site path without a leading slash
  result: string; // The headline result in a few words, shown in the log
  // Only needed for the run shown at the top:
  line?: string; // One plain sentence about what was done
  image?: string; // A real screenshot in public/
  imageAlt?: string;
  imageBar?: string; // Text in the little browser bar above the screenshot
  stats?: { value: string; label: string }[]; // Two to four numbers from the run
  cta?: string; // Button text
};

export const runs: Run[] = [
  {
    date: '2026-12-24',
    series: 'GPU test',
    title: 'I asked AI to break my GPU Kubernetes cluster. Then I fixed it live.',
    href: 'engine-room/logs/ai-broke-my-cluster/',
    result: '5 hidden problems, fixed in about 9 minutes',
    line: 'An AI agent broke a one-node GPU cluster in 5 ways and sealed the answers. I fixed it one clue at a time: a missing label, a taint, a wrong GPU number, a 2 GiB memory default and a Service on the wrong port.',
    image: 'bench-logs/11/map-0.webp',
    imageAlt: 'Drawing of the broken cluster: 5 red parts between the question and the GPU, and the GPU itself green',
    imageBar: 'mini-klustered',
    stats: [
      { value: '5 of 5', label: 'broken things found' },
      { value: '9 min', label: 'first command to the answer' },
      { value: '36 min', label: 'whole run, 12 credits' },
    ],
    cta: 'Read the debugging',
  },
  {
    date: '2026-12-18',
    series: 'Linux experiment',
    title: 'I ran rm -rf / on purpose',
    href: 'notebooks/learn-linux-the-linux-way/03-i-ran-rm-rf-root/',
    result: 'Deleted in 8.5 s; running programs kept going',
    line: 'On a throwaway Ubuntu server. Linux refused rm -rf / until I forced it. My heartbeat program kept writing to a deleted file, Python came back from memory almost all the way, and the server never booted again.',
    image: 'notebooks/learn-linux-the-linux-way/03/still-alive-after-wipe.webp',
    imageAlt: 'Terminal: after the wipe, reading /proc/2018/fd/1 shows the heartbeat still writing still alive every 5 seconds to a deleted file',
    imageBar: 'root@rm-rf-root',
    stats: [
      { value: '8.5 s', label: 'to delete 92,753 files and folders' },
      { value: '6 of 23', label: 'top-level folders left after the wipe' },
      { value: '21 min', label: 'create to stop, 1 credit' },
    ],
    cta: 'Read the experiment',
  },
  {
    date: '2026-12-15',
    series: 'GPU test',
    title: 'Why llm-d exists: I tested its big idea by hand on one GPU',
    href: 'engine-room/logs/why-llm-d/',
    result: 'Median first word 5,206 ms at random, 327 ms cache-aware',
    line: 'Two copies of the same model on one T4, 20 long handbooks and 160 questions. Sent at random, then to the copy that already had the handbook in memory. That second way is what llm-d does on Kubernetes.',
    image: 'bench-logs/10/10-replay.webp',
    imageAlt: 'Animation drawn from the run: two grids of 160 squares filling in. Random routing, mostly red, finishes at 385 s. Cache-aware routing, mostly green, finishes at 151 s.',
    imageBar: 'kk_user@llm-d-by-hand',
    stats: [
      { value: '327 ms', label: 'median first word, against 5,206 ms at random' },
      { value: '86.8%', label: 'of prompt tokens from cache, against 53.8%' },
      { value: '17 credits', label: '47 minutes, start to stop' },
    ],
    cta: 'Read the test',
  },
  {
    date: '2026-12-12',
    series: 'GPU test',
    title: 'What is CUDA? I made a GPU paint a photo to find out',
    href: 'engine-room/logs/what-is-cuda/',
    result: '3.7 million threads, 6.7 ms; one CPU core 963 ms',
    line: 'A CUDA program that blurs NASA\'s Earthrise photo with one thread per pixel on a Tesla T4, and writes down which of the 40 SMs painted each tile. Then one CPU core, one GPU thread, cuBLAS, and a real model with CUDA off and on.',
    image: 'bench-logs/09/05-the-gpu-paints-the-photo.webp',
    imageAlt: 'Animation drawn from the GPU\'s own notes: the Earthrise photo being painted tile by tile, each tile coloured by the SM that painted it, with a timer up to 4,807 microseconds and 40 of 40 SMs busy',
    imageBar: 'kk_user@gpu-paints-a-photo',
    stats: [
      { value: '6.7 ms', label: 'all GPU threads, against 963 ms on one CPU core' },
      { value: '12x', label: 'Llama 3.2 3B with CUDA on, 81.5 tokens/s' },
      { value: '5 credits', label: '19 minutes, start to stop' },
    ],
    cta: 'Read the test',
  },
  {
    date: '2026-12-11',
    series: 'Linux experiment',
    title: 'Who does Linux kill when memory runs out?',
    href: 'notebooks/learn-linux-the-linux-way/02-who-does-linux-kill/',
    result: 'Killed the wrong process, then fixed it',
    line: 'A 2.4 GB model file on a 2 GB Ubuntu server. The kernel killed my 1 GiB "model server" instead of the job that caused it, and systemd killed the rest. Then oom_score_adj, a memory limit and swap.',
    image: 'notebooks/learn-linux-the-linux-way/02/wrong-process-killed.webp',
    imageAlt: 'Terminal: a batch job grows to 600 MiB, then the 1 GiB server is Killed and the batch job is Terminated',
    imageBar: 'kk_user@who-gets-killed',
    stats: [
      { value: '137', label: 'exit code: SIGKILL' },
      { value: '420', label: 'server score after choom, from 1018' },
      { value: '11 min', label: 'start to stop, 1 credit' },
    ],
    cta: 'Read the experiment',
  },
  {
    date: '2026-12-08',
    series: 'GPU test',
    title: 'What happens to your question inside an AI server',
    href: 'engine-room/logs/glass-ai-server/',
    result: 'Followed one question through; 0 dropped in a live model swap',
    line: 'A small AI server with a glass wall: vLLM on Kubernetes on one T4, with a gateway that shows each question wait for a seat, get a pod, and use the GPU\'s KV cache.',
    stats: [
      { value: '77 ms', label: 'to read my question, 1.3 s to write the answer' },
      { value: '927 / 0', label: 'answered / dropped during a live model swap' },
      { value: '11 credits', label: '33 minutes, start to stop' },
    ],
    cta: 'Read the test',
  },
  {
    date: '2026-12-06',
    series: 'GPU test',
    title: 'GPU beats CPU 108x. Then CPU beats GPU 2x.',
    href: 'engine-room/logs/gpu-vs-cpu/',
    result: 'GPU 108x and 289x, CPU 2.1x and 5.4x',
    line: 'Four small tests, written once and run on a T4 and on its 4-core CPU, with every answer checked between the two.',
    stats: [
      { value: '108x', label: 'GPU over 4 CPU cores, Mandelbrot' },
      { value: '2.1x', label: '1 CPU core over the GPU, one long chain' },
      { value: '8 credits', label: '26 minutes, start to stop' },
    ],
    cta: 'Read the test',
  },
  {
    date: '2026-12-03',
    series: 'GPU test',
    title: 'Does the same AI answer cost the same in English, Sinhala, Tamil, Hindi, Spanish, Chinese and Arabic?',
    href: 'engine-room/logs/same-question-seven-languages/',
    result: 'Sinhala 4x English, mostly loops',
    line: 'The same 48 questions in 7 languages: tokens counted with 7 tokenizers, then answered by Llama 3.1 8B on a T4, timing every answer with the GPU energy meter running.',
    image: 'bench-logs/06/summary.webp',
    imageAlt: 'Terminal: gpu_summary.py, GPU energy per answer for 7 languages: English 0.0429 Wh, Sinhala 0.1712 Wh (4.0x), Tamil 0.1531 Wh, 103 of 144 Sinhala answers capped',
    imageBar: 'gpu_summary.py',
    stats: [
      { value: '4.0x', label: 'Sinhala energy vs English' },
      { value: '7.5x', label: 'Sinhala question tokens, Llama 3.1' },
      { value: '103 / 144', label: 'Sinhala answers stuck in a loop' },
    ],
    cta: 'Read the test',
  },
  {
    date: '2026-12-02',
    series: 'GPU test',
    title: 'How much electricity does one AI answer use?',
    href: 'engine-room/logs/energy-per-answer/',
    result: '1 user: 0.20 Wh, 16 users: 0.04 Wh',
    line: 'I read the GPU\'s own energy meter while an AI model on a T4 answered 48 questions, one at a time and 16 at once. Every number measured, and every limit written down.',
    image: 'bench-logs/05/summary.webp',
    imageAlt: 'Terminal: energy.py summary with idle power and six runs of 48 answers, about 0.20 Wh per answer for 1 user and 0.04 Wh for 16 users',
    imageBar: 'energy.py summary',
    stats: [
      { value: '0.20 Wh', label: 'per answer, 1 user' },
      { value: '0.04 Wh', label: 'per answer, 16 at once' },
      { value: '25 W', label: 'idle with the model loaded' },
    ],
    cta: 'Read the test',
  },
  {
    date: '2026-11-30',
    series: 'Linux experiment',
    title: 'A Linux desktop on a server with no screen',
    href: 'notebooks/learn-linux-the-linux-way/01-giving-my-server-a-screen/',
    result: 'Works on 1 GB, 13 min',
    line: 'XFCE on a 1 GB Ubuntu server, opened in Chrome on a Mac through an SSH tunnel. Every command, its real output, and a recording of each step.',
    image: 'notebooks/learn-linux-the-linux-way/01/desktop-in-chrome.webp',
    imageAlt: 'The XFCE desktop running on the Ubuntu server, open in a Chrome tab on a Mac, with a terminal and the file manager',
    imageBar: 'localhost:6080',
    stats: [
      { value: '1 GB', label: 'RAM on the server' },
      { value: '+154 MiB', label: 'for XFCE and VNC' },
      { value: '13 min', label: 'start to stop' },
    ],
    cta: 'Read the experiment',
  },
  {
    date: '2026-11-29',
    series: 'AI test',
    title: 'Can a small AI on my own server tell me why my pod is broken?',
    href: 'engine-room/logs/kubectl-why/',
    result: 'Qwen3 4B: 10 of 10',
  },
  {
    date: '2026-11-27',
    series: 'GPU test',
    title: 'Can four AI pods share one GPU on Kubernetes?',
    href: 'engine-room/logs/k8s-gpu-sharing/',
    result: '1 pod: 481.5 tok/s, 4 pods: 281.7',
  },
  {
    date: '2026-11-26',
    series: 'GPU test',
    title: 'How long can a chat get on a 16 GB GPU?',
    href: 'engine-room/logs/long-context/',
    result: '128K: 6.9 tok/s, 8-bit cache: 31',
  },
  {
    date: '2026-11-26',
    series: 'GPU test',
    title: 'Will an 8B model fit on a 16 GB GPU?',
    href: 'engine-room/logs/will-it-fit/',
    result: '4-bit: 41 tok/s, 16-bit did not fit',
  },
];
