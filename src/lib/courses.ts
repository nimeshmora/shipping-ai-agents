// KodeKloud courses for the "Learn it properly" box at the end of a post (src/components/CoursesBox.astro).
//
// COURSES: every course used anywhere, once. `page` is the plain course page (to check what it is),
// `link` is my tracking link. A post's box shows only when all its courses have a `link`, so courses
// can be added here before their links exist.
// `thumb` is the course's own thumbnail from kodekloud.com/courses (the 500 px version), saved in public/courses/.
// FOR_POST: which courses go at the end of each post, in order, with one plain line on why that
// course fits that post. The key is the post's slug.
// The courses are evergreen. The sale line in the box is separate: it uses SALE_UNTIL in src/lib/site.ts
// and disappears on its own after that date.

// `short`: a shorter name for tight spots like the front page tree.
export type Course = { title: string; page: string; link: string; thumb?: string; short?: string };

export const COURSES = {
  'ai-foundations': { title: 'AI Foundations for Technical Professionals', short: 'AI Foundations', page: 'https://kodekloud.com/courses/ai-foundations-for-technical-professionals', link: 'https://tidd.ly/3VdadyW', thumb: 'courses/ai-foundations.png' },
  'ai-infrastructure': { title: 'AI Infrastructure: LLM-D, vLLM and GPUs', short: 'AI Infrastructure: vLLM and GPUs', page: 'https://kodekloud.com/courses/ai-infrastructure-llm-d-vllm-and-gpus', link: 'https://tidd.ly/4tCDnnK', thumb: 'courses/ai-infrastructure.jpg' },
  'llm-d': { title: 'LLM-d: A Deep Dive', short: 'llm-d Deep Dive', page: 'https://kodekloud.com/courses/llm-d-a-deep-dive', link: 'https://tidd.ly/4joDsGR', thumb: 'courses/llm-d.png' },
  'openai': { title: 'Introduction to OpenAI', short: 'OpenAI', page: 'https://kodekloud.com/courses/introduction-to-openai', link: 'https://tidd.ly/4lkHBOI', thumb: 'courses/openai.webp' },
  'ollama': { title: 'Running Local LLMs With Ollama', short: 'Ollama', page: 'https://kodekloud.com/courses/running-local-llms-with-ollama', link: 'https://tidd.ly/4gbtfN8', thumb: 'courses/ollama.webp' },
  'linux-basics': { title: 'Linux Basics', page: 'https://kodekloud.com/courses/the-linux-basics-course', link: 'https://tidd.ly/3X5PMEE', thumb: 'courses/linux-basics.webp' },
  'shell-scripts': { title: 'Shell Scripts for Beginners', short: 'Shell Scripts', page: 'https://kodekloud.com/courses/shell-scripts-for-beginners', link: 'https://tidd.ly/4CD55F3', thumb: 'courses/shell-scripts.webp' },
  'docker-beginners': { title: 'Docker for the Absolute Beginner', short: 'Docker', page: 'https://kodekloud.com/courses/docker-training-course-for-the-absolute-beginner', link: 'https://tidd.ly/4CyJ9e6', thumb: 'courses/docker-beginners.png' },
  'k8s-beginners': { title: 'Kubernetes for the Absolute Beginners', short: 'Kubernetes for Beginners', page: 'https://kodekloud.com/courses/kubernetes-for-the-absolute-beginners-hands-on', link: 'https://tidd.ly/4B19Ia8', thumb: 'courses/k8s-beginners.webp' },
  'cka': { title: 'Certified Kubernetes Administrator (CKA)', short: 'CKA', page: 'https://kodekloud.com/courses/cka-certification-course-certified-kubernetes-administrator', link: 'https://tidd.ly/3Xm8tEb', thumb: 'courses/cka.webp' },
  'k8s-finops-agent': { title: 'Building Kubernetes FinOps AI Agent', short: 'FinOps AI Agent', page: 'https://kodekloud.com/courses/building-kubernetes-finops-ai-agent', link: 'https://tidd.ly/4zV2Gmr', thumb: 'courses/k8s-finops-agent.avif' },
  'mlops': { title: 'Fundamentals of MLOps', page: 'https://kodekloud.com/courses/fundamentals-of-mlops', link: '' },
  // Added for the Learning Path phases and certs (Dec 2026). Each shows once its tracking link is filled in.
  'python-basics': { title: 'Python Basics', page: 'https://kodekloud.com/courses/python-basics', link: '' },
  'lfcs': { title: 'Linux Foundation Certified System Administrator (LFCS)', short: 'LFCS', page: 'https://kodekloud.com/courses/linux-foundation-certified-system-administrator-lfcs', link: '' },
  'kcna': { title: 'Kubernetes and Cloud Native Associate (KCNA)', short: 'KCNA', page: 'https://kodekloud.com/courses/kubernetes-and-cloud-native-associate-kcna', link: '' },
  'helm': { title: 'Helm for Beginners', page: 'https://kodekloud.com/courses/helm-for-beginners', link: '' },
  'nca-genl': { title: 'NVIDIA Generative AI LLMs Associate Certification', short: 'NCA-GENL prep', page: 'https://kodekloud.com/courses/nvidia-generative-ai-llms-associate-certification', link: '' },
  'kserve': { title: 'KServe Fundamentals: Serving ML Models on Kubernetes', short: 'KServe', page: 'https://kodekloud.com/courses/kserve-fundamentals-serving-ml-models-on-kubernetes', link: '' },
  'k8s-networking': { title: 'Kubernetes Networking Deep Dive', short: 'K8s Networking', page: 'https://kodekloud.com/courses/kubernetes-networking', link: '' },
  'grafana-prometheus': { title: 'Grafana and Prometheus for Metrics-Driven Observability', short: 'Grafana and Prometheus', page: 'https://kodekloud.com/courses/grafana-prometheus-for-metrics-driven-observability', link: '' },
  'argocd': { title: 'GitOps with ArgoCD', short: 'ArgoCD', page: 'https://kodekloud.com/courses/argocd', link: '' },
  'terraform-basics': { title: 'Terraform Basics', short: 'Terraform', page: 'https://kodekloud.com/courses/terraform-basics-training-course', link: '' },
  'fastapi': { title: 'Python API Development with FastAPI', short: 'FastAPI', page: 'https://kodekloud.com/courses/python-api-development-with-fastapi', link: '' },
  'rag': { title: 'Fundamentals of RAG', short: 'RAG', page: 'https://kodekloud.com/courses/fundamentals-of-rag', link: '' },
  'vector-db': { title: 'Vector Database for GenAI', short: 'Vector DBs', page: 'https://kodekloud.com/courses/vector-database-for-genai', link: '' },
  'ai-agents-fundamentals': { title: 'AI Agents Fundamentals', short: 'AI Agents', page: 'https://kodekloud.com/courses/ai-agents-fundamentals', link: '' },
  'mcp': { title: 'MCP For Beginners', short: 'MCP', page: 'https://kodekloud.com/courses/mcp-for-beginners', link: '' },
  'kagent': { title: 'KAgent: Host Your AI Agents on Kubernetes', short: 'KAgent', page: 'https://kodekloud.com/courses/kagents-host-your-ai-agents-on-kubernetes', link: '' },
} satisfies Record<string, Course>;

export type CourseKey = keyof typeof COURSES;
type Pick = { course: CourseKey; why: string };

export const FOR_POST: Record<string, { intro: string; courses: Pick[] }> = {
  'ai-broke-my-cluster': {
    intro: 'This post was Kubernetes debugging on a real GPU cluster: taints, the device plugin, crash logs, OOMKilled and Services. If you want to get good at this, these are the KodeKloud courses I\'d go through.',
    courses: [
      { course: 'k8s-beginners', why: 'Pods, Deployments and Services from zero, with labs. Every fix here is one of those three.' },
      { course: 'cka', why: 'Troubleshooting a cluster properly. Taints, LimitRanges and broken Services are all part of the exam.' },
      { course: 'ai-infrastructure', why: 'vLLM and GPUs on Kubernetes, the setup the AI broke here.' },
    ],
  },
  'why-llm-d': {
    intro: 'This post was the problem llm-d solves, built small on one GPU. If you want to run the real thing, these are the KodeKloud courses I\'d go through.',
    courses: [
      { course: 'llm-d', why: 'The real version of my little router: llm-d\'s scheduler, prefix-cache scoring and splitting prefill from decode on Kubernetes.' },
      { course: 'ai-infrastructure', why: 'vLLM, GPUs and the KV cache, the pieces everything in this post sits on.' },
      { course: 'k8s-beginners', why: 'llm-d runs on Kubernetes. Pods, Services and Deployments from zero, if those words are new.' },
    ],
  },
  'what-is-cuda': {
    intro: 'This post was CUDA from the bottom: threads, blocks, SMs, NVIDIA\'s libraries, and a real model running on them. If you want to go further, these are the KodeKloud courses I\'d start with.',
    courses: [
      { course: 'ai-infrastructure', why: 'Running models on GPUs for real, with vLLM. Everything there sits on the CUDA libraries I poked at here.' },
      { course: 'ollama', why: 'The tool I used for the CPU against CUDA test. Running and managing models on your own machine or server.' },
      { course: 'docker-beginners', why: 'I compiled every CUDA program inside NVIDIA\'s container instead of installing the toolkit. This is where I\'d start with containers.' },
    ],
  },
  'glass-ai-server': {
    intro: 'Most of this post was vLLM, a GPU and Kubernetes working together, plus one small Docker image. If you want to build a server like this yourself, these are the KodeKloud courses I\'d go through, in this order.',
    courses: [
      { course: 'ai-infrastructure', why: 'vLLM, GPUs, batching and the KV cache. The seats and memory blocks on my glass page come straight from this.' },
      { course: 'llm-d', why: 'The next step after one GPU: sending each question to the right pod across a cluster, which my little gateway only does for two.' },
      { course: 'k8s-beginners', why: 'Deployments, Services and rolling updates from zero. The live model swap here is a plain rolling update.' },
      { course: 'docker-beginners', why: 'The gateway is a small Docker image I built on the server. This is where I\'d start with images.' },
    ],
  },
  'gpu-vs-cpu': {
    intro: 'This post was about when a GPU helps and when it doesn\'t. If you want to go further with GPUs, or with the Linux and Docker bits I used to run the test, these are the KodeKloud courses I\'d start with.',
    courses: [
      { course: 'ai-infrastructure', why: 'Running real work on GPUs, the kind that sits on the GPU and keeps it busy, which is when a GPU wins.' },
      { course: 'docker-beginners', why: 'I compiled the CUDA code inside NVIDIA\'s container instead of installing the toolkit. This is where I\'d start with containers.' },
      { course: 'linux-basics', why: 'Every step here was in a Linux terminal: nproc, lscpu, free, pipes and tee.' },
    ],
  },
  'same-question-seven-languages': {
    intro: 'This post touched on tokenizers, picking a model, GPU serving and batching. If you want to go deeper on any of that, these are the KodeKloud courses I\'d start with.',
    courses: [
      { course: 'ai-foundations', why: 'What models and tokens really are, and how to pick a model. Basically Part 1 of this post, done properly.' },
      { course: 'ai-infrastructure', why: 'Running models on your own GPUs, like I did here with Ollama, but with the tools people use in production.' },
      { course: 'llm-d', why: 'Serving lots of users at once on Kubernetes. That\'s where a few looping answers start eating real GPU time.' },
      { course: 'ollama', why: 'The tool I used for every answer in this post. Running, customizing and managing models on your own machine.' },
    ],
  },
  'energy-per-answer': {
    intro: 'This post was about running a model on a GPU and serving many people at once. These KodeKloud courses go further on both.',
    courses: [
      { course: 'ollama', why: 'The tool I used here. Running, tuning and managing models on your own machine.' },
      { course: 'ai-infrastructure', why: 'GPUs and serving with vLLM, where answering many people at once is the whole point.' },
      { course: 'llm-d', why: 'Serving models on Kubernetes at scale, which is where batching saves real energy and money.' },
    ],
  },
  'kubectl-why': {
    intro: 'This post mixed Kubernetes and a small model on my own server. If you want to get solid at either, start here.',
    courses: [
      { course: 'k8s-beginners', why: 'Pods, deployments and services from zero, with labs. You\'ll read kubectl output like the broken pods in this post.' },
      { course: 'cka', why: 'Troubleshooting a cluster properly. Fixing broken pods is a big part of the exam.' },
      { course: 'ollama', why: 'Running a model like Qwen3 on your own machine, the way I did here.' },
      { course: 'k8s-finops-agent', why: 'Building an AI agent that helps you keep Kubernetes costs down.' },
    ],
  },
  'k8s-gpu-sharing': {
    intro: 'This post was Kubernetes, GPUs and vLLM together. These KodeKloud courses cover each part.',
    courses: [
      { course: 'ai-infrastructure', why: 'vLLM and GPUs, the setup I was squeezing onto one T4 here.' },
      { course: 'llm-d', why: 'Serving models across a Kubernetes cluster, the next step after sharing one GPU.' },
      { course: 'cka', why: 'Running and fixing Kubernetes itself: scheduling, resources and pods that won\'t start.' },
    ],
  },
  'long-context': {
    intro: 'This post was about context length and GPU memory. These KodeKloud courses go deeper.',
    courses: [
      { course: 'ai-foundations', why: 'What models and tokens really are, explained from the start, so the context numbers here make sense.' },
      { course: 'ollama', why: 'The tool I used here. Running models locally and changing settings like the context size.' },
      { course: 'ai-infrastructure', why: 'Fitting models onto GPUs and serving them with vLLM.' },
    ],
  },
  'learn-linux-01-giving-my-server-a-screen': {
    intro: 'This chapter was Linux on a real server: memory, swap, packages, SSH and a desktop over a tunnel. If you want to get properly comfortable with Linux, these are the KodeKloud courses I\'d start with.',
    courses: [
      { course: 'linux-basics', why: 'Mumshad Mannambeth\'s Linux course. It takes you through the basics in order, with labs to practise on.' },
      { course: 'shell-scripts', why: 'The next step after typing commands: putting them in a script so the server does the work for you.' },
    ],
  },
  'learn-linux-02-who-does-linux-kill': {
    intro: 'This chapter was Linux memory on a real server: the OOM killer, scores, systemd and cgroup limits. If you want to get properly comfortable with Linux, these are the KodeKloud courses I\'d start with.',
    courses: [
      { course: 'linux-basics', why: 'Mumshad Mannambeth\'s Linux course. Processes, services and the basics underneath this chapter, with labs to practise on.' },
      { course: 'k8s-beginners', why: 'Where memory limits and OOMKilled pods come from. Step 10 here is what happens under a Kubernetes memory limit.' },
    ],
  },
  'learn-linux-03-rm-rf-root': {
    intro: 'This chapter was Linux files and processes on a real server: what deleting really does, mounts, /proc, builtins and the loader. If you want to get properly comfortable with Linux, these are the KodeKloud courses I\'d start with.',
    courses: [
      { course: 'linux-basics', why: 'Mumshad Mannambeth\'s Linux course. Files, permissions, processes and the filesystem under this chapter, with labs to practise on.' },
      { course: 'shell-scripts', why: 'Scripts are where rm -rf $DIR/* accidents happen. This is where you learn to write them safely.' },
    ],
  },
  'learning-path': {
    intro: 'Every course for the path, in stage order. The free chapters teach the idea; these add guided labs.',
    courses: [
      { course: 'linux-basics', why: 'Stage 1. Every GPU server runs Linux, so start here if the terminal is new to you.' },
      { course: 'shell-scripts', why: 'Stage 1. Put the commands you repeat into scripts, so the server does the work.' },
      { course: 'docker-beginners', why: 'Stage 2. Images, containers and Dockerfiles from zero, with labs.' },
      { course: 'k8s-beginners', why: 'Stage 3. Pods, deployments and services from zero, with labs.' },
      { course: 'cka', why: 'Stage 3. Running and fixing Kubernetes properly, for the on-call side of the job.' },
      { course: 'ai-foundations', why: 'Stage 4. What models and tokens really are, and how to pick a model.' },
      { course: 'ollama', why: 'Stage 5. The easy way to run and serve a model on your own machine.' },
      { course: 'ai-infrastructure', why: 'Stages 5 and 6. GPUs and serving models with vLLM. The core of the job.' },
      { course: 'llm-d', why: 'Stage 6. Serving models across many GPUs on Kubernetes, once one GPU isn\'t enough.' },
      { course: 'k8s-finops-agent', why: 'Stage 7. Keeping Kubernetes costs down, with an AI agent that helps.' },
    ],
  },
  'will-it-fit': {
    intro: 'This post was about fitting a model onto a GPU. If you want to run your own models, these KodeKloud courses are where I\'d start.',
    courses: [
      { course: 'ollama', why: 'The tool I used here. Pulling, running and managing models on your own machine.' },
      { course: 'ai-infrastructure', why: 'GPUs, memory and serving models with vLLM, the step after Ollama.' },
      { course: 'ai-foundations', why: 'What a model and its tokens really are, and how to pick one for the job.' },
    ],
  },
};

// FOR_NOTEBOOK: the courses shown in one quiet line at the end of every chapter of a notebook
// (src/components/ChapterLabs.astro). A chapter that has its own courses box, or the "Go deeper" box, skips it.
export const FOR_NOTEBOOK: Record<string, CourseKey[]> = {
  'learn-linux-the-linux-way': ['linux-basics', 'shell-scripts'],
  'kubernetes-from-the-beginning': ['k8s-beginners', 'cka'],
  'inside-the-machine': ['ai-foundations', 'ai-infrastructure'],
  'running-your-own-models': ['ollama', 'ai-infrastructure', 'llm-d'],
  'shipping-ai-agents': ['docker-beginners', 'k8s-beginners', 'k8s-finops-agent'],
};

/** The courses for a post, ready to show, or null until every one of them has a link (so a post never shows half its list). */
export function coursesFor(slug: string) {
  const p = FOR_POST[slug];
  if (!p) return null;
  const list = p.courses.map((c) => ({ ...COURSES[c.course], key: c.course, why: c.why }));
  return list.every((c) => c.link) ? { intro: p.intro, courses: list } : null;
}
