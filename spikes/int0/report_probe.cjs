// Uses the real pinned OKD parser. Arguments: parser.ts followed by XLSX files.
const fs=require('node:fs'),ts=require('typescript');
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),
 {compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,esModuleInterop:true}}).outputText,f);
const {parseReportWorkbook}=require(process.argv[2]);
const results=process.argv.slice(3).map(file=>{
 try { const p=parseReportWorkbook(fs.readFileSync(file));return {file:file.split('/').slice(-2).join('/'),accepted:true,
   progressRows:p.progressRows.length,activityRows:p.activityRows.length,warnings:p.warnings}; }
 catch(e){return {file:file.split('/').slice(-2).join('/'),accepted:false,error:e.message};}
});
console.log(JSON.stringify(results,null,2));
