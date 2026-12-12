from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import os

os.chdir(Path(__file__).parent)
if __name__ == "__main__":
    print("http://127.0.0.1:8137", flush=True)
    ThreadingHTTPServer(("127.0.0.1", 8137), SimpleHTTPRequestHandler).serve_forever()
