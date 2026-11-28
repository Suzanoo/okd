const fs=require('fs'),assert=require('assert/strict'),ts=require('typescript'),React=require('react'),{renderToStaticMarkup}=require('react-dom/server');
const load=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true,jsx:ts.JsxEmit.ReactJSX}}).outputText,f);
require.extensions['.ts']=load;require.extensions['.tsx']=load;
const {calculateKpi}=require('../lib/report/calculateKpi.ts'),{KPICards}=require('../app/(workspace)/report/_components/KPICards.tsx'),{parseReportWorkbook}=require('../lib/report/parseReportWorkbook.ts');
for(const [days,display] of [[-93.2,'-94 days'],[5.2,'+6 days'],[0,'0 days'],[-94,'-94 days'],[6,'+6 days'],[-0.01,'-1 days'],[0.01,'+1 days']]){
 const k={plan:1,actual:1,variance:0,days,status:'Ahead'};const html=renderToStaticMarkup(React.createElement(KPICards,{kpi:k}));assert(html.includes(display));assert.equal(k.days,days);
}
console.log('PASS rendered whole-day presentation: negative/positive/zero/integer/fraction; full precision unmodified');
const fixture=process.argv[2];
if(fixture){const r=parseReportWorkbook(fs.readFileSync(fixture));let prev;
 for(const [date,expected] of [['2026-11-13',-94],['2026-11-20',-101],['2026-11-27',-108]]){
  const row=r.progressRows.find(r=>r.week_start===date),k=calculateKpi(row,r.progressRows);
  assert.equal(k.actualDate,'2026-11-13');assert.equal(k.actual,0.789186);assert.equal(k.plan,row.plan);assert.equal(k.variance,k.actual-k.plan);assert.equal(Math.sign(k.days)*Math.ceil(Math.abs(k.days)),expected);
  if(prev)assert(Math.abs(k.days-prev.days+7)<1e-9);prev=k;console.log(date,JSON.stringify(k),'display',expected);
 }
 const historical=calculateKpi(r.progressRows.find(r=>r.week_start==='2026-10-30'),r.progressRows);assert.equal(historical.actualDate,'2026-10-30');assert.equal(historical.actual,0.660517);
 console.log('PASS exact workbook three cutoffs; seven-day decay; historical no-future; other KPI values preserved');
}else console.log('SKIP private fixture: provide absolute XLSX path');
