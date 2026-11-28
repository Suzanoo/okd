const fs=require('fs'),assert=require('assert/strict'),ts=require('typescript');
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText,f);
const {earnedSchedule,actualObservation}=require('../lib/report/earnedSchedule.ts'),{calculateKpi}=require('../lib/report/calculateKpi.ts'),{parseReportWorkbook}=require('../lib/report/parseReportWorkbook.ts'),{monitor}=require('../lib/report/progressModel.ts');
const rows=[['2026-01-01',0,null],['2026-01-11',20,10],['2026-01-21',80,null],['2026-01-31',100,null]].map(([week_start,plan,actual])=>({week_start,plan,actual,project_start:'2026-01-01',project_finish:'2026-01-31'}));
assert.equal(earnedSchedule(rows,50,'2026-01-21'),-5);
assert.equal(earnedSchedule(rows,80,'2026-01-11'),10);
assert.equal(earnedSchedule(rows,80,'2026-01-21'),0);
assert.equal(earnedSchedule(rows,100,'2026-02-10'),-10);
assert.equal(earnedSchedule(rows.map((r,i)=>({...r,plan:i===2?null:r.plan})),50,'2026-01-21'),null);
assert.equal(earnedSchedule(rows.map((r,i)=>({...r,plan:i===2?1:r.plan})),50,'2026-01-21'),null);
assert.equal(actualObservation(rows,'2026-01-01'),null);
const k=calculateKpi(rows[2],rows);assert.equal(k.actual,10);assert.equal(k.actualDate,'2026-01-11');assert.equal(k.plan,80);assert.equal(k.days,-15);
const zero=rows.map(r=>({...r,actual:r.actual===null?null:0}));assert.equal(calculateKpi(zero[2],zero).actual,0);
const noActual=rows.map(r=>({...r,actual:null}));assert.equal(calculateKpi(noActual[2],noActual).actual,null);
for(const [file,count] of [['../upload/NKC2-R3.1(1).xlsx',209],['../reference/NKC2-R3.11.xlsx',185]]){
 if(!fs.existsSync(file)){console.log('SKIP private fixture',file);continue}
 const r=parseReportWorkbook(fs.readFileSync(file));assert.equal(r.entities.filter(e=>e.kind==='activity').length,count);
 const oct=r.progressRows.find(r=>r.week_start==='2026-10-30'),nov=r.progressRows.find(r=>r.week_start==='2026-11-27');
 const a=calculateKpi(oct,r.progressRows),b=calculateKpi(nov,r.progressRows);
 if(count===209){assert.equal(a.actual,0.660517);assert.equal(b.actualDate,'2026-11-13');assert.equal(b.actual,0.789186);assert(monitor(r.entities,nov.week_start).some(e=>e.actualDate&&e.actualDate<nov.week_start))}
 else{assert.equal(a.actual,null);assert.equal(b.actual,null)}
 console.log(file,JSON.stringify({October:a,November:b}));
}
console.log('PASS SV(t) nonlinear interpolation/sign/boundaries/missing/nonmonotonic; cutoff carry/no future/zero/missing; both real workbooks');
