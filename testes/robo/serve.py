import http.server,ssl,sys,os
AQUI=os.path.dirname(os.path.abspath(__file__))
from http.server import ThreadingHTTPServer
from urllib.parse import unquote
RAIZ,PORTA,BASE=sys.argv[1],int(sys.argv[2]),sys.argv[3]
class H(http.server.SimpleHTTPRequestHandler):
    def translate_path(s,p):
        p=unquote(p.split("?")[0].split("#")[0]); return RAIZ+"/"+p[len(BASE):] if p.startswith(BASE) else "/nada"
    def do_GET(s):
        if "/__cob?" in s.path: open(AQUI+"/saida/usados-"+os.environ.get("TAREFA","x")+".txt","a").write(unquote(s.path.split("?",1)[1])+"\n"); s.send_response(204); s.end_headers(); return
        super().do_GET()
    def log_message(s,*a):pass
v=ThreadingHTTPServer(("127.0.0.1",PORTA),H);c=ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER);c.load_cert_chain(AQUI+"/c.pem",AQUI+"/k.pem");v.socket=c.wrap_socket(v.socket,server_side=True);v.serve_forever()
