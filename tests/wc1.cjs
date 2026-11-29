const fs=require('fs'),path=require('path'),assert=require('node:assert/strict'),ts=require('typescript'),X=require('xlsx');
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText,f);
const {parseReportWorkbook:parse}=require('../lib/report/parseReportWorkbook.ts');
const {calculateKpi}=require('../lib/report/calculateKpi.ts');
const {applyCreateSnapshot}=require('../lib/report/createSnapshot.ts');
const write=w=>X.write(w,{type:'buffer',bookType:'xlsx'}),read=p=>X.read(fs.readFileSync(p),{sheetStubs:true});
const dates=['2026-01-01','2026-01-08','2026-01-15'];
function fixture(live=true){
 const w=X.utils.book_new();
 X.utils.book_append_sheet(w,X.utils.aoa_to_sheet(live?[['Date','Plan','Actual'],...dates.map((d,i)=>[d,[0,.5,1][i],[0,null,null][i]])]:[['project_start','project_finish','week_start','plan','actual'],...dates.map((d,i)=>[dates[0],dates[2],d,[0,50,100][i],[0,null,null][i]])]),'progress');
 X.utils.book_append_sheet(w,X.utils.aoa_to_sheet([[],[],[null,null,null,null,null,null,null,null,null,'W1','W2','W3'],['Row Type','WBS','Description','P/A','Activity ID','Outline Level','Amount','Plan Start','Plan Finish',...dates],['Project Summary','','Project','P','',0,10,dates[0],dates[2]],['Project Summary','','Project','A','',0],['Activity','1','Activity','P','A1',1,10,dates[0],dates[2],0,.5,.5],['Activity','1','Activity','A','A1',1,10,null,null,0,null,null]]),'main');return w;
}
const standard=parse(write(fixture(false))),live=parse(write(fixture()));
assert.deepEqual(live,standard);assert.equal(live.entities.length,2);
assert.equal(live.progressRows[0].actual,0);assert.equal(live.progressRows[1].actual,null);
const k=calculateKpi(live.progressRows[2],live.progressRows);assert.equal(k.actual,0);assert.equal(k.actualDate,dates[0]);assert.equal(k.days,-14);
for(const [label,mutate,pattern] of [
 ['ambiguous',w=>w.Sheets.progress.D1={t:'s',v:'Actual'},/exactly/],
 ['missing Main',w=>delete w.Sheets.main,/Main project metadata/],
 ['missing project date',w=>delete w.Sheets.main.H5,/valid Main project/],
 ['date cache',w=>w.Sheets.main.H5={t:'n',f:'TODAY()'},/unavailable saved date/],
 ['duplicate project',w=>{w.Sheets.main.A7.v='Project Summary'},/one leading/],
 ['duplicate week',w=>w.Sheets.progress.A3.v=dates[0],/duplicate week/],
 ['missing week cache',w=>w.Sheets.progress.A2={t:'n',f:'main!J4'},/no saved result/],
]) {const w=fixture();mutate(w);if(label==='ambiguous')w.Sheets.progress['!ref']='A1:D4';assert.throws(()=>parse(write(w)),pattern,label)}
for(const [label,cell] of [['missing cache',{t:'n',f:'1'}],['error',{t:'e',v:7}],['wrong scale',{t:'n',v:50}],['text fraction',{t:'s',v:'0.5'}]]){
 const w=fixture();w.Sheets.progress.B3=cell;const r=parse(write(w));assert.equal(r.progressRows[1].plan,null,label);assert.equal(r.progressRows[0].actual,0);assert(r.warnings.some(v=>/progress row/.test(v)),label);
}
const blank=fixture();blank.Sheets.progress.C2={t:'str',f:'IF(1,"",0)',v:''};delete blank.Sheets.main.J8;
assert(parse(write(blank)).progressRows.every(r=>r.actual===null));
const mismatch=fixture();mismatch.Sheets.main.K7.v=.4;assert.equal(parse(write(mismatch)).entities.length,0);
const reordered=fixture();reordered.Sheets.progress=X.utils.aoa_to_sheet([['Actual','Date','Plan'],[0,dates[0],0],[null,dates[1],.5],[null,dates[2],1]]);assert.deepEqual(parse(write(reordered)),live);
const epoch=fixture();epoch.Workbook={WBProps:{date1904:true}};
const serial=d=>(Date.parse(d)-Date.UTC(1904,0,1))/86400000;
for(const s of Object.values(epoch.Sheets))for(const c of Object.values(s))if(c&&typeof c==='object'&&dates.includes(c.v)){c.v=serial(c.v);c.t='n'}
assert.deepEqual(parse(write(epoch)),live);
// A blank row must not shift the cache/error cell associated with a later record.
const gap=fixture();gap.Sheets.progress=X.utils.aoa_to_sheet([['Date','Plan','Actual'],[dates[0],0,0],[],[dates[1],.5,null],[dates[2],1,null]]);gap.Sheets.progress.B4={t:'n',f:'1'};
assert.equal(parse(write(gap)).progressRows[1].plan,null);
console.log('PASS WC1 dual-contract parity, zero/null, cutoff/SV(t), strict metadata/schema, scale, caches/errors, reconciliation, reordered columns, 1904 epoch, blank-row addressing');
// Optional immutable WC-0 evidence directory; never bundled private workbooks.
const root=process.argv[2];
if(root){
 const e=n=>path.join(root,'evidence',n),p=n=>path.join(root,'proofs',n);
 const original=parse(fs.readFileSync(e('NKC2-R3.1(2).xlsx'))),real=parse(fs.readFileSync(e('NKC2-R3.1_progress_live.xlsx')));
 assert.equal(original.entities.length,282);assert.equal(real.entities.length,282);assert.equal(real.progressRows.length,65);
 for(let i=0;i<65;i++){const a=original.progressRows[i],b=real.progressRows[i];assert.equal(a.week_start,b.week_start);assert(Math.abs(a.plan-b.plan)<.000001);if(a.actual!==null&&b.actual!==null)assert(Math.abs(a.actual-b.actual)<.000001)}
 assert.equal(calculateKpi(original.progressRows.at(-1),original.progressRows).actualDate,'2026-11-13');
 assert.equal(calculateKpi(real.progressRows.at(-1),real.progressRows).actualDate,'2026-11-27');
 console.log('PASS C1/C3 supplied saved workbooks: 65 periods / 282 entities, scale parity, distinct Actual dates preserved');
 const snapshot=read(p('desktop-snapshot.xlsx'));const unready=parse(write(snapshot));assert(unready.warnings.some(s=>s.includes('no saved result')));
 // Deliberately injected saved results, NOT an Excel recalculation claim.
 for(let i=0;i<65;i++)snapshot.Sheets.progress['E'+(i+2)]={t:original.progressRows[i].actual===null?'str':'n',v:original.progressRows[i].actual??''};
 assert.deepEqual(parse(write(snapshot)).progressRows,original.progressRows);
 console.log('PASS C2 readiness warnings and simulated saved-result parity (not Native Excel)');
 const created=parse(fs.readFileSync(p('okd-create.xlsx'))),rebuilt=parse(fs.readFileSync(p('okd-snapshot.xlsx')));
 assert.deepEqual(created.progressRows,rebuilt.progressRows);assert.equal(created.entities.length,6);
 const stale=read(p('okd-snapshot.xlsx'));stale.Sheets.main.A1={t:'s',v:'edited'};assert.equal(applyCreateSnapshot(stale),false);
 const rebuiltLive=read(p('okd-live.xlsx'));assert.equal(applyCreateSnapshot(rebuiltLive),false);
 const before=parse(write(rebuiltLive));assert(before.warnings.some(s=>s.includes('no saved result')));
 // Existing real Desktop Live structure with synthetic caches from known Create history.
 created.progressRows.forEach((r,i)=>{rebuiltLive.Sheets.progress['A'+(i+2)]={t:'s',v:r.week_start};rebuiltLive.Sheets.progress['B'+(i+2)]={t:'n',v:r.plan/100};rebuiltLive.Sheets.progress['C'+(i+2)]={t:'str',v:''}});
 const ready=parse(write(rebuiltLive));assert.deepEqual(ready.progressRows,created.progressRows);assert.equal(ready.entities.length,6);
 console.log('PASS C4/C5 existing local engine fixtures; changed source rejects hidden snapshot; C6 Live ignores hidden snapshots, readiness and simulated saved-result parity');
}else console.log('SKIP optional WC-0 private/local evidence: pass its root directory');
