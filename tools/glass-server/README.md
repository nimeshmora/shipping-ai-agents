# glass-server

A small AI server with a glass wall. Every question goes through a gateway that times each step and shows it live on a web page: waiting for a seat, which pod it went to, reading the question, writing the answer, how many memory blocks it used, who it shared the GPU with, and the GPU energy it used. At the end you get a receipt.

Used in [Bench Log #8](https://nimeshmora.github.io/shipping-ai-agents/engine-room/logs/glass-ai-server/).

```
gateway/app.py          the gateway (FastAPI): seats, timing, energy, live view
gateway/web/index.html  the page
gateway/Dockerfile      the gateway image
k8s/vllm.yaml           vLLM (Qwen3-0.6B) Deployment and Service
k8s/gateway.yaml        the gateway Deployment, its RBAC and a NodePort on 30080
crowd.py                pretends to be N people asking questions, for testing
```

## How it works

- **Seats.** vLLM runs with `--max-num-seqs=8`, and the gateway never sends a pod more than 8 questions at once. When all seats are taken you wait in the gateway, where the wait can be timed.
- **Pods.** The gateway finds the vLLM pods through the Service's EndpointSlices (that's what the Role is for) and sends each question to the ready pod with the most free seats. A pod that is shutting down gets no new questions.
- **Memory blocks.** Read from vLLM's `/metrics` (`vllm:cache_config_info` gives the block size and number of blocks). Blocks for one question = (question tokens + answer tokens) / block size, rounded up.
- **Energy.** The gateway takes one of the GPU's time-sliced slots so it can read the GPU's own energy counter (NVML). Every 0.2 s it splits the energy used in that slice between the questions being answered, by how many tokens each one handled. Idle power while you are served is included. Energy used before your first token isn't counted yet, so the numbers are a little low.

## Run it

On a server with k3s, the NVIDIA device plugin (time-slicing, at least 3 slots), Docker as the runtime and the Qwen3-0.6B weights in `/var/lib/kk-hf`. The KodeBox "Kubernetes on GPU" template has all of that.

```bash
docker build -t glass-gateway:1 gateway
kubectl create namespace glass
kubectl apply -f k8s/vllm.yaml -f k8s/gateway.yaml
kubectl -n glass rollout status deploy/vllm --timeout=300s
```

Open port 30080 to your own IP only, then go to `http://<server-ip>:30080/`.

From the server itself:

```bash
curl -sN http://127.0.0.1:30080/api/ask -H 'Content-Type: application/json' -d '{"question":"Why is the sky blue?"}'
kubectl -n glass set env deploy/gateway PER_IP_MINUTE=1000   # only for crowd tests
python3 crowd.py 12 60
```

## Swap the model while it's in use

```bash
kubectl -n glass patch deploy vllm --type=json \
  -p='[{"op":"replace","path":"/spec/template/spec/containers/0/args/0","value":"--model=Qwen/Qwen3-1.7B"}]'
```

The rolling update starts the new pod first (`maxSurge: 1`, `maxUnavailable: 0`). The old pod gets 60 seconds (`preStop: sleep 60`) to finish its answers. Both pods need to fit on the GPU at once, which is why `--gpu-memory-utilization` is 0.35.

## One thing that will bite you

A Service named `vllm` makes Kubernetes put `VLLM_PORT=tcp://10.43.x.x:8000` into every pod in the namespace. vLLM reads `VLLM_PORT` and crashes. Both manifests set `enableServiceLinks: false` for that reason.

## Not ready for the public

This was built for a private test. Before letting strangers use it:

- The per-person limit trusts the `X-Forwarded-For` header, which anyone can fake.
- There's no filter on what people can ask.
- A new pod is slow on its first questions. Send it a warm-up question before it's marked ready.

Since the Bench Log #8 run I fixed two display bugs (the "questions ahead of you" count was one too high, and the step text showed a different token count from the receipt) and renamed the gateway's port setting to `GLASS_VLLM_PORT`. These changes have not been run on a GPU yet.
