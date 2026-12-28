# Dev server without caching:  python tests/serve.py
import http.server,functools,os
class H(http.server.SimpleHTTPRequestHandler):
    extensions_map={**http.server.SimpleHTTPRequestHandler.extensions_map,'.js':'text/javascript','.mjs':'text/javascript','.webmanifest':'application/manifest+json'}
    def end_headers(self): self.send_header('Cache-Control','no-store'); super().end_headers()
    def log_message(self,*a): pass
http.server.ThreadingHTTPServer.request_queue_size=128
http.server.ThreadingHTTPServer(('127.0.0.1',5188),functools.partial(H,directory=os.path.join(os.path.dirname(__file__),'..'))).serve_forever()
