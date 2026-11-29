# kubectl why

I broke 10 Kubernetes pods on purpose. Then I asked a small AI model, running on my own server, to tell me why each one was broken.

`kubectl why` is the small tool I wrote for that. You give it a pod name, it reads what Kubernetes knows about that pod, and it asks a model you run yourself to explain the problem in plain English.

```text
$ kubectl why uploads -n why-demo
Problem: The pod is pending because it cannot bind to a PersistentVolumeClaim.
Why: "storageclass.storage.k8s.io "fast-ssd" not found" shows the StorageClass for the PVC is unavailable.
Fix: kubectl patch pvc uploads-data -n why-demo -p '{"spec":{"storageClass":"standard"}}'

(Qwen/Qwen3-4B, 3.2 s, 76 tokens)
```

That's a real answer from my test. The problem and the reason are right. The fix command is wrong, though: the field is `storageClassName`, and you can't change it on a claim that already exists. More on that below.

This folder has the tool and the 10 broken pods, so you can try the same thing.

## What I found

I ran it on two KodeBox servers on 29 Nov 2026. I work at KodeKloud, the company that makes KodeBox.

| | Where it ran | Model | Right reason | Time for all 10 |
|---|---|---|---|---|
| 1 | Docker server, 2 CPUs, no GPU | Qwen3 1.7B (4-bit, Ollama) | 9, and 1 half right | about 25 minutes |
| 2 | Kubernetes server with an NVIDIA T4 GPU | Qwen3 1.7B (16-bit, vLLM) | 8, 1 half right, 1 missed | 31 seconds |
| 3 | Same GPU server | Qwen3 4B (16-bit, vLLM) | 10 | 53 seconds |

What this told me:

- **The reason was usually right. The fix often wasn't.** Even the 4B model, which got all 10 reasons right, wrote fix commands that don't exist (`kubectl scale nodepool`), used the wrong field name, or said `deployment/...` for a plain pod. On the CPU, the 1.7B model told me to fix "64 CPUs is too many" by asking for 128. So use it to find out *why*, and read the fix before you run it.
- **On 2 CPUs it works, but it's slow.** Between 1 and 6.5 minutes per pod. The slowest pod (inventory) sends the model 8,724 characters because it keeps restarting and has two sets of logs. The quickest one (video-encoder) sends 1,533.
- **On the GPU it's 2 to 15 seconds per pod.** That's fast enough to use while you're fixing things.
- **The bigger model was better at the tricky ones.** Only the 4B model said the inventory pod keeps restarting *because the liveness probe fails*. The 1.7B models only said "a file is missing".

Rows 1 and 2 aren't exactly the same test: Ollama runs a 4-bit copy of the model and vLLM runs the full 16-bit one, and the clusters are different (kind vs k3s). So don't read too much into 9 vs 8.

The full answers and my scoring are in the Bench Log.

## Words you'll see

- **Pod**: the thing Kubernetes runs. One or more containers that start and stop together.
- **kubectl**: the command you use to talk to a Kubernetes cluster.
- **kubectl plugin**: any program called `kubectl-something` on your PATH. kubectl finds it, so `kubectl-why` becomes `kubectl why`.
- **kind**: "Kubernetes in Docker". It makes a small Kubernetes cluster inside Docker containers. Good for testing.
- **Ollama**: an easy way to run AI models on your own machine. It works without a GPU.
- **vLLM**: a faster way to run models on a GPU. It's what people use when many users share one model.
- **Token**: a piece of a word. Models read and write tokens. "kubectl" might be 2 or 3 tokens.
- **Qwen3**: a family of open models from Alibaba. 1.7B and 4B are how many billion numbers ("parameters") the model has. More means smarter, but bigger and slower.

## What it sends to the model

For the pod you name, it runs:

1. `kubectl describe pod <pod>`. The **Events** at the bottom are usually where the answer is.
2. `kubectl logs <pod> --tail=40` for each container, and `--previous` too if the container restarted, so you see the logs from the crash.
3. `kubectl describe pvc <claim>` for any storage claim the pod uses.

It cuts the text to 12,000 characters, so small models don't choke on it. Then it asks the model for three lines: **Problem**, **Why** (quoting the line that shows it) and **Fix**.

To see exactly what it would send, without calling the model:

```bash
kubectl why <pod> --show-input
```

**Logs can have passwords and tokens in them.** That's why this tool talks to a model you run yourself. If you point it at someone else's service, that service will see your logs.

## Try it, part 1: no GPU

You need a Linux machine with Docker. I used the KodeBox **Docker** template (Power size: 2 CPUs, 8 GB RAM). A laptop with Docker works too.

**1. Install kind and kubectl.**

```bash
curl -sLo kind https://kind.sigs.k8s.io/dl/v0.33.0/kind-linux-amd64 && sudo install kind /usr/local/bin/
curl -sLO https://dl.k8s.io/release/v1.37.0/bin/linux/amd64/kubectl && sudo install kubectl /usr/local/bin/
kind version
kubectl version --client
```

On a Mac, use `brew install kind kubectl` instead.

**2. Make a cluster.** It took 35 seconds for me.

```bash
kind create cluster --name why
```

**3. Get this code and make the 10 broken pods.**

```bash
git clone https://github.com/nimeshmora/shipping-ai-agents.git
cd shipping-ai-agents/tools/kubectl-why
kubectl apply -f broken-pods/
```

If you see `serviceaccount "default" not found`, the namespace was only just made and Kubernetes isn't ready for it yet. Run the same `kubectl apply` again.

Wait a minute, then look at them:

```bash
kubectl get pods -n why-demo
```

```text
NAME             READY   STATUS                       RESTARTS      AGE
checkout         0/1     CreateContainerConfigError   0             64s
inventory        0/1     CrashLoopBackOff             3 (22s ago)   64s
orders-api       0/1     RunContainerError            3 (20s ago)   64s
payments         0/1     ContainerCreating            0             64s
report-builder   0/1     OOMKilled                    3 (42s ago)   64s
search           0/1     Running                      0             64s
shop-frontend    0/1     ErrImagePull                 0             64s
uploads          0/1     Pending                      0             64s
users-api        0/1     Error                        3 (38s ago)   64s
video-encoder    0/1     Pending                      0             64s
```

Try to work out a few yourself first. `kubectl describe pod video-encoder -n why-demo` and read the Events at the bottom. The answers are in [`broken-pods/answers.md`](broken-pods/answers.md), and each YAML file says what's wrong in its first comment.

**4. Run a model with Ollama.** I ran Ollama in Docker, because Docker was already there:

```bash
docker run -d --name ollama -p 11434:11434 -v ollama:/root/.ollama ollama/ollama:0.40.19
sleep 10
docker exec ollama ollama pull qwen3:1.7b
```

The model is 1.4 GB. If the pull says `could not connect to ollama server`, Ollama is still starting. Wait a few seconds and run the pull again. That happened to me.

**5. Install the plugin.** It's one Python file, and there's nothing to `pip install`.

```bash
sudo install kubectl-why /usr/local/bin/
kubectl plugin list
```

**6. Ask it.**

```bash
export KUBECTL_WHY_MODEL=qwen3:1.7b
kubectl why video-encoder -n why-demo
```

On 2 CPUs each answer took me between 1 and 6.5 minutes, so be patient. To do all 10 and save the answers:

```bash
for p in shop-frontend orders-api report-builder video-encoder checkout payments search inventory uploads users-api; do
  echo "=== $p"; kubectl why $p -n why-demo; echo
done 2>&1 | tee answers.txt
```

If the terminal reconnects, your `export` is gone. When I ran it again without it, the tool asked for `qwen3:4b`, which I hadn't downloaded, and got an HTTP 404. Run the `export` again.

## Try it, part 2: on a GPU with Kubernetes

I used the KodeBox **Kubernetes on GPU** template. It's a one-node k3s cluster with an NVIDIA T4 (16 GB), the NVIDIA device plugin, and the vLLM image already pulled.

**1. Get the code, install the plugin, make the broken pods.** These are the same commands as before:

```bash
git clone https://github.com/nimeshmora/shipping-ai-agents.git
cd shipping-ai-agents/tools/kubectl-why
sudo install kubectl-why /usr/local/bin/
kubectl apply -f broken-pods/
```

**2. Run a model on the GPU, inside Kubernetes.**

```bash
./gpu/serve-model.sh Qwen/Qwen3-1.7B
```

[`gpu/serve-model.sh`](gpu/serve-model.sh) makes a Deployment called `why-model` that runs vLLM and asks Kubernetes for one GPU (`nvidia.com/gpu: 1`), plus a Service in front of it. The first time, it downloads the model from Hugging Face. It took about 6 minutes for 1.7B and 3.5 minutes for 4B. Most of that is vLLM getting ready, not the download.

You'll see `Cannot use FA version 2 ... compute capability >= 8` in the logs. That's normal on a T4: vLLM uses a different attention method instead.

**3. Point the plugin at it and ask.**

```bash
export KUBECTL_WHY_URL=http://$(kubectl get svc why-model -o jsonpath='{.spec.clusterIP}'):8000
export KUBECTL_WHY_MODEL=Qwen/Qwen3-1.7B
kubectl why video-encoder -n why-demo
```

The first line looks up the Service's address inside the cluster. On a one-node cluster like this one, the server itself can reach that address. I tried `kubectl port-forward ... &` first, but in the background it stopped straight away, so I used the address.

**4. Try the bigger model.** Run it again with another name, and the old pod is replaced:

```bash
./gpu/serve-model.sh Qwen/Qwen3-4B
export KUBECTL_WHY_MODEL=Qwen/Qwen3-4B
kubectl why inventory -n why-demo
```

**5. Clean up, then stop your server** so it stops using credits:

```bash
kubectl delete deploy/why-model svc/why-model
kubectl delete namespace why-demo
```

## Settings

| Setting | What it is | Default |
|---|---|---|
| `KUBECTL_WHY_URL` | Where the model server is. Ollama is `http://localhost:11434`, vLLM is port 8000 | `http://localhost:11434` |
| `KUBECTL_WHY_MODEL` | The model name, exactly as your server knows it | `qwen3:4b` |
| `KUBECTL_WHY_KEY` | An API key, only if your server asks for one | none |
| `KUBECTL_WHY_TIMEOUT` | Seconds to wait for an answer | `300` |

It works with any server that has an OpenAI-style `/v1/chat/completions` endpoint, like Ollama, vLLM, llama.cpp or LM Studio.

Qwen3 models "think out loud" before they answer, which made them very slow on the CPU. When the model name has `qwen3` in it, the tool adds `/no_think`, which turns that off.

## Files

| File | What it is |
|---|---|
| [`kubectl-why`](kubectl-why) | The plugin. One Python file, Python 3.9 or newer |
| [`broken-pods/`](broken-pods/) | The 10 broken pods, one file each, in the `why-demo` namespace |
| [`broken-pods/answers.md`](broken-pods/answers.md) | What's wrong with each one. I wrote it before I asked any model |
| [`gpu/serve-model.sh`](gpu/serve-model.sh) | Runs a model with vLLM on the GPU, inside Kubernetes |
| [`test.sh`](test.sh) | Checks that the 10 pods still break the way `answers.md` says, and that the plugin sends the right things |
| [`fake-model.py`](fake-model.py) | A pretend model server, only for `test.sh` |
| [`versions.env`](versions.env) | The versions I tested with |

## The test

```bash
./test.sh          # makes a kind cluster called why-test, checks everything, deletes it. About 3 minutes.
./test.sh --keep   # the same, but leaves the cluster running
```

It doesn't call a real model, because GitHub's machines have no GPU and the CPU is too slow. It uses `fake-model.py` instead. It checks two things:

- each pod still breaks the way `answers.md` says, so we find out if a new Kubernetes version changes that;
- the plugin sends the model the lines that hold the answer.

GitHub runs it on every pull request that changes this folder, and once a month.

The code is under the [MIT License](../../LICENSE).
