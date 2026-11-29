# Prints how many seconds after the start each streamed event arrived.
#   python3 stream_times.py http://localhost:8080/chat/stream
# Works on Mac, Windows and Linux, with no libraries to install.
import json
import sys
import time
import urllib.request

url = sys.argv[1]
key = sys.argv[2] if len(sys.argv) > 2 else "pretend-key-maya"
body = json.dumps({"message": "Plan 2 days in Rome"}).encode()
req = urllib.request.Request(url, data=body, method="POST",
                             headers={"X-API-Key": key, "Content-Type": "application/json"})
start = time.monotonic()
with urllib.request.urlopen(req) as resp:
    for line in resp:
        line = line.decode().strip()
        if line.startswith("event:"):
            print(f"{time.monotonic() - start:5.2f}s  {line}", flush=True)
