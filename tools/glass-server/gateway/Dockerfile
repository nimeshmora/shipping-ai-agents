FROM python:3.12-slim
RUN pip install --no-cache-dir fastapi==0.115.6 uvicorn==0.34.0 httpx==0.28.1
WORKDIR /app
COPY app.py .
COPY web ./web
# lets the NVIDIA runtime add the NVML library, so the gateway can read the GPU's energy counter
ENV NVIDIA_DRIVER_CAPABILITIES=utility PYTHONUNBUFFERED=1
EXPOSE 8080
CMD ["uvicorn", "app:app", "--host", "0.0.0.0", "--port", "8080"]
