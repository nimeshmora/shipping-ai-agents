# Chapter 7. One image for the whole crew. The API and the worker both run from it,
# with a different command (see compose.yaml).
FROM python:3.14-slim

ENV PYTHONUNBUFFERED=1 PYTHONDONTWRITEBYTECODE=1
WORKDIR /app

# Install the libraries first. Docker reuses this layer until requirements.txt changes,
# so changing your own code doesn't mean downloading everything again.
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY crew/ crew/
COPY app.py worker.py run.py ./

# Don't run as root inside the container.
RUN useradd --create-home crew
USER crew

EXPOSE 8000
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s \
  CMD python -c "import urllib.request; urllib.request.urlopen('http://localhost:8000/health')"
CMD ["uvicorn", "app:app", "--host", "0.0.0.0", "--port", "8000"]
