from pathlib import Path
from threading import Thread
import io, json, sys, zipfile
from urllib.request import Request,urlopen
from urllib.error import HTTPError
import pytest
import runtime_probe as rt
from tests.fixtures.amount_xml import amount_xml


def test_http_create_auth_error_and_cleanup(tmp_path):
    raw=amount_xml(tmp_path,'p6').read_bytes()
    srv=rt.server(tmp_path/'requests','synthetic-test-token')
    thread=Thread(target=srv.serve_forever,daemon=True);thread.start()
    url=f'http://127.0.0.1:{srv.server_port}/create'
    try:
        with pytest.raises(HTTPError) as err:urlopen(Request(url,data=raw))
        assert err.value.code==401
        request=Request(url,data=raw,headers={'Authorization':'Bearer synthetic-test-token'})
        with urlopen(request,timeout=130) as response:
            data=response.read()
            assert response.status==200 and response.headers['Cache-Control']=='no-store'
            assert 'attachment' in response.headers['Content-Disposition']
        with zipfile.ZipFile(io.BytesIO(data)) as z:assert 'xl/workbook.xml' in z.namelist()
        assert list((tmp_path/'requests').iterdir())==[]
        for operation in ['snapshot','live']:
            with urlopen(Request(url.replace('/create','/'+operation),data=data,
                headers={'Authorization':'Bearer synthetic-test-token'}),timeout=130) as response:
                assert response.status==200
                assert response.read()[:2]==b'PK'
            assert list((tmp_path/'requests').iterdir())==[]
    finally:srv.shutdown();srv.server_close();thread.join()

@pytest.mark.parametrize('raw,operation,code',[(b'', 'create','empty'),
    (b'x'*(rt.MAX_UPLOAD+1),'create','upload_limit'),(b'<bad','create','invalid_xml'),
    (b'<!DOCTYPE x [<!ENTITY a "expanded">]><x>&a;</x>','create','invalid_xml'),
    (b'not a zip','snapshot','invalid_xlsx')])
def test_rejections(tmp_path,raw,operation,code):
    with pytest.raises(rt.Rejection) as e:rt.convert(raw,operation,{},tmp_path/'requests')
    assert e.value.code==code
    assert not (tmp_path/'requests').exists()

def test_busy_timeout_and_worker_failure_cleanup(tmp_path):
    raw=amount_xml(tmp_path,'p6').read_bytes()
    rt.LOCK.acquire()
    try:
        with pytest.raises(rt.Rejection) as e:rt.convert(raw,'create',{},tmp_path/'requests')
        assert e.value.code=='busy'
    finally:rt.LOCK.release()
    with pytest.raises(rt.Rejection) as e:
        rt.convert(raw,'create',{},tmp_path/'requests',timeout=.1,
                   worker=[sys.executable,'-c','import time;time.sleep(10)'])
    assert e.value.code=='time_limit'
    assert list((tmp_path/'requests').iterdir())==[]
    with pytest.raises(rt.Rejection):
        rt.convert(raw,'create',{'basis':'invalid'},tmp_path/'requests')
    assert list((tmp_path/'requests').iterdir())==[]
    assert not rt.LOCK.locked()

def test_zip_expansion_limit(tmp_path):
    data=io.BytesIO()
    with zipfile.ZipFile(data,'w',zipfile.ZIP_DEFLATED) as z:
        z.writestr('xl/workbook.xml',b'x'*(rt.MAX_EXPANDED+1))
    with pytest.raises(rt.Rejection) as e:rt.preflight(data.getvalue(),'snapshot')
    assert e.value.code=='expanded_limit'

def test_output_cap_and_package_rejections(tmp_path,monkeypatch):
    raw=amount_xml(tmp_path,'p6').read_bytes()
    monkeypatch.setattr(rt,'MAX_OUTPUT',10)
    with pytest.raises(rt.Rejection) as e:rt.convert(raw,'create',{},tmp_path/'requests')
    assert e.value.code=='output_limit'
    assert list((tmp_path/'requests').iterdir())==[]
    for part in ['xl/vbaProject.bin','xl/externalLinks/externalLink1.xml']:
        data=io.BytesIO()
        with zipfile.ZipFile(data,'w') as z:
            z.writestr('xl/workbook.xml','<x/>');z.writestr(part,'x')
        with pytest.raises(rt.Rejection) as e:rt.preflight(data.getvalue(),'snapshot')
        assert e.value.code=='unsupported_package'

def test_activity_limit_has_actionable_error(tmp_path):
    raw=amount_xml(tmp_path,'p6',tuple(['100']*101+['0'])).read_bytes()
    with pytest.raises(rt.Rejection) as e:rt.convert(raw,'create',{},tmp_path/'requests')
    assert e.value.code=='supported_limit' and '100 activities' in e.value.message
    assert list((tmp_path/'requests').iterdir())==[]
