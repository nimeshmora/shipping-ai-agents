#!/usr/bin/env bash
# Two copies of the same small model sharing one T4, each with 40% of its memory.
# Prefix caching is on (vLLM's default in recent versions; set here to be explicit).
set -e
IMAGE=${IMAGE:-vllm/vllm-openai:latest}
for c in a:8001 b:8002; do
  name=${c%%:*}; port=${c##*:}
  docker run -d --name copy-$name --gpus all -p 127.0.0.1:$port:8000 \
    -e VLLM_SERVER_DEV_MODE=1 \
    -v ~/.cache/huggingface:/root/.cache/huggingface \
    $IMAGE \
    --model Qwen/Qwen2.5-1.5B-Instruct --served-model-name m --dtype half \
    --max-model-len 8192 --gpu-memory-utilization 0.40 --enable-prefix-caching
  until curl -s localhost:$port/v1/models >/dev/null; do
    docker ps -q -f name=copy-$name | grep -q . || { docker logs --tail 40 copy-$name; exit 1; }
    sleep 3
  done
  echo "copy $name ready on port $port"
  docker logs copy-$name 2>&1 | grep -iE "KV cache|GPU blocks|Maximum concurrency" | tail -3
done
