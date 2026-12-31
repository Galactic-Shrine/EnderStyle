"""Local-only EnderStyle preview with deterministic asset MIME types."""
from pathlib import Path
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import argparse, re
class PreviewHandler(SimpleHTTPRequestHandler):
    extensions_map={**SimpleHTTPRequestHandler.extensions_map,'.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.woff2':'font/woff2','.webm':'video/webm','.wav':'audio/wav'}
    def serve_media(self, head=False):
        path=Path(self.translate_path(self.path)).resolve()
        if path.suffix.lower() not in ('.webm','.wav') or not path.is_relative_to(Path(self.directory).resolve()) or not path.is_file():
            return False
        size=path.stat().st_size
        start,end=0,size-1
        value=self.headers.get('Range')
        if value:
            match=re.fullmatch(r'bytes=(\d*)-(\d*)',value)
            if match and (match[1] or match[2]):
                if match[1]:
                    start=int(match[1]);end=min(end,int(match[2])) if match[2] else end
                else:
                    start=max(0,size-int(match[2]))
            else:
                start=size
            if start>=size or start>end:
                self.send_response(416);self.send_header('Content-Range',f'bytes */{size}');self.send_header('Content-Length','0');self.end_headers();return True
        self.send_response(206 if value else 200)
        self.send_header('Content-Type',self.guess_type(str(path)))
        self.send_header('Accept-Ranges','bytes')
        self.send_header('Content-Length',str(end-start+1))
        if value:self.send_header('Content-Range',f'bytes {start}-{end}/{size}')
        self.end_headers()
        if not head:
            with path.open('rb') as stream:
                stream.seek(start);remaining=end-start+1
                try:
                    while remaining:
                        chunk=stream.read(min(65536,remaining))
                        if not chunk:break
                        self.wfile.write(chunk);remaining-=len(chunk)
                except (BrokenPipeError,ConnectionResetError):pass
        return True
    def do_GET(self):
        if not self.serve_media():super().do_GET()
    def do_HEAD(self):
        if not self.serve_media(head=True):super().do_HEAD()
    def end_headers(self):
        self.send_header('Cache-Control','no-store');super().end_headers()
if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('port',type=int,nargs='?',default=8000);args=parser.parse_args()
    root=Path(__file__).resolve().parent/'Public'
    with ThreadingHTTPServer(('127.0.0.1',args.port),partial(PreviewHandler,directory=str(root))) as server:server.serve_forever()
