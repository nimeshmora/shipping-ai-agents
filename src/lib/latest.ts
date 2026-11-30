// The "Latest" band under the front-page hero shows the first entry here.
// Add a new release or activity at the TOP of the list. Older ones can stay below as a record.
export type Latest = {
  date: string; // YYYY-MM-DD
  kind: string; // A short label, such as "New notebook", "New chapter" or "New Bench Log"
  title: string;
  line: string; // One plain sentence about what the reader gets
  href: string; // Site path without a leading slash, such as "notebooks/<slug>/"
  cta: string; // Button text
  cover?: string; // A sketch in src/sketches to show as a small picture
  more?: { label: string; href: string }; // An optional second link
};

export const latest: Latest[] = [
  {
    date: '2026-11-30',
    kind: 'New notebook',
    title: 'Learn Linux the Linux Way',
    line: 'Experiment 1 puts a desktop on a 1 GB Ubuntu server and opens it in Chrome on a Mac. Every command, its real output, and a recording of each step.',
    href: 'notebooks/learn-linux-the-linux-way/01-giving-my-server-a-screen/',
    cta: 'Read Experiment 1',
    cover: 'll-cover',
    more: { label: 'About the notebook', href: 'notebooks/learn-linux-the-linux-way/' },
  },
];
