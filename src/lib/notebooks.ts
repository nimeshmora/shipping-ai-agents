// Every notebook on the site, in order. Add a new entry here to show it on the front page and give it a sidebar.
// Its chapters go in src/content/notebooks/<slug>/, and its cover, "how to use" and word list pages
// go in src/pages/notebooks/<slug>/ (index.astro, how.astro and back.mdx).
export type Notebook = {
  slug: string;
  number: number;
  title: string;
  blurb: string;
  // One short line for the notebook cards on the front page and the Notebooks page.
  // If it's not set, the cards show the first sentence of the blurb.
  tagline?: string;
  pdf?: string;
  cover: string;
  edition: string;
  // A 1200x630 picture in public/ for link previews on LinkedIn, Facebook and X, used by every page of the notebook.
  shareImage?: string;
  // Up to three chapters shown as open pages on the Notebooks page: the chapter's number and a drawing (src/sketches)
  // or a picture (public/) from it.
  pages?: { chapter: number; sketch?: string; image?: string }[];
  // The notebook's folder in examples/, if it has example code. See examples/README.md.
  examples?: string;
  // The text on the button that links to that folder. Name the example app, like "Botley's code".
  // If it's not set, the button says "Get the code".
  examplesButton?: string;
  // The "Go deeper" box at the end of the notebook's last chapter, pointing to paid courses with labs.
  // Leave it out and no box is shown. The box always says the links are affiliate links.
  goDeeper?: {
    intro: string; // One or two sentences: what the reader could do next, and why a course helps
    courses: {
      name: string; // The course name, for example "Kubernetes for the Absolute Beginners"
      url: string; // Your affiliate link to that course
      for: string; // Who it's for, starting with "if" or "for", such as "If some chapters felt fast..."
      label: string; // A short note above the name, such as "Start here" or "Next step"
      tags: string[]; // Two or three short facts shown as pills, such as "Labs in your browser"
    }[];
  };
};

export const notebooks: Notebook[] = [
  {
    slug: 'shipping-ai-agents',
    number: 1,
    title: 'Shipping AI Agents',
    tagline: 'Take an AI agent from your laptop to AWS, Azure or Google Cloud.',
    blurb: 'Taking an AI agent from a prototype to production on AWS, Microsoft Azure and Google Cloud. Covers hosting options, security, sessions, memory, cost and a full deployment walkthrough.',
    pdf: 'shipping-ai-agents.pdf',
    cover: 'cover-scene',
    pages: [{ chapter: 1, sketch: 'ch01-2' }, { chapter: 5, sketch: 'ch05-5' }, { chapter: 13, sketch: 'ch13-1' }],
    edition: 'First edition, October 2026',
  },
  {
    slug: 'running-your-own-models',
    number: 2,
    title: 'Running Your Own Models',
    tagline: 'Serve an open model on your own GPUs, and see when it pays off.',
    blurb: 'Managed model services or your own GPUs? How models use GPU memory, what Bedrock, Agent Platform and Foundry offer, how to serve an open model with vLLM on Kubernetes, and when running your own actually pays off.',
    pdf: 'running-your-own-models.pdf',
    cover: 'rm-cover',
    pages: [{ chapter: 3, sketch: 'rm-ch03-1' }, { chapter: 4, sketch: 'rm-ch04-1' }, { chapter: 11, sketch: 'rm-ch11-1' }],
    edition: 'First edition, October 2026',
  },
  {
    slug: 'inside-the-machine',
    number: 3,
    title: 'Inside the Machine',
    tagline: 'What happens inside the CPU, the GPU and the data center when an agent runs.',
    blurb: 'How GPUs run your agent. Starts from zero: what a computer is, how CPUs, memory and GPUs work, why memory speed sets the pace, and what happens inside the data centers where agents run.',
    pdf: 'inside-the-machine.pdf',
    cover: 'im-cover',
    pages: [{ chapter: 1, sketch: 'im-ch01-2' }, { chapter: 6, sketch: 'im-ch06-1' }, { chapter: 9, sketch: 'im-ch09-1' }],
    edition: 'First edition, October 2026',
  },
  {
    slug: 'kubernetes-from-the-beginning',
    number: 4,
    title: 'Kubernetes from the Beginning',
    tagline: 'Run Botley on a Kubernetes cluster on your own laptop.',
    blurb: 'You run Botley on a Kubernetes cluster on your own laptop, one piece at a time: pods, Deployments, Services, Secrets, updates, resources, the Gateway API, debugging and autoscaling. No cloud account needed.',
    cover: 'kb-cover',
    pages: [{ chapter: 3, sketch: 'kb-ch03-1' }, { chapter: 5, sketch: 'kb-ch05-1' }, { chapter: 7, sketch: 'kb-ch07-1' }],
    examples: '04-kubernetes-from-the-beginning',
    examplesButton: "Botley's code",
    goDeeper: {
      intro: "You've run Botley on a cluster and broken it many times. The best way to make it stick is more practice on clusters you didn't build yourself.",
      courses: [
        {
          name: 'Kubernetes for the Absolute Beginners',
          url: 'https://tidd.ly/4iTrLI8',
          for: 'If some chapters felt fast. It goes over pods, Deployments and Services again, with a lab after each lesson.',
          label: 'Start here',
          tags: ['Labs in your browser', 'Beginner'],
        },
        {
          name: 'Certified Kubernetes Administrator (CKA)',
          url: 'https://tidd.ly/4AspniK',
          for: 'For when you want the certificate. It covers looking after the cluster itself, such as upgrades, backups and fixing broken nodes.',
          label: 'Next step: the certificate',
          tags: ['Labs in your browser', 'Mock exams'],
        },
      ],
    },
    edition: 'First edition, November 2026',
  },
  {
    slug: 'learn-linux-the-linux-way',
    number: 5,
    title: 'Learn Linux the Linux Way',
    tagline: 'Real experiments on a real Linux server, with every command and every result.',
    blurb: 'Each chapter is one real experiment on a Linux server: every command I typed, the output I got, and a recording of each step. The first one puts a desktop on an Ubuntu server and opens it in Chrome on a Mac. A new chapter comes each time I finish a new experiment.',
    cover: 'll-cover',
    pages: [{ chapter: 1, sketch: 'll-ch01-1' }, { chapter: 2, image: 'notebooks/learn-linux-the-linux-way/02/wrong-process-killed.webp' }, { chapter: 3, image: 'notebooks/learn-linux-the-linux-way/03/still-alive-after-wipe.webp' }],
    shareImage: 'notebooks/learn-linux-the-linux-way/share.png',
    edition: 'Started November 2026, and updated with each experiment',
  },
];

// Book cover colours from the site theme, one per notebook, always the same for the same notebook.
export function coverColor(n: Notebook) {
  const bg = ['#6422e0', '#0f857b', '#250a52', '#ff8a1f', '#ffd23f'][(n.number - 1) % 5];
  return { bg, ink: bg === '#ffd23f' || bg === '#ff8a1f' ? '#1b1503' : '#fff' };
}

export function notebook(slug: string): Notebook {
  const n = notebooks.find((x) => x.slug === slug);
  if (!n) throw new Error(`Unknown notebook: ${slug}. Add it to src/lib/notebooks.ts.`);
  return n;
}
