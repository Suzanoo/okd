const fs=require('fs'),assert=require('node:assert/strict'),ts=require('typescript'),X=require('xlsx');
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,esModuleInterop:true}}).outputText,f);
const {parseReportWorkbook:parse}=require('../lib/report/parseReportWorkbook.ts');
const filename=process.argv[2];if(!filename)throw new Error('Usage: node tests/ps1-snapshot.cjs generated.xlsx');
const bytes=fs.readFileSync(filename),r=parse(bytes);
assert.ok(r.warnings[0].startsWith('Create-time snapshot verified'));
assert.ok(r.activityRows.length>0);assert.ok(Math.abs(r.progressRows.at(-1).plan-100)<0.0001);assert.ok(r.progressRows.every(x=>x.actual===null));
console.log('PASS fresh Create graphs + activity table without formula caches',r.progressRows.length,r.activityRows.length);
const write=w=>X.write(w,{type:'array',bookType:'xlsx',compression:true});
for(const mutation of ['amount','actual','table','added','formula']){
 const w=X.read(bytes,{sheetStubs:true});
 if(mutation==='amount')w.Sheets.main.Q9.v+=1;
 if(mutation==='actual')w.Sheets.main.Y10={t:'n',v:0};
 if(mutation==='table')w.Sheets.progress_table.C2.v+=1;
 if(mutation==='added')w.Sheets.main.A1.v+='changed';
 if(mutation==='formula')w.Sheets.main.I9.f='1';
 assert.throws(()=>parse(write(w)),/formula has no saved result/);console.log('PASS stale snapshot not used:',mutation);
}
const w=X.read(bytes,{sheetStubs:true});for(const c of Object.values(w.Sheets.main)){if(c.f)c.v=123;} // Excel formula caches do not invalidate source values/formulas
assert.match(parse(write(w)).warnings[0],/^Create-time snapshot verified/);console.log('PASS cached formula results do not invalidate snapshot');

const saved=X.read(bytes,{sheetStubs:true});saved.Sheets.progress=X.utils.aoa_to_sheet(X.utils.sheet_to_json(saved.Sheets._OKD_Progress,{header:1,raw:true}));
const uploaded=parse(write(saved));assert.ok(!uploaded.warnings[0].startsWith('Create-time snapshot'));assert.deepEqual(uploaded.progressRows,r.progressRows);console.log('PASS Excel-saved progress sheet remains graph authority');
