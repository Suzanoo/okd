"""Private, bounded HTTP transport. One process/replica; no job store or project logs."""
import asyncio, hmac, json, os, sys, tempfile
from pathlib import Path
from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse, Response

app=FastAPI(docs_url=None,redoc_url=None,openapi_url=None)
MAX_UPLOAD=4_000_000
MAX_OUTPUT=4_000_000
TIMEOUT=270
busy=asyncio.Lock()

def error(status, message):
    return JSONResponse({'error':message},status_code=status,headers={'Cache-Control':'no-store'})

@app.post('/{operation}')
async def process(operation: str, request: Request):
    secret=os.environ.get('OKD_ENGINE_SECRET','')
    if len(secret)<32: return error(503,'Studio is not configured.')
    if not hmac.compare_digest(request.headers.get('authorization',''), 'Bearer '+secret):
        return error(401,'Authorization required.')
    if operation not in ('preview','create'): return error(404,'Unknown operation.')
    if busy.locked(): return error(503,'Studio is busy. Please retry shortly.')
    async with busy:
        raw=bytearray()
        try:
            async with asyncio.timeout(20):
                async for part in request.stream():
                    raw.extend(part)
                    if len(raw)>MAX_UPLOAD: return error(413,'XML exceeds the 4 MB Closed Beta upload limit. Use Desktop for larger files.')
            if not raw: return error(400,'Choose a non-empty XML export.')
            try:
                options=json.loads(request.headers.get('x-studio-options','{}'))
                if not isinstance(options,dict) or len(json.dumps(options))>4096: raise ValueError()
            except Exception: return error(400,'Invalid Create options.')
            # /tmp must be ephemeral tmpfs in the supplied container. No retained jobs.
            with tempfile.TemporaryDirectory(prefix='okd-studio-') as folder:
                d=Path(folder); (d/'input.xml').write_bytes(raw); del raw
                spec={'operation':operation,'source':str(d/'input.xml'),'output':str(d/'progress.xlsx'),
                      'scratch':str(d/'work'),'options':options}
                (d/'request.json').write_text(json.dumps(spec))
                proc=await asyncio.create_subprocess_exec(sys.executable,str(Path(__file__).with_name('worker.py')),
                    str(d/'request.json'),str(d/'result.json'),stdout=asyncio.subprocess.DEVNULL,
                    stderr=asyncio.subprocess.DEVNULL,env={**os.environ,'TMPDIR':folder,'MPLCONFIGDIR':str(d/'mpl'),'DISPLAY':'','MPLBACKEND':'Agg'})
                try:
                    await asyncio.wait_for(proc.wait(),TIMEOUT)
                except asyncio.TimeoutError:
                    return error(504,'Creation exceeded the 270-second limit. No workbook was published. Reduce the schedule or use Desktop.')
                finally:
                    if proc.returncode is None: proc.kill()
                    await proc.wait()
                if proc.returncode or not (d/'result.json').exists(): return error(422,'Engine resource limit reached or unsupported XML. No workbook was published.')
                result=json.loads((d/'result.json').read_text())
                if 'error' in result: return error(422,result['error'])
                if operation=='preview': return JSONResponse(result,headers={'Cache-Control':'no-store'})
                output=d/'progress.xlsx'
                if output.stat().st_size>MAX_OUTPUT: return error(413,'Generated workbook exceeds the 4 MB download limit. Use Desktop for this schedule.')
                data=output.read_bytes()
            # TempDirectory has been removed before returning bytes, including on failures.
            return Response(data,media_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',headers={
                'Cache-Control':'no-store','Content-Disposition':'attachment; filename="Progress_Workbook.xlsx"'})
        except TimeoutError: return error(408,'Upload timed out. Please retry.')
