"""Loopback-only HTTP experiment, NOT a production authentication/service stack."""
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Lock
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import hashlib, hmac, json, os, subprocess, sys, zipfile, io

MAX_UPLOAD=4_000_000
MAX_EXPANDED=64*1024**2
MAX_OUTPUT=20*1024**2
LOCK=Lock()

class Rejection(Exception):
    def __init__(self,status,code,message):
        self.status,self.code,self.message=status,code,message


def preflight(raw,operation):
    if not raw: raise Rejection(400,'empty','Choose a non-empty file.')
    if len(raw)>MAX_UPLOAD: raise Rejection(413,'upload_limit','Proof limit: upload must be at most 4,000,000 bytes.')
    if operation=='create':
        # Parse with entity/DTD protections before PS adapters. All supported XML encodings handled by parser.
        from defusedxml.ElementTree import fromstring
        try: fromstring(raw,forbid_dtd=True,forbid_entities=True,forbid_external=True)
        except Exception: raise Rejection(422,'invalid_xml','Invalid or unsafe XML; use a P6/MSP XML export.')
    elif operation in {'snapshot','live'}:
        try:
            with zipfile.ZipFile(io.BytesIO(raw)) as z:
                infos=z.infolist()
                if len(infos)>2000 or sum(i.file_size for i in infos)>MAX_EXPANDED:
                    raise Rejection(413,'expanded_limit','Proof limit: expanded XLSX must be at most 64 MiB and 2,000 parts.')
                if len({i.filename for i in infos})!=len(infos):
                    raise Rejection(422,'duplicate_parts','Duplicate workbook package parts are unsupported.')
                if any('vbaproject' in i.filename.lower() or i.filename.startswith('xl/externalLinks/') for i in infos):
                    raise Rejection(422,'unsupported_package','Macros and external workbook links are outside this proof scope.')
                if 'xl/workbook.xml' not in z.namelist():
                    raise ValueError('not workbook')
        except Rejection: raise
        except Exception: raise Rejection(422,'invalid_xlsx','Choose a valid supported XLSX workbook.')
    else: raise Rejection(422,'operation','Choose Create, Snapshot Progress or Live Progress.')


def convert(raw,operation,options,root,timeout=120,worker=None):
    if not LOCK.acquire(blocking=False):
        raise Rejection(503,'busy','Converter is busy. Please retry shortly.')
    try:
        preflight(raw,operation)
        root=Path(root);root.mkdir(parents=True,exist_ok=True)
        with TemporaryDirectory(dir=root,prefix='request-') as directory:
            d=Path(directory);source=d/('input.xml' if operation=='create' else 'input.xlsx')
            source.write_bytes(raw);digest=hashlib.sha256(raw).hexdigest()
            output=d/'progress.xlsx'
            spec={'source':str(source),'output':str(output),'scratch':str(d/'work'),
                  'operation':operation,'options':options,'enforce_limits':True}
            request=d/'request.json';request.write_text(json.dumps(spec))
            cmd=worker or [sys.executable,str(Path(__file__).with_name('engine_probe.py')),str(request),str(d/'metrics.json')]
            try:
                p=subprocess.run(cmd,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,
                    timeout=timeout,env={**os.environ,'TMPDIR':str(d),'MPLCONFIGDIR':str(d/'mpl'),
                                         'MPLBACKEND':'Agg','DISPLAY':''})
            except subprocess.TimeoutExpired:
                raise Rejection(504,'time_limit','Processing exceeded the proof time limit; no file was published.')
            metrics_path=d/'metrics.json'
            if metrics_path.exists():
                metrics=json.loads(metrics_path.read_text())
                if metrics.get('error')=='supported_limit':
                    raise Rejection(413,'supported_limit',metrics['message'])
            if p.returncode or not output.is_file():
                raise Rejection(422,'engine_rejected','Unsupported or invalid input, or worker resource limit reached; no file was published.')
            if source.read_bytes()!=raw: raise Rejection(500,'source_changed','Source preservation check failed.')
            if output.stat().st_size>MAX_OUTPUT:
                raise Rejection(413,'output_limit','Proof limit: generated XLSX must be at most 20 MiB.')
            data=output.read_bytes()
            with zipfile.ZipFile(io.BytesIO(data)) as z:
                if z.testzip(): raise Rejection(500,'artifact_invalid','Generated workbook validation failed.')
            return data,{'source_sha256':digest}
    finally: LOCK.release()


def server(root,token,port=0):
    if not token: raise ValueError('A non-empty test token is required')
    class Handler(BaseHTTPRequestHandler):
        def log_message(self,*args): pass
        def send_error_json(self,status,code,message):
            data=json.dumps({'error':{'code':code,'message':message}}).encode()
            self.send_response(status);self.send_header('Content-Type','application/json')
            self.send_header('Cache-Control','no-store');self.send_header('Content-Length',str(len(data)))
            self.end_headers();self.wfile.write(data)
        def do_POST(self):
            self.connection.settimeout(10)
            if not hmac.compare_digest(self.headers.get('Authorization',''),'Bearer '+token):
                self.send_error_json(401,'unauthorized','Closed proof endpoint; authorization required.');return
            try:
                if self.path not in {'/create','/snapshot','/live'}:
                    raise Rejection(404,'route','Unknown operation.')
                if self.headers.get('Transfer-Encoding'):
                    raise Rejection(400,'encoding','Chunked transfer is not supported by this local proof.')
                length=int(self.headers.get('Content-Length','-1'))
                if not 0<=length<=MAX_UPLOAD:
                    raise Rejection(413,'upload_limit','Proof limit: upload must be at most 4,000,000 bytes.')
                raw=self.rfile.read(length)
                if len(raw)!=length: raise Rejection(400,'interrupted','Upload was interrupted.')
                options=json.loads(self.headers.get('X-Proof-Options','{}'))
                data,_=convert(raw,self.path[1:],options,root)
                self.send_response(200)
                self.send_header('Content-Type','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
                self.send_header('Content-Disposition','attachment; filename="progress.xlsx"')
                self.send_header('Cache-Control','no-store');self.send_header('Content-Length',str(len(data)))
                self.end_headers();self.wfile.write(data)
            except Rejection as e:self.send_error_json(e.status,e.code,e.message)
            except (ValueError,TypeError):self.send_error_json(400,'request','Invalid request settings.')
            except Exception:self.send_error_json(500,'failed','Request failed; no artifact was published.')
    return ThreadingHTTPServer(('127.0.0.1',port),Handler)
