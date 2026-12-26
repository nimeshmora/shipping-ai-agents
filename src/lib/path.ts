// The AI Infrastructure Learning Path in phases, and the certificate that proves each phase.
// Used by the Learning Path page (src/pages/learning-path.astro) and the front page hero road (src/components/HeroMap.astro).
// Stage numbers point at the 7 stages on the Learning Path page.
import { COURSES, type CourseKey } from './courses';
import { STAGE_COURSES } from './stages';

// The certificate that proves each phase. Names, codes and levels are from the issuers' own pages
// (nvidia.com/en-us/learn/certification and training.linuxfoundation.org), checked 25 Dec 2026.
// `exam`: length and price, copied from NVIDIA's certification page for the six AI Infrastructure certs (December 2026).
// Prices change: when NVIDIA's page changes, change them here. The others link to their page for the price.
// `prep` is the KodeKloud course for that exam (a key in src/lib/courses.ts); it shows once it has a link.
export type Cert = { by: 'NVIDIA' | 'Linux Foundation'; code: string; name: string; level: string; href: string; what: string; optional?: boolean; prep?: CourseKey; exam?: string };
const NV = 'https://www.nvidia.com/en-us/learn/certification/';
const LF = 'https://training.linuxfoundation.org/certification/';
export const CERTS = {
  lfcs: { by: 'Linux Foundation', code: 'LFCS', name: 'Certified System Administrator', level: 'Hands-on exam', href: `${LF}linux-foundation-certified-sysadmin-lfcs/`, what: 'Run and fix a Linux server from the terminal.', optional: true, prep: 'lfcs' },
  kcna: { by: 'Linux Foundation', code: 'KCNA', name: 'Kubernetes and Cloud Native Associate', level: 'Associate', href: `${LF}kubernetes-cloud-native-associate/`, what: 'The words and ideas of Kubernetes. A warm-up for the CKA.', optional: true, prep: 'kcna' },
  cka: { by: 'Linux Foundation', code: 'CKA', name: 'Certified Kubernetes Administrator', level: 'Hands-on exam', href: `${LF}certified-kubernetes-administrator-cka/`, what: 'Run and fix a real cluster against the clock.', prep: 'cka' },
  aiio: { by: 'NVIDIA', code: 'NCA-AIIO', name: 'AI Infrastructure and Operations', level: 'Associate', href: `${NV}ai-infrastructure-operations-associate/`, what: 'Your first NVIDIA cert: the basics of AI computing for infrastructure and operations.', exam: '1 hour · $125' },
  genl: { by: 'NVIDIA', code: 'NCA-GENL', name: 'Generative AI LLMs', level: 'Associate', href: `${NV}generative-ai-llm-associate/`, what: 'The FDE\'s first NVIDIA cert: building and running apps on large language models.', prep: 'nca-genl' },
  aii: { by: 'NVIDIA', code: 'NCP-AII', name: 'AI Infrastructure', level: 'Professional', href: `${NV}ai-infrastructure-professional/`, what: 'Bring up GPU servers and clusters and prove they work: HGX systems and BMC, the control plane, NCCL and HPL tests, BlueField.', exam: '2 hours · $400' },
  aio: { by: 'NVIDIA', code: 'NCP-AIO', name: 'AI Operations', level: 'Professional', href: `${NV}ai-operations-professional/`, what: 'Run the GPU platform every day: Kubernetes, Slurm and Run:ai scheduling, MIG, monitoring with DCGM, and fixing it when it breaks.', exam: '2 hours · $500' },
  ain: { by: 'NVIDIA', code: 'NCP-AIN', name: 'AI Networking', level: 'Professional', href: `${NV}ai-networking-professional/`, what: 'Deploy and configure NVIDIA networking, the fast links between GPU servers for models too big for one.', exam: '2 hours · $500' },
  apc: { by: 'NVIDIA', code: 'NCA-APC', name: 'AI Power and Cooling', level: 'Associate', href: `${NV}ai-power-and-cooling-associate/`, what: 'The power, cooling and mechanical systems behind AI data centers, and working safely with the other trades.', exam: '1 hour · $125' },
  ari: { by: 'NVIDIA', code: 'NCP-ARI', name: 'AI Rack and Interconnect', level: 'Professional', href: `${NV}ai-rack-and-interconnect-professional/`, what: 'Safely install, cable and connect NVIDIA AI infrastructure in the rack.', exam: '2 hours · $400' },
  aai: { by: 'NVIDIA', code: 'NCP-AAI', name: 'Agentic AI', level: 'Professional', href: `${NV}agentic-ai-professional/`, what: 'Build and govern systems of agents that call the models and act on real systems.' },
  genlp: { by: 'NVIDIA', code: 'NCP-GENL', name: 'Generative AI LLMs', level: 'Professional', href: `${NV}generative-ai-llm-professional/`, what: 'Design, train and tune the models themselves, for when a customer needs one of their own.', optional: true },
} satisfies Record<string, Cert>;
export type CertKey = keyof typeof CERTS;

// Two roles share one road, then split.
//   both:  phases 1 to 3, the ground every AI role stands on
//   infra: AI Infrastructure Engineer, runs the GPUs and the model servers
//   fde:   Forward Deployed Engineer, builds with the models at a customer and ships it there
export type Track = 'both' | 'infra' | 'fde';
export const TRACKS = {
  infra: {
    name: 'AI Infrastructure Engineer', short: 'AI Infra Engineer', hue: '#2563eb',
    does: 'Keeps the GPUs and model servers fast, reliable and affordable.',
    owns: ['GPU clusters', 'vLLM and llm-d', 'Monitoring and cost', 'GPU networks'],
    pick: 'servers, networks, and making a number go down.',
  },
  fde: {
    name: 'Forward Deployed Engineer', short: 'FDE', hue: '#0f857b',
    does: 'Works with a customer, builds AI on their data and ships it into their systems.',
    owns: ['LLM apps and APIs', 'RAG and agents', 'Evals', 'Deploying in locked-down clouds'],
    pick: 'building fast, talking to people, and a new problem every month.',
  },
} as const;

// The stages grouped into phases. Each phase ends with a cert that proves it.
// `id` is the anchor (#phase-<id>), `n` the number people see (both tracks have a phase 4 and 5).
// `measure`: what to measure and write down in the phase, shown on the roadmap.
// `gains`: the skills you come out of the phase with, a few words each, for the front page road.
// `branches`: the routes a phase forks into, each with its certs in order (NVIDIA's own split for the professional tier:
//   Operations and platform = NCP-AIO, Hardware and architecture = NCP-AII, from their exam pages).
// `cross`: a cert from the other track that this phase leads to as well (Generative AI side to NCP-AIO).
export type Phase = { id: string; measure: string; n: number; track: Track; name: string; line: string; hue: string; stages: number[]; certs: CertKey[]; gains: string[]; branches?: { name: string; certs: CertKey[] }[]; cross?: { cert: CertKey; to: string; why: string } };
export const PHASES: Phase[] = [
  { id: '1', measure: "How long a broken service takes you to fix from the logs.", n: 1, track: 'both', name: 'The ground', line: 'The server and the box the app ships in.', hue: '#64748b', stages: [1, 2], certs: ['lfcs'], gains: ['Linux servers', 'Networking basics', 'Python', 'Docker'] },
  { id: '2', measure: "How long it takes you to find out why a pod is broken.", n: 2, track: 'both', name: 'Kubernetes', line: 'Where the models will run, next to everything else.', hue: '#64748b', stages: [3], certs: ['kcna', 'cka'], gains: ['Run a cluster', 'Fix broken pods'] },
  { id: '3', measure: "Tokens a second, and how much GPU memory the model used.", n: 3, track: 'both', name: 'AI on one GPU', line: 'The new part: how a model runs and how you serve it.', hue: '#64748b', stages: [4, 5], certs: ['aiio'], gains: ['GPU memory', 'Serving with vLLM', 'Batching'] },
  { id: 'infra-4', measure: "The wait for the first word and the cost per answer, with many people asking.", n: 4, track: 'infra', name: 'AI at scale', line: 'Many GPUs, real users, every day.', hue: '#2563eb', stages: [6, 7], certs: ['aio', 'aii'], gains: ['GPUs on Kubernetes', 'llm-d', 'Monitoring and cost'],
    branches: [
      { name: 'Operations and platform', certs: ['aio'] },
      { name: 'Hardware and architecture', certs: ['aii'] },
    ],
  },
  {
    id: 'infra-5', measure: "The speed between two GPU servers, or the power and heat of a rack.", n: 5, track: 'infra', name: 'Specialise', line: 'Pick the branch your job needs most. Both grow out of the hardware route.', hue: '#2563eb', stages: [],
    certs: ['ain', 'apc', 'ari'], gains: ['GPU networking', 'Racks, power and cooling'],
    // Both build on the hardware route (NCP-AII).
    branches: [
      { name: 'Networking', certs: ['ain'] },
      { name: 'The data center floor', certs: ['apc', 'ari'] },
    ],
  },
  { id: 'fde-4', measure: "How many of your test questions the app answers correctly.", n: 4, track: 'fde', name: 'Build on the models', line: 'The code around the model that a customer actually uses.', hue: '#0f857b', stages: [8], certs: ['genl'], gains: ['LLM APIs', 'RAG', 'Agents and evals'],
    cross: { cert: 'aio', to: 'infra-4', why: 'If you also want to run the GPU platform your apps sit on, NCP-AIO is the step across to AI Infrastructure.' } },
  { id: 'fde-5', measure: "The same test questions, answered inside the customer's own cloud.", n: 5, track: 'fde', name: 'Ship it at the customer', line: 'Their cloud, their logins, their data, and it keeps working after you leave.', hue: '#0f857b', stages: [9], certs: ['aai', 'genlp'], gains: ['Their cloud, their rules', 'Security and logins', 'Handover'] },
];

/** A phase's KodeKloud courses that have a link, once each, in stage order. */
export function phaseCourses(p: Phase) {
  const keys = [...new Set(p.stages.flatMap((n) => STAGE_COURSES[n] ?? []))];
  return keys.map((key) => ({ key, ...COURSES[key] })).filter((c) => c.link);
}
