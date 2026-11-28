const fs=require('fs'),assert=require('assert/strict'),ts=require('typescript');
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText,f);
const {parseReportWorkbook}=require('../lib/report/parseReportWorkbook.ts'),{classify,cumulative,monitor}=require('../lib/report/progressModel.ts'),{calculateKpi}=require('../lib/report/calculateKpi.ts'),{defaultCutoff,transitionCutoff,getCutoffOptions}=require('../lib/report/aggregateProgress.ts');
let n=0;function test(name,fn){fn();console.log('PASS',name);n++}
test('independent KPI',()=>{const r=calculateKpi({plan:20,actual:null,project_start:'2026-01-01',project_finish:'2026-02-01'});assert.equal(r.plan,20);assert.equal(r.variance,null)});
test('missing Plan with valid Actual',()=>assert.equal(calculateKpi({week_start:'2026-01-01',plan:null,actual:0,project_start:'invalid',project_finish:'invalid'}).actual,0));
test('status precedence and finish boundary',()=>{assert.equal(classify(null,100,'2026-01-01',null,'2026-02-01'),'Completed');assert.equal(classify(50,null,'2026-01-01',null,'2026-02-01'),'No data');assert.equal(classify(50,0,'2026-02-01',null,'2026-02-01'),'Not started');assert.equal(classify(50,0,'2026-01-31',null,'2026-02-01'),'Overdue against planned finish')});
test('sparse actual bounded interval',()=>assert.deepEqual(cumulative([null,0,null,20,null],false),[null,0,0,20,null]));
const rows=[{week_start:'2026-10-23',plan:10,actual:0},{week_start:'2026-10-30',plan:20,actual:null},{week_start:'2026-11-06',plan:30,actual:null}];
test('zero Actual cutoff',()=>assert.equal(defaultCutoff(rows),'2026-10-23'));
test('Plan-only cutoff',()=>assert.equal(defaultCutoff(rows.map(r=>({...r,actual:null})),'2026-10-29'),'2026-10-23'));
test('mode context',()=>assert.equal(transitionCutoff(rows,'monthly','2026-10-23'),'2026-10-30'));
test('date label',()=>assert.equal(getCutoffOptions(rows,'weekly')[1].label,'30 Oct 2026'));
if(process.argv[2])test('screenshot regression and stale snapshot isolation',()=>{const r=parseReportWorkbook(fs.readFileSync(process.argv[2]));assert.equal(r.entities.filter(e=>e.kind==='activity').length,209);assert.equal(r.entities.filter(e=>e.kind==='wbs').length,72);assert.equal(r.progressRows.find(r=>r.week_start==='2026-10-30').actual,0.660517);assert(!r.warnings.some(w=>w.includes('withheld')));assert.equal(monitor(r.entities,'2026-10-30').length,282)});
console.log(`${n} PV-1 checks passed`);
if(process.argv[2]) {
 const X=require('xlsx'), original=fs.readFileSync(process.argv[2]);
 const mutate=fn=>{const w=X.read(original,{type:'buffer',sheetStubs:true});fn(w);return parseReportWorkbook(X.write(w,{type:'buffer',bookType:'xlsx'}))};
 test('duplicate identity fails activity only',()=>{const r=mutate(w=>{const s=w.Sheets.main;const rows=[];for(let i=5;i<574;i++)if(s['A'+i]?.v==='Activity')rows.push(i);s['E'+rows[1]].v=s['E'+rows[0]].v;s['E'+(rows[1]+1)].v=s['E'+rows[0]].v});assert.equal(r.entities.length,0);assert.equal(r.progressRows.length,65)});
 test('invalid denominator fails activity only',()=>{const r=mutate(w=>{for(let i=5;i<574;i++)if(w.Sheets.main['A'+i]?.v==='Activity')w.Sheets.main['Q'+i]={t:'n',v:0}});assert.equal(r.entities.length,0);assert.equal(r.progressRows.length,65)});
 test('invalid activity formula cache isolates curve',()=>{const r=mutate(w=>{w.Sheets.main.Z11={t:'n',f:'1/2'}});assert.equal(r.entities.length,0);assert.equal(r.progressRows.length,65)});
 test('invalid project Plan retains Actual',()=>{const r=mutate(w=>{w.Sheets.progress.D2={t:'s',v:'invalid'}});assert.equal(r.progressRows[0].plan,null);assert.equal(r.progressRows[0].actual,0)});
 test('malformed snapshot cannot override valid Main',()=>{const r=mutate(w=>{w.Sheets.progress_table.A1.v='invalid'});assert.equal(r.entities.length,282)});
}
