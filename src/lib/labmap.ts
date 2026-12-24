// The AI infrastructure map on the front page (src/components/LabMap.astro).
//
// OUTLINE is the field, four levels deep: area > part > topic > detail. Two spaces of indent per level.
// Each line is "Name [id]"; an area line also has its colour. Keep it to AI infrastructure work.
//
// PLACES puts every run (src/lib/latest.ts) on the map: `main` is the deepest point it really measured,
// `also` the other points it touched. Paths are ids joined with "/". The build stops if a path doesn't exist.
// The key is the last part of the run's page address.

export const OUTLINE = `
GPUs and compute [gpu] #8b5cf6
  GPU hardware [hw]
    Inside the chip [chip]
      SMs and cores [sm]
      Tensor cores [tensor]
      HBM memory [hbm]
    GPU models [models]
      T4 [t4]
      L4 [l4]
      A100 [a100]
      H100 [h100]
    Links between GPUs [links]
      PCIe [pcie]
      NVLink [nvlink]
      InfiniBand [ib]
      RDMA and RoCE [roce]
  GPU memory [mem]
    Model weights [weights]
      16-bit [b16]
      8-bit [b8]
      4-bit [b4]
    KV cache [kv]
      Per token [pertoken]
      Context length [ctx]
    Will it fit [fit]
      Sizing [sizing]
      Out of memory [oom]
      Offload to CPU [offload]
  Energy and power [power]
    Energy per answer [perans]
      One user [one]
      Many users [many]
    Idle power [idle]
    Measuring [measure]
      NVML [nvml]
      nvidia-smi [smi]
  Other chips [chips]
    TPU [tpu]
    Trainium and Inferentia [trn]
    AMD and ROCm [amd]
  CPU inference [cpu]
    CPU only [cpuonly]
    llama.cpp [llamacpp]
Serving models [serve] #c026d3
  Inference engines [engines]
    vLLM [vllm]
      PagedAttention [paged]
      Continuous batching [cbatch]
    Ollama [ollama]
      GGUF files [gguf]
      Modelfile [modelfile]
    TGI [tgi]
    TensorRT-LLM [trtllm]
    SGLang [sglang]
    Triton [triton]
    Dynamo [dynamo]
  Performance [perf]
    Latency [latency]
      Time to first token [ttft]
      Tokens per second [tps]
    Throughput [throughput]
      Many users at once [concurrency]
      Batching [batching]
    Speculative decoding [spec]
  Memory tricks [memtricks]
    Quantization [quant]
      GPTQ [gptq]
      AWQ [awq]
      q4_K_M [q4km]
      8-bit KV cache [kv8]
    Prefix caching [prefix]
    Long context [longctx]
  APIs [apis]
    OpenAI-compatible API [openai]
    Streaming [stream]
    Structured output [structured]
  Scaling out [scaleout]
    Load balancing [lb]
    Cache-aware routing [kvroute]
      llm-d [llmd]
    Prefill and decode split [pd]
Kubernetes for AI [k8s] #3b82f6
  GPU access [gpuaccess]
    Device plugin [plugin]
    GPU Operator [operator]
    Sharing a GPU [sharing]
      Time-slicing [slicing]
      MIG [mig]
      MPS [mps]
  Scheduling [sched]
    Node pools [pools]
    Taints and tolerations [taints]
    Gang scheduling [gang]
      Kueue [kueue]
      Volcano [volcano]
    Slurm [slurm]
  Autoscaling [autoscale]
    HPA [hpa]
    KEDA [keda]
    Node autoscaling [nodes]
      Cluster Autoscaler [ca]
      Karpenter [karpenter]
    Scale to zero [zero]
  Model workloads [workloads]
    Deployments [deploy]
    KServe [kserve]
    LeaderWorkerSet [lws]
    Jobs [jobs]
  Troubleshooting [debug]
    Pending [pending]
    CrashLoopBackOff [crash]
    ImagePullBackOff [pull]
    OOMKilled [oomkilled]
  Model storage [storage]
    PVC [pvc]
    Object storage [objects]
    Load time [loadtime]
Models [models] #10b981
  Model basics [basics]
    Parameters [params]
    Tokens [tokens]
      Tokenizers [tokenizers]
      Other languages [langs]
    Context window [window]
  Choosing a model [choose]
    Open weights [open]
      Llama [llama]
      Qwen [qwen]
      Mistral [mistral]
    Small models [small]
    Licences [licence]
  Adapting a model [adapt]
    Fine-tuning [tune]
      LoRA [lora]
      QLoRA [qlora]
      Full fine-tuning [full]
    Distillation [distill]
    Prompting [prompt]
  Model behaviour [behave]
    Repetition loops [loops]
    Hallucination [halluc]
    Evaluation [eval]
      Benchmarks [bench]
      Task tests [task]
Data and retrieval [data] #14b8a6
  RAG [rag]
    Chunking [chunk]
    Embeddings [embed]
    Vector databases [vdb]
      pgvector [pgvector]
      Qdrant [qdrant]
      Milvus [milvus]
    Reranking [rerank]
  Databases [db]
    SQL [sql]
    Indexes [indexes]
  Data pipelines [pipes]
    Ingestion [ingest]
    Datasets [datasets]
  Caching answers [cache]
    Semantic cache [semcache]
    Exact cache [exact]
Training [train] #6366f1
  Distributed training [dist]
    Data parallel [dp]
    Tensor parallel [tp]
    Pipeline parallel [pp]
    FSDP and DeepSpeed [fsdp]
  Training runs [runs]
    Checkpoints [ckpt]
    Experiment tracking [tracking]
  Training on Kubernetes [k8strain]
    Kubeflow Trainer [kubeflow]
    Ray [ray]
Running it [ops] #f59e0b
  Monitoring [observe]
    Prometheus and Grafana [prom]
    GPU metrics [gpumetrics]
      DCGM exporter [dcgm]
      Utilisation [util]
    Model metrics [modelmetrics]
      Latency [lat]
      Tokens per second [tps]
      Queue length [queue]
    Logs and traces [traces]
      OpenTelemetry [otel]
  Cost [cost]
    Cost per answer [perans]
      Credits [credits]
      Per 1,000 answers [per1k]
    GPU utilisation [gpuutil]
    Spot and reserved [spot]
  Reliability [reliable]
    SLOs [slo]
    Failover [failover]
    Rolling out models [rollout]
      Canary [canary]
      Model versions [versions]
  Capacity [capacity]
    Planning [plan]
    Quotas [quotas]
Security [sec] #ef4444
  Access [access]
    IAM [iam]
    API keys [keys]
    Secrets [secrets]
    RBAC [rbac]
  Isolation [isolation]
    Shared GPUs [sharedgpu]
    Tenants [tenants]
    Network policies [netpol]
  Safety [safety]
    Prompt injection [injection]
    Guardrails [guard]
    Data privacy [privacy]
  Supply chain [supply]
    Model files [modelfiles]
    Image scanning [scan]
Agents and apps [agents] #f43f5e
  Agents [agent]
    Tool use [tools]
      MCP [mcp]
      Function calling [funcs]
    Memory [memory]
    Multi-agent [multi]
  AI for ops [aiops]
    Broken pod helper [kubectl]
    Incident triage [triage]
    Runbooks [runbooks]
  AI gateways [gateway]
    Rate limits [limits]
    Model routing [mroute]
    Fallbacks [fallback]
    Usage tracking [usage]
  Evals [evals]
    Right answers [right]
    Bad fixes [badfix]
    Regression tests [regress]
Cloud and platforms [cloud] #06b6d4
  Managed models [managed]
    Amazon Bedrock [bedrock]
    Google Agent Platform [agentplatform]
    Microsoft Foundry [foundry]
  GPU servers [gpuservers]
    Cloud GPU VMs [vms]
    KodeBox [kodebox]
    Spot GPUs [spotgpu]
  Serverless GPUs [serverless]
    Cold starts [cold]
    Pay per second [persecond]
  Infrastructure as code [iac]
    Terraform [terraform]
    CI/CD [cicd]
    GitOps [gitops]
      Argo CD [argocd]
      Flux [flux]
  Internal AI platform [platform]
    Self-service [selfserve]
    Golden paths [golden]
Linux and the server [linux] #84cc16
  Networking [net]
    TCP and ports [tcp]
    DNS [dns]
  Code [code]
    Python [python]
    Bash scripts [bash]
    Go [go]
  Shell [shell]
    SSH [ssh]
    systemd [systemd]
    journalctl [journal]
  GPU drivers [drivers]
    NVIDIA driver [nvidia]
    CUDA [cuda]
    Container toolkit [ctk]
  Containers [containers]
    Docker [docker]
    GPU containers [gpuct]
  Resources [res]
    Memory and swap [swap]
    Disk [disk]
    Remote desktop [desktop]
      XFCE [xfce]
      SSH tunnel [tunnel]
`;

export const PLACES: Record<string, { main: string; also: string[] }> = {
  'ai-broke-my-cluster': { main: 'k8s/debug/pending', also: ['k8s/gpuaccess/plugin', 'k8s/sched/taints', 'k8s/debug/crash', 'k8s/debug/oomkilled', 'k8s/gpuaccess/sharing/slicing', 'serve/engines/vllm', 'gpu/hw/models/t4'] },
  'why-llm-d': { main: 'serve/scaleout/kvroute/llmd', also: ['serve/memtricks/prefix', 'gpu/mem/kv', 'serve/perf/latency/ttft', 'serve/scaleout/lb', 'serve/engines/vllm', 'gpu/hw/models/t4'] },
  'what-is-cuda': { main: 'linux/drivers/cuda', also: ['gpu/hw/chip/sm', 'linux/containers/gpuct', 'serve/engines/ollama', 'gpu/hw/models/t4', 'gpu/cpu/cpuonly'] },
  'gpu-vs-cpu': { main: 'gpu/hw/chip/sm', also: ['gpu/cpu/cpuonly', 'gpu/hw/links/pcie', 'gpu/hw/models/t4'] },
  'glass-ai-server': { main: 'serve/engines/vllm/cbatch', also: ['gpu/mem/kv', 'serve/perf/latency/ttft', 'serve/perf/latency/tps', 'ops/reliable/rollout', 'serve/scaleout/lb', 'k8s/workloads/deploy', 'ops/observe/modelmetrics/queue', 'k8s/gpuaccess/sharing/slicing'] },
  'will-it-fit': { main: 'gpu/mem/fit/sizing', also: ['gpu/mem/weights/b4', 'gpu/mem/fit/offload', 'gpu/hw/models/t4', 'serve/engines/ollama', 'cloud/gpuservers/kodebox'] },
  'long-context': { main: 'serve/memtricks/longctx', also: ['serve/memtricks/quant/kv8', 'gpu/mem/kv/ctx', 'gpu/mem/fit/oom'] },
  'k8s-gpu-sharing': { main: 'k8s/gpuaccess/sharing/slicing', also: ['k8s/gpuaccess/plugin', 'serve/engines/vllm', 'serve/perf/throughput/concurrency', 'serve/scaleout/kvroute/llmd', 'serve/memtricks/prefix'] },
  'kubectl-why': { main: 'agents/aiops/kubectl', also: ['k8s/debug/pending', 'models/choose/small', 'agents/evals/badfix', 'gpu/cpu/cpuonly'] },
  'energy-per-answer': { main: 'gpu/power/perans/many', also: ['gpu/power/perans/one', 'gpu/power/idle', 'gpu/power/measure/nvml', 'serve/perf/throughput/batching', 'ops/cost/perans/per1k'] },
  'same-question-seven-languages': { main: 'models/basics/tokens/langs', also: ['models/basics/tokens/tokenizers', 'models/behave/loops', 'gpu/power/perans/many', 'ops/cost/perans/credits'] },
  '03-i-ran-rm-rf-root': { main: 'linux/res/disk', also: ['linux/shell/ssh', 'linux/code/bash', 'linux/shell/systemd'] },
  '02-who-does-linux-kill': { main: 'linux/res/swap', also: ['k8s/debug/oomkilled', 'gpu/mem/fit/oom', 'linux/shell/systemd', 'linux/shell/journal'] },
  '01-giving-my-server-a-screen': { main: 'linux/res/desktop/xfce', also: ['linux/res/desktop/tunnel', 'linux/res/swap', 'linux/shell/ssh'] },
};

export type MapNode = { path: string; name: string; depth: number; hue: string; kids: MapNode[] };

/** The outline as a tree. */
export function mapTree(): MapNode {
  const root: MapNode = { path: '', name: 'AI infrastructure', depth: 0, hue: '#8f80ff', kids: [] };
  const stack: MapNode[] = [root];
  for (const raw of OUTLINE.split('\n')) {
    if (!raw.trim()) continue;
    const depth = (raw.match(/^ */)![0].length / 2) + 1;
    const m = raw.trim().match(/^(.*?) \[([a-z0-9]+)\](?: (#[0-9a-f]{6}))?$/i);
    if (!m) throw new Error(`labmap: can't read line "${raw}"`);
    const parent = stack[depth - 1];
    const node: MapNode = { path: parent.path ? `${parent.path}/${m[2]}` : m[2], name: m[1], depth, hue: m[3] ?? parent.hue, kids: [] };
    parent.kids.push(node);
    stack[depth] = node;
    stack.length = depth + 1;
  }
  return root;
}

export type Placed = { path: string; name: string; depth: number; hue: string; x: number; y: number; r: number; parent: string | null; kids: Placed[] };

/** Circles inside circles: each node's children are packed tightly inside it, and the root fills `size`. */
export function packTree(root: MapNode, size: number): Placed[] {
  type C = { x: number; y: number; r: number };
  const pad = (depth: number) => (depth === 0 ? 0.9 : depth === 1 ? 0.55 : 0.35);
  const local = new Map<MapNode, C[]>(); // child positions around their parent's centre
  const radius = new Map<MapNode, number>();
  const fits = (c: C, placed: C[]) => placed.every((p) => Math.hypot(c.x - p.x, c.y - p.y) >= p.r + c.r - 1e-6);

  function place(rs: number[]): C[] {
    const placed: C[] = [];
    for (const r of rs) {
      if (!placed.length) { placed.push({ x: 0, y: 0, r }); continue; }
      const cands: C[] = [];
      for (const a of placed) {
        for (let t = 0; t < 24; t++) cands.push({ x: a.x + (a.r + r) * Math.cos((t * Math.PI) / 12), y: a.y + (a.r + r) * Math.sin((t * Math.PI) / 12), r });
        for (const b of placed) {
          if (a === b) continue;
          const d = Math.hypot(b.x - a.x, b.y - a.y), ra = a.r + r, rb = b.r + r;
          if (d === 0 || d > ra + rb || d < Math.abs(ra - rb)) continue;
          const l = (ra * ra - rb * rb + d * d) / (2 * d), h = Math.sqrt(Math.max(0, ra * ra - l * l));
          const ux = (b.x - a.x) / d, uy = (b.y - a.y) / d, mx = a.x + ux * l, my = a.y + uy * l;
          cands.push({ x: mx - uy * h, y: my + ux * h, r }, { x: mx + uy * h, y: my - ux * h, r });
        }
      }
      // keep the group round: take the spot that grows the outer circle least
      const outer = Math.max(...placed.map((p) => Math.hypot(p.x, p.y) + p.r));
      const grow = (c: C) => Math.max(outer, Math.hypot(c.x, c.y) + c.r);
      placed.push(cands.filter((c) => fits(c, placed)).sort((p, q) => grow(p) - grow(q) || Math.hypot(p.x, p.y) - Math.hypot(q.x, q.y))[0]);
    }
    return placed;
  }

  function measure(n: MapNode): number {
    if (!n.kids.length) { radius.set(n, 1); return 1; }
    const rs = n.kids.map(measure);
    const order = rs.map((_, i) => i).sort((a, b) => rs[b] - rs[a]);
    const sorted = place(order.map((i) => rs[i]));
    const placed: C[] = [];
    order.forEach((i, k) => { placed[i] = sorted[k]; });
    // centre the group on its smallest enclosing circle: step toward the farthest circle, smaller each time
    let cx = 0, cy = 0;
    for (let it = 0; it < 600; it++) {
      let far = placed[0], fd = -1;
      for (const p of placed) { const d = Math.hypot(p.x - cx, p.y - cy) + p.r; if (d > fd) { fd = d; far = p; } }
      const step = 0.5 / (it + 2);
      cx += (far.x - cx) * step; cy += (far.y - cy) * step;
    }
    const R = Math.max(...placed.map((p) => Math.hypot(p.x - cx, p.y - cy) + p.r));
    local.set(n, placed.map((p) => ({ x: p.x - cx, y: p.y - cy, r: p.r })));
    const r = R + pad(n.depth);
    radius.set(n, r);
    return r;
  }
  measure(root);

  const out: Placed[] = [];
  const k = size / 2 / radius.get(root)!;
  function walk(n: MapNode, x: number, y: number, parent: string | null): Placed {
    const p: Placed = { path: n.path, name: n.name, depth: n.depth, hue: n.hue, x, y, r: radius.get(n)! * k, parent, kids: [] };
    out.push(p);
    const ls = local.get(n) ?? [];
    p.kids = n.kids.map((c, i) => walk(c, x + ls[i].x * k, y + ls[i].y * k, n.path));
    return p;
  }
  walk(root, size / 2, size / 2, null);
  return out;
}
