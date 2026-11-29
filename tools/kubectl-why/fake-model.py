#!/usr/bin/env python3
"""A pretend model server, only for test.sh. It answers every chat request the same way,
and saves what it was sent to the file named in its first argument, so test.sh can check it.

    python3 fake-model.py /tmp/sent.json 18080
"""
import json
import sys
from http.server import BaseHTTPRequestHandler, HTTPServer

OUT, PORT = sys.argv[1], int(sys.argv[2])


class Handler(BaseHTTPRequestHandler):
    def do_POST(self):
        body = self.rfile.read(int(self.headers["Content-Length"]))
        with open(OUT, "wb") as f:
            f.write(body)
        reply = {"choices": [{"message": {"content": "<think>hmm</think>Problem: pretend answer\nWhy: test\nFix: none"}}],
                 "usage": {"completion_tokens": 9}}
        data = json.dumps(reply).encode()
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def log_message(self, *args):
        pass


HTTPServer(("127.0.0.1", PORT), Handler).serve_forever()
