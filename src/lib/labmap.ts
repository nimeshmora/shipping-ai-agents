// The AI infrastructure map on the front page (src/components/LabMap.astro).
// Three levels: areas, the parts of each area, and the topics inside each part.
// Every run in src/lib/latest.ts sits on the map as one point, at the topic it mainly measured (`main`),
// with lines to the other topics it touched (`also`). Parts with no run yet show dashed.
// Put a new run on the map by adding the last part of its page address to PLACES below.

export type Leaf = { id: string; name: string };
export type Part = { id: string; name: string; leaves: Leaf[] };
export type Area = { id: string; name: string; hue: string; subs: Part[] };

const L = (s: string): Leaf[] => s.split('|').map((x) => { const [id, name] = x.split(':'); return { id, name }; });

export const AREAS: Area[] = [
  { id: 'gpu', name: 'GPUs and hardware', hue: '#8b5cf6', subs: [
    { id: 'vram', name: 'GPU memory', leaves: L('sizing:Will it fit|oom:Out of memory|weights:Weights') },
    { id: 'quant', name: 'Quantization', leaves: L('q4:4-bit|q8:8-bit|gguf:GGUF') },
    { id: 'energy', name: 'Energy', leaves: L('perans:Per answer|idle:Idle power|meter:NVML meter') },
    { id: 'cpu', name: 'CPU vs GPU', leaves: L('offload:Offload|cpuonly:CPU only') },
    { id: 'multi', name: 'Multi-GPU', leaves: L('tp:Tensor parallel|nvlink:NVLink') },
    { id: 'chips', name: 'Other chips', leaves: L('tpu:TPU|trainium:Trainium') },
  ] },
  { id: 'serve', name: 'Serving models', hue: '#c026d3', subs: [
    { id: 'servers', name: 'Model servers', leaves: L('ollama:Ollama|vllm:vLLM|tgi:TGI') },
    { id: 'batching', name: 'Many users', leaves: L('concurrency:16 at once|cbatch:Continuous batching') },
    { id: 'kv', name: 'KV cache', leaves: L('long:Long context|kv8:8-bit cache|paged:Paged attention') },
    { id: 'routing', name: 'Routing', leaves: L('prefix:Prefix cache|llmd:llm-d') },
    { id: 'speed', name: 'Speed', leaves: L('ttft:First token|tps:Tokens a second') },
  ] },
  { id: 'k8s', name: 'Kubernetes', hue: '#3b82f6', subs: [
    { id: 'gpusched', name: 'GPUs on pods', leaves: L('plugin:Device plugin|slicing:Time-slicing|mig:MIG') },
    { id: 'debug', name: 'Debugging', leaves: L('crash:CrashLoop|pending:Pending|pull:ImagePull') },
    { id: 'scale', name: 'Autoscaling', leaves: L('hpa:HPA|keda:KEDA|nodes:Node scaling') },
    { id: 'storage', name: 'Storage', leaves: L('pvc:PVC|modelfiles:Model files') },
    { id: 'sched', name: 'Scheduling', leaves: L('taints:Taints|pools:Node pools') },
  ] },
  { id: 'models', name: 'Models', hue: '#10b981', subs: [
    { id: 'tokens', name: 'Tokens', leaves: L('tokenizers:Tokenizers|langs:Other languages|loops:Loops') },
    { id: 'size', name: 'Model size', leaves: L('small:Small models|params:Parameters') },
    { id: 'tune', name: 'Fine-tuning', leaves: L('lora:LoRA|qlora:QLoRA') },
    { id: 'rag', name: 'RAG', leaves: L('embed:Embeddings|vdb:Vector DB') },
    { id: 'pick', name: 'Picking one', leaves: L('open:Open weights|licence:Licences') },
  ] },
  { id: 'ops', name: 'Running it', hue: '#f59e0b', subs: [
    { id: 'cost', name: 'Cost', leaves: L('credits:Credits|per1k:Per 1,000 answers') },
    { id: 'observe', name: 'Monitoring', leaves: L('gpumetrics:GPU metrics|latency:Latency') },
    { id: 'reliable', name: 'Reliability', leaves: L('slo:SLOs|failover:Failover') },
    { id: 'security', name: 'Security', leaves: L('secrets:Secrets|isolation:Isolation') },
    { id: 'capacity', name: 'Capacity', leaves: L('plan:Planning|quotas:Quotas') },
  ] },
  { id: 'agents', name: 'Agents and apps', hue: '#f43f5e', subs: [
    { id: 'aiops', name: 'AI for ops', leaves: L('kubectl:kubectl helper|triage:Triage') },
    { id: 'gateway', name: 'Gateways', leaves: L('api:Chat API|limits:Rate limits') },
    { id: 'evals', name: 'Evals', leaves: L('right:Right answers|badfix:Bad fixes') },
    { id: 'tools', name: 'Tool use', leaves: L('mcp:MCP|funcs:Functions') },
    { id: 'multiagent', name: 'Multi-agent', leaves: L('handoff:Hand-offs|memory:Memory') },
  ] },
  { id: 'cloud', name: 'Cloud and platforms', hue: '#06b6d4', subs: [
    { id: 'managed', name: 'Managed models', leaves: L('bedrock:Bedrock|vertex:Agent Platform|foundry:Foundry') },
    { id: 'gpucloud', name: 'GPU servers', leaves: L('kodebox:KodeBox|spot:Spot GPUs') },
    { id: 'serverless', name: 'Serverless', leaves: L('zero:Scale to zero|cold:Cold starts') },
    { id: 'regions', name: 'Regions', leaves: L('distance:Distance|datarules:Data rules') },
  ] },
  { id: 'linux', name: 'Linux and the server', hue: '#84cc16', subs: [
    { id: 'shell', name: 'Shell', leaves: L('ssh:SSH|systemd:systemd|journal:journalctl') },
    { id: 'drivers', name: 'Drivers', leaves: L('nvidia:NVIDIA driver|cuda:CUDA') },
    { id: 'containers', name: 'Containers', leaves: L('docker:Docker|gpuct:GPU containers') },
    { id: 'memory', name: 'Memory', leaves: L('swap:Swap|ram:RAM') },
    { id: 'desktop', name: 'Remote desktop', leaves: L('xfce:XFCE|tunnel:SSH tunnel') },
  ] },
];

// Where each run sits: "area/part/topic" (or "area/part"). Keep it to what the run really measured.
// The key is the last part of the run's page address.
export const PLACES: Record<string, { main: string; also: string[] }> = {
  'will-it-fit': { main: 'gpu/vram/sizing', also: ['gpu/quant/q4', 'gpu/cpu/offload', 'serve/servers/ollama', 'cloud/gpucloud/kodebox'] },
  'long-context': { main: 'serve/kv/long', also: ['serve/kv/kv8', 'gpu/vram/oom'] },
  'k8s-gpu-sharing': { main: 'k8s/gpusched/slicing', also: ['k8s/gpusched/plugin', 'serve/servers/vllm', 'serve/batching/concurrency', 'serve/routing/prefix'] },
  'kubectl-why': { main: 'agents/aiops/kubectl', also: ['k8s/debug/pending', 'models/size/small', 'agents/evals/badfix'] },
  'energy-per-answer': { main: 'gpu/energy/perans', also: ['gpu/energy/idle', 'serve/batching/concurrency', 'ops/cost/per1k'] },
  'same-question-seven-languages': { main: 'models/tokens/langs', also: ['models/tokens/loops', 'gpu/energy/perans', 'ops/cost/credits'] },
  '01-giving-my-server-a-screen': { main: 'linux/desktop/xfce', also: ['linux/desktop/tunnel', 'linux/memory/swap', 'linux/shell/ssh'] },
};
