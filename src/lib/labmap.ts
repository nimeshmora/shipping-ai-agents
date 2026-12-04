// The AI Infra Lab map (src/components/LabMap.astro): the areas of AI infrastructure, each split into smaller areas.
// Every Bench Log sits on the map as one point, in the area it mainly tested (`main`), with thin lines to the
// other areas it touched (`also`). Areas with no test yet show dashed: that is where the next tests can go.
// Put a new log on the map by adding its slug to PLACES below.

export type Area = { id: string; name: string; hue: string; subs: { id: string; name: string }[] };

export const AREAS: Area[] = [
  { id: 'gpu', name: 'GPUs and hardware', hue: '#8b5cf6', subs: [
    { id: 'vram', name: 'GPU memory' }, { id: 'quant', name: 'Quantization' }, { id: 'energy', name: 'Energy' },
    { id: 'cpu', name: 'CPU vs GPU' }, { id: 'multi', name: 'Multi-GPU' },
  ] },
  { id: 'serve', name: 'Serving models', hue: '#c026d3', subs: [
    { id: 'servers', name: 'Model servers' }, { id: 'batching', name: 'Many users' }, { id: 'kv', name: 'Context and KV cache' },
    { id: 'routing', name: 'Routing' },
  ] },
  { id: 'k8s', name: 'Kubernetes', hue: '#3b82f6', subs: [
    { id: 'gpusched', name: 'GPUs on pods' }, { id: 'debug', name: 'Debugging' }, { id: 'scale', name: 'Autoscaling' },
    { id: 'storage', name: 'Storage' },
  ] },
  { id: 'models', name: 'Models', hue: '#10b981', subs: [
    { id: 'tokens', name: 'Tokens and languages' }, { id: 'size', name: 'Model size' }, { id: 'tune', name: 'Fine-tuning' },
    { id: 'rag', name: 'RAG' },
  ] },
  { id: 'ops', name: 'Running it', hue: '#f59e0b', subs: [
    { id: 'cost', name: 'Cost' }, { id: 'observe', name: 'Monitoring' }, { id: 'reliable', name: 'Reliability' },
    { id: 'security', name: 'Security' },
  ] },
  { id: 'agents', name: 'Agents and apps', hue: '#f43f5e', subs: [
    { id: 'agents', name: 'AI for ops' }, { id: 'gateway', name: 'Gateways' }, { id: 'evals', name: 'Evals' },
  ] },
];

// Where each Bench Log sits: "area/sub". Keep it to what the test really measured.
export const PLACES: Record<string, { main: string; also: string[] }> = {
  'will-it-fit': { main: 'gpu/vram', also: ['gpu/quant', 'gpu/cpu', 'serve/servers'] },
  'long-context': { main: 'serve/kv', also: ['gpu/vram'] },
  'k8s-gpu-sharing': { main: 'k8s/gpusched', also: ['serve/servers', 'serve/batching', 'serve/routing'] },
  'kubectl-why': { main: 'k8s/debug', also: ['agents/agents', 'models/size'] },
  'energy-per-answer': { main: 'gpu/energy', also: ['serve/batching', 'ops/cost'] },
  'same-question-seven-languages': { main: 'models/tokens', also: ['gpu/energy', 'ops/cost'] },
};
