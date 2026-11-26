/* Local-only UI harness. Run against a disposable source copy, never while building/deploying.
   Writes a temporary route and removes it in finally. Production access guards are tested separately.
   PS1_PYTHON must have services/progress requirements; TEST_CHROMIUM_PATH optional. */
const {chromium}=require('playwright'),{spawn}=require('child_process'),fs=require('fs/promises'),path=require('path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),route=path.join(root,'app/ps1-local-test'),base='http://127.0.0.1:3219';
let server,engine,browser,log='';const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function main(){
 await fs.mkdir(route);await fs.writeFile(path.join(route,'page.tsx'),'import StudioClient from "../studio/StudioClient"; export default StudioClient;');
 const env={...process.env,OKD_ACCESS_MODE:'public',OKD_STUDIO_ENABLED:'false',NEXT_TELEMETRY_DISABLED:'1'};
 for(const k of Object.keys(env))if(/SUPABASE/.test(k))delete env[k];
 engine=spawn(process.env.PS1_PYTHON||'python',['-m','uvicorn','app:app','--port','8021','--no-access-log'],{cwd:path.join(root,'services/progress'),env:{...env,OKD_ENGINE_SECRET:'local-test-secret-not-a-real-key-0000'},stdio:['ignore','pipe','pipe']});
 server=spawn(process.execPath,[require.resolve('next/dist/bin/next'),'dev','--webpack','--hostname','127.0.0.1','--port','3219'],{cwd:root,env,stdio:['ignore','pipe','pipe']});
 for(const child of [server,engine]){child.stdout.on('data',d=>log+=d);child.stderr.on('data',d=>log+=d);}
 for(let i=0;i<180;i++){try{if((await fetch(base+'/ps1-local-test')).ok)break;}catch{}if(server.exitCode!==null||engine.exitCode!==null)throw Error(log);await wait(500);}
 browser=await chromium.launch({headless:true,executablePath:process.env.TEST_CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 const page=await browser.newPage({viewport:{width:1280,height:900}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/api/studio/*',async route=>{
  const req=route.request(),op=new URL(req.url()).pathname.split('/').at(-1);
  const response=await fetch('http://127.0.0.1:8021/'+op,{method:'POST',body:req.postDataBuffer(),headers:{Authorization:'Bearer local-test-secret-not-a-real-key-0000','x-studio-options':req.headers()['x-studio-options']||'{}'}});
  await route.fulfill({status:response.status,headers:Object.fromEntries(response.headers),body:Buffer.from(await response.arrayBuffer())});
 });
 await page.goto(base+'/ps1-local-test');
 await page.getByLabel('P6 / MSP XML').setInputFiles({name:'bad.xml',mimeType:'application/xml',buffer:Buffer.from('<bad>')});await page.getByRole('button',{name:'Inspect XML'}).click();await page.getByText(/Unsupported or invalid P6/).waitFor({timeout:30000});console.log('PASS malformed XML actionable error and retry');
 const fixture=process.env.PS1_XML;if(!fixture)throw Error('Set PS1_XML to a synthetic P6 fixture');
 await page.getByLabel('P6 / MSP XML').setInputFiles(fixture);await page.getByRole('button',{name:'Inspect XML'}).click();await page.getByLabel('Progress weighting').waitFor({timeout:30000});
 await page.getByLabel('Progress weighting').selectOption('amount');await page.getByLabel('Amount source',{exact:true}).selectOption('manual_placeholder');await page.getByLabel('Weekly cutoff').selectOption('1');await page.getByLabel('Plan distribution').selectOption('bell');
 await page.getByRole('button',{name:'3. Create Workbook'}).click();const link=page.getByRole('link',{name:'4. Download Progress Workbook'});await link.waitFor({timeout:120000});
 const event=page.waitForEvent('download');await link.click();const download=await event;const file=await download.path();assert.equal(download.suggestedFilename(),'Progress_Workbook.xlsx');assert.equal((await fs.readFile(file)).subarray(0,2).toString(),'PK');console.log('PASS real Python Create, Amount placeholder, cutoff and distribution controls, XLSX download');
 await page.getByLabel('Progress weighting').selectOption('equal');assert.equal(await link.count(),0);console.log('PASS changed options discard stale download');
 for(const width of [390,1280]){await page.setViewportSize({width,height:900});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));if(process.env.PS1_SCREENSHOTS){await fs.mkdir(process.env.PS1_SCREENSHOTS,{recursive:true});await page.screenshot({path:path.join(process.env.PS1_SCREENSHOTS,`studio-${width}.png`),fullPage:true});}}
 assert.deepEqual(errors,[]);console.log('PASS mobile/desktop no overflow, no browser errors');
 await page.goto(base+'/report');await page.getByRole('heading',{name:'Progress Viewer',exact:true}).waitFor();await page.locator('input[type=file]').setInputFiles({name:'fresh.xlsx',mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',buffer:await fs.readFile(file)});
 await page.getByText(/Create-time snapshot verified/).waitFor({timeout:30000});console.log('PASS fresh downloaded workbook loaded by Progress Viewer without Excel');
}
main().catch(e=>{console.error(e);console.error(log.slice(-4000));process.exitCode=1}).finally(async()=>{if(browser)await browser.close();for(const c of [server,engine])if(c)c.kill('SIGTERM');await fs.rm(route,{recursive:true,force:true});});
