#!/usr/bin/env python3
"""Static dev server for Fishy Lagoon.

Same as `python3 -m http.server`, plus /__delay?ms=N, which answers after N ms.
The game's `?hold=N` URL option loads it as an image, which delays the page's
load event so headless screenshots capture the game after it has booted.
"""
import sys, time
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from urllib.parse import urlparse, parse_qs

GIF = bytes.fromhex('47494638396101000100800000000000ffffff21f90401000000002c00000000010001000002024401003b')

class Handler(SimpleHTTPRequestHandler):
    def do_GET(self):
        url = urlparse(self.path)
        if url.path == '/__delay':
            ms = min(20000, int(parse_qs(url.query).get('ms', ['1000'])[0]))
            time.sleep(ms / 1000)
            self.send_response(200)
            self.send_header('Content-Type', 'image/gif')
            self.send_header('Cache-Control', 'no-store')
            self.end_headers()
            self.wfile.write(GIF)
            return
        super().do_GET()

    def end_headers(self):
        self.send_header('Cache-Control', 'no-cache')
        super().end_headers()

    def log_message(self, *args):
        pass

if __name__ == '__main__':
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
    host = sys.argv[2] if len(sys.argv) > 2 else '0.0.0.0'
    print(f'Serving on http://{host}:{port}')
    ThreadingHTTPServer((host, port), Handler).serve_forever()
