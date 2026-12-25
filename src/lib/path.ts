// The AI Infrastructure Learning Path in phases, and the certificate that proves each phase.
// Used by the Learning Path page (src/pages/learning-path.astro) and the front page road (src/components/RoadToAIInfra.astro).
// Stage numbers point at the 7 stages on the Learning Path page.
import type { CourseKey } from './courses';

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
  genl: { by: 'NVIDIA', code: 'NCA-GENL', name: 'Generative AI LLMs', level: 'Associate', href: `${NV}generative-ai-llm-associate/`, what: 'If you lean towards the apps built on the models.', optional: true, prep: 'nca-genl' },
  aii: { by: 'NVIDIA', code: 'NCP-AII', name: 'AI Infrastructure', level: 'Professional', href: `${NV}ai-infrastructure-professional/`, what: 'Deploy, configure and validate NVIDIA AI infrastructure: bring up the servers, install the cluster, prove it works.', exam: '2 hours · $400' },
  aio: { by: 'NVIDIA', code: 'NCP-AIO', name: 'AI Operations', level: 'Professional', href: `${NV}ai-operations-professional/`, what: 'Monitor, troubleshoot and optimize NVIDIA AI infrastructure once it runs.', exam: '2 hours · $500' },
  ain: { by: 'NVIDIA', code: 'NCP-AIN', name: 'AI Networking', level: 'Professional', href: `${NV}ai-networking-professional/`, what: 'Deploy and configure NVIDIA networking, the fast links between GPU servers for models too big for one.', exam: '2 hours · $500' },
  apc: { by: 'NVIDIA', code: 'NCA-APC', name: 'AI Power and Cooling', level: 'Associate', href: `${NV}ai-power-and-cooling-associate/`, what: 'The power, cooling and mechanical systems behind AI data centers, and working safely with the other trades.', exam: '1 hour · $125' },
  ari: { by: 'NVIDIA', code: 'NCP-ARI', name: 'AI Rack and Interconnect', level: 'Professional', href: `${NV}ai-rack-and-interconnect-professional/`, what: 'Safely install, cable and connect NVIDIA AI infrastructure in the rack.', exam: '2 hours · $400' },
  aai: { by: 'NVIDIA', code: 'NCP-AAI', name: 'Agentic AI', level: 'Professional', href: `${NV}agentic-ai-professional/`, what: 'Build and govern systems of agents that call the models.' },
  genlp: { by: 'NVIDIA', code: 'NCP-GENL', name: 'Generative AI LLMs', level: 'Professional', href: `${NV}generative-ai-llm-professional/`, what: 'Design, train and tune the models themselves.' },
} satisfies Record<string, Cert>;
export type CertKey = keyof typeof CERTS;

// The stages grouped into phases. Each phase ends with a cert that proves it.
// The last phase has no stages: it is where the path branches into a specialty.
// `gains`: the skills you come out of the phase with, a few words each, for the front page road.
// `branches`: only in the last phase, the specialties the trunk forks into, each with its certs in order.
export type Phase = { name: string; line: string; hue: string; stages: number[]; certs: CertKey[]; gains: string[]; branches?: { name: string; certs: CertKey[] }[] };
export const PHASES: Phase[] = [
  { name: 'The ground', line: 'The server and the box the app ships in.', hue: '#0e9f8e', stages: [1, 2], certs: ['lfcs'], gains: ['Linux servers', 'Networking basics', 'Docker'] },
  { name: 'Kubernetes', line: 'Where the models will run, next to everything else.', hue: '#3b6ef5', stages: [3], certs: ['kcna', 'cka'], gains: ['Run a cluster', 'Fix broken pods'] },
  { name: 'AI on one GPU', line: 'The new part: how a model runs and how you serve it.', hue: '#7c4dff', stages: [4, 5], certs: ['aiio', 'genl'], gains: ['GPU memory', 'Serving with vLLM', 'Batching'] },
  { name: 'AI at scale', line: 'Many GPUs, real users, every day.', hue: '#e8701c', stages: [6, 7], certs: ['aii', 'aio'], gains: ['GPUs on Kubernetes', 'llm-d', 'Monitoring and cost'] },
  {
    name: 'Specialise', line: 'Pick the branch your job needs most.', hue: '#d6336c', stages: [],
    certs: ['ain', 'apc', 'ari', 'aai', 'genlp'], gains: ['GPU networking', 'Racks, power and cooling', 'Agents', 'Model tuning'],
    branches: [
      { name: 'Networking', certs: ['ain'] },
      { name: 'The data center floor', certs: ['apc', 'ari'] },
      { name: 'Agents', certs: ['aai'] },
      { name: 'The models', certs: ['genlp'] },
    ],
  },
];
