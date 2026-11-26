const fs=require('fs'),path=require('path'),assert=require('node:assert/strict'),ts=require('typescript');
function load(file,mocks){const m={exports:{}};const code=ts.transpileModule(fs.readFileSync(path.join(__dirname,'..',file),'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,esModuleInterop:true}}).outputText;new Function('require','module','exports',code)(n=>{if(n in mocks)return mocks[n];throw Error('Unexpected dependency '+n)},m,m.exports);return m.exports}
(async()=>{
 let user=null,active=true,authCalls=0;
 const client={auth:{getUser:async()=>{authCalls++;return {data:{user}}}},from:()=>({select:()=>({eq:()=>({single:async()=>({data:{is_active:active}})})})})};
 const {studioAccess}=load('lib/studio/access.ts',{'@/lib/supabase/server':{supabaseServer:async()=>client}});
 delete process.env.OKD_STUDIO_ENABLED;assert.equal(await studioAccess(),404);assert.equal(authCalls,0);
 process.env.OKD_STUDIO_ENABLED='true';process.env.NEXT_PUBLIC_SUPABASE_URL='https://example.invalid';process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY='test';
 assert.equal(await studioAccess(),401);user={id:'a'};assert.equal(await studioAccess(),403);process.env.OKD_STUDIO_BETA_USER_IDS='a';assert.equal(await studioAccess(),200);active=false;assert.equal(await studioAccess(),403);
 console.log('PASS Studio disabled, anonymous, uninvited, active invited, inactive guards');
 const transport=load('lib/studio/transport.ts',{});let status=401,calls=0;
 const {POST}=load('app/api/studio/[operation]/route.ts',{'@/lib/studio/access':{studioAccess:async()=>status},'@/lib/studio/transport':transport});
 const original=global.fetch;global.fetch=async(url,init)=>{calls++;assert.equal(init.headers.Authorization,'Bearer '+'s'.repeat(32));return new Response(new Uint8Array([80,75]),{headers:{'content-type':'application/octet-stream'}})};
 const req=(origin='https://okd.test',body='xml')=>new Request('https://okd.test/api/studio/create',{method:'POST',headers:{origin},body});const ctx={params:Promise.resolve({operation:'create'})};
 try{
  assert.equal((await POST(req(),ctx)).status,401);assert.equal(calls,0);status=200;
  assert.equal((await POST(req('https://evil.test'),ctx)).status,403);
  assert.equal((await POST(req(),{params:Promise.resolve({operation:'live'})})).status,404);
  assert.equal((await POST(req(),ctx)).status,503);
  process.env.OKD_ENGINE_URL='https://engine.test';process.env.OKD_ENGINE_SECRET='s'.repeat(32);
  assert.equal((await POST(req('https://okd.test','x'.repeat(4_000_001)),ctx)).status,413);assert.equal(calls,0);
  const result=await POST(req(),ctx);assert.equal(result.status,200);assert.equal(result.headers.get('cache-control'),'no-store');assert.equal(calls,1);
  assert.equal(Buffer.from(await result.arrayBuffer()).toString(),'PK');
  console.log('PASS authenticated proxy, CSRF, PS2 rejection, fail-closed configuration, bounded upload and private credential');
 }finally{global.fetch=original}
})().catch(e=>{console.error(e);process.exitCode=1});
