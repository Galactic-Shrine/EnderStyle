"""Local preview serves media byte ranges without changing ordinary files."""
import sys,threading,unittest,urllib.request,urllib.error
from pathlib import Path
from functools import partial
from http.server import ThreadingHTTPServer
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'Site'))
from serve import PreviewHandler
class MediaRanges(unittest.TestCase):
 def test_native_media_ranges(self):
  class QuietHandler(PreviewHandler):
   def log_message(self,*args):pass
  with ThreadingHTTPServer(('127.0.0.1',0),partial(QuietHandler,directory=str(ROOT/'Demo'))) as server:
   worker=threading.Thread(target=server.serve_forever,daemon=True);worker.start()
   try:
    base=f'http://127.0.0.1:{server.server_port}/Assets/Media/'
    for filename,mime in [('orbit.webm','video/webm'),('taps.wav','audio/wav')]:
     original=(ROOT/'Demo/Assets/Media'/filename).read_bytes();url=base+filename
     with urllib.request.urlopen(url) as r:self.assertEqual((r.status,r.headers['Content-Type'],r.read()),(200,mime,original))
     for header,start,end in [('bytes=0-63',0,63),('bytes=64-',64,len(original)-1),('bytes=-32',len(original)-32,len(original)-1)]:
      with urllib.request.urlopen(urllib.request.Request(url,headers={'Range':header})) as r:
       self.assertEqual(r.status,206);self.assertEqual(r.headers['Content-Range'],f'bytes {start}-{end}/{len(original)}');self.assertEqual(r.read(),original[start:end+1])
     with urllib.request.urlopen(urllib.request.Request(url,method='HEAD',headers={'Range':'bytes=0-7'})) as r:self.assertEqual((r.status,r.headers['Content-Length'],r.read()),(206,'8',b''))
     with self.assertRaises(urllib.error.HTTPError) as err:urllib.request.urlopen(urllib.request.Request(url,headers={'Range':f'bytes={len(original)}-'}))
     self.assertEqual(err.exception.code,416)
    with urllib.request.urlopen(base+'orbit.png') as r:self.assertEqual((r.status,r.headers['Content-Type']),(200,'image/png'))
   finally:server.shutdown();worker.join()
if __name__=='__main__':unittest.main()
