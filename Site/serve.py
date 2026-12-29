"""Local-only EnderStyle preview with deterministic asset MIME types."""
from pathlib import Path
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import argparse
class PreviewHandler(SimpleHTTPRequestHandler):
    extensions_map={**SimpleHTTPRequestHandler.extensions_map,'.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.woff2':'font/woff2'}
    def end_headers(self):
        self.send_header('Cache-Control','no-store');super().end_headers()
if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('port',type=int,nargs='?',default=8000);args=parser.parse_args()
    root=Path(__file__).resolve().parent/'Public'
    with ThreadingHTTPServer(('127.0.0.1',args.port),partial(PreviewHandler,directory=str(root))) as server:server.serve_forever()
