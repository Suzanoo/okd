from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile
from lxml import etree
from openpyxl import Workbook,load_workbook
from openpyxl.chart import LineChart,Reference
from progress_studio.infrastructure.excel.traditional_overlay_workbook import reassert_traditional_overlay_transparency
ns={'c':'http://schemas.openxmlformats.org/drawingml/2006/chart','a':'http://schemas.openxmlformats.org/drawingml/2006/main'}
with TemporaryDirectory() as td:
 p=Path(td)/'proof.xlsx';w=Workbook();w.remove(w.active)
 for name in ['main','Weekly Compact','main_monthly','Dashboard']:
  s=w.create_sheet(name);s.append(['Plan']);s.append([1]);s.append([2]);c=LineChart();c.add_data(Reference(s,min_col=1,min_row=1,max_row=3),titles_from_data=True);s.add_chart(c,'C2')
 w.save(p);w=load_workbook(p)
 with ZipFile(p) as z: before={n:z.read(n) for n in z.namelist() if n.startswith('xl/charts/chart') or n.startswith('xl/drawings/drawing') or n=='xl/workbook.xml'}
 reassert_traditional_overlay_transparency(w);w.save(p)
 with ZipFile(p) as z:
  for i in [1,2,3]:
   name=f'xl/charts/chart{i}.xml';root=etree.fromstring(z.read(name));old=etree.fromstring(before[name])
   assert root.find('c:spPr/a:noFill',ns) is not None
   assert root.find('.//c:plotArea/c:spPr/a:noFill',ns) is not None
   assert root.find('c:spPr/a:ln/a:noFill',ns) is not None
   assert root.find('.//c:plotArea/c:spPr/a:ln/a:noFill',ns) is not None
   assert [etree.tostring(x) for x in old.findall('.//c:ser',ns)]==[etree.tostring(x) for x in root.findall('.//c:ser',ns)]
  for name,data in before.items():
   if name.startswith('xl/drawings/') or name.endswith('chart4.xml') or name=='xl/workbook.xml': assert z.read(name)==data,name
print('PASS all three overlays: chart/plot No Fill + No Line; series, anchors, extents, workbook settings and Dashboard unchanged')
