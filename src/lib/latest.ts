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
