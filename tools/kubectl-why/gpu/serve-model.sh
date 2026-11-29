#!/bin/bash
# serve-model.sh <hugging face model>
#   ./gpu/serve-model.sh Qwen/Qwen3-1.7B
#
# Runs vLLM on the GPU inside Kubernetes, serving one model, with a Service called why-model in front of it.
# Run it again with another model name to swap models (the old pod is replaced).
# Made for the KodeBox "Kubernetes on GPU" template: k3s, the NVIDIA device plugin, the vLLM image,
# and a model cache folder at /var/lib/kk-hf. The first time you use a model it downloads it from Hugging Face.
set -euo pipefail
MODEL=${1:?give a model name, for example Qwen/Qwen3-1.7B}
kubectl apply -f - <<YAML
apiVersion: apps/v1
kind: Deployment
metadata: {name: why-model}
spec:
  replicas: 1
  strategy: {type: Recreate}          # stop the old model first, so two don't fight over GPU memory
  selector: {matchLabels: {app: why-model}}
  template:
    metadata: {labels: {app: why-model}}
    spec:
      containers:
      - name: vllm
        image: vllm/vllm-openai:v0.31.0
        imagePullPolicy: IfNotPresent
        args:
        - $MODEL
        - --dtype=half                # the T4 has no bfloat16, so use float16
        - --max-model-len=8192        # longest input + answer, in tokens
        - --gpu-memory-utilization=0.85
        resources:
          requests: {cpu: 500m, memory: 4Gi, nvidia.com/gpu: 1}
          limits: {cpu: "3", memory: 10Gi, nvidia.com/gpu: 1}
        readinessProbe: {httpGet: {path: /health, port: 8000}, periodSeconds: 5}
        volumeMounts:
        - {name: hf, mountPath: /root/.cache/huggingface}
        - {name: shm, mountPath: /dev/shm}
      volumes:
      - {name: hf, hostPath: {path: /var/lib/kk-hf, type: Directory}}
      - {name: shm, emptyDir: {medium: Memory, sizeLimit: 2Gi}}
---
apiVersion: v1
kind: Service
metadata: {name: why-model}
spec:
  selector: {app: why-model}
  ports: [{port: 8000, targetPort: 8000}]
YAML
echo "Waiting for $MODEL to load (the first time includes the download)..."
kubectl rollout status deployment/why-model --timeout=20m
