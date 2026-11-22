const {chromium}=require('playwright'),{spawn}=require('node:child_process');
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path');
const base='http://127.0.0.1:3197',root=path.resolve(__dirname,'..');
let server,browser,log='',count=0;
const pass=name=>{count++;console.log('PASS',name);};
async function main(){
 const env={...process.env,OKD_ACCESS_MODE:'public'};
 for(const key of Object.keys(env))if(key.includes('SUPABASE'))delete env[key];
 server=spawn(process.execPath,[require.resolve('next/dist/bin/next'),'start','--hostname','127.0.0.1','--port','3197'],{cwd:root,env,stdio:['ignore','pipe','pipe']});
 server.stdout.on('data',d=>log+=d);server.stderr.on('data',d=>log+=d);
 for(let i=0;i<160;i++){try{if((await fetch(base)).ok)break;}catch{}if(server.exitCode!==null)throw Error(log);await new Promise(r=>setTimeout(r,250));}
 browser=await chromium.launch({headless:true,...(process.env.TEST_CHROMIUM_PATH?{executablePath:process.env.TEST_CHROMIUM_PATH}:{}),args:['--no-sandbox']});
 const context=await browser.newContext();await context.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
 const p=await context.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
 for(const theme of ['light','dark'])for(const width of [360,390,768,1440]){
  await p.setViewportSize({width,height:900});await p.emulateMedia({colorScheme:theme});await p.goto(base);
  await p.evaluate(()=>document.fonts.ready);
  await p.waitForFunction(()=>Array.from(document.querySelectorAll('main img')).every(i=>i.complete&&i.naturalWidth>0));
  assert.equal(await p.locator('h1').innerText(),'Quel che sarà,\nsarà');assert.equal(await p.locator('h1').getAttribute('lang'),'it');
  assert.equal(await p.locator('main a').count(),1);assert.equal(await p.getByRole('button',{name:/Open BOQ/}).count(),0);
  assert.match(await p.locator('main img').first().getAttribute('src'),/Couple_sheltering4/);
  assert.equal(await p.locator('footer a').getAttribute('href'),'https://linktr.ee/muxentrain');
  assert.equal(await p.locator('footer svg').count(),1);assert.match(await p.locator('footer').innerText(),/© 2026 Muxen Train/);
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  const footer=await p.locator('footer').boundingBox();assert(footer.width<=width);
  assert.equal(await p.locator('header a[href="/login"]').count(),0);
  if(process.env.LANDING_OUTPUT){await fs.mkdir(process.env.LANDING_OUTPUT,{recursive:true});await p.screenshot({path:path.join(process.env.LANDING_OUTPUT,`home-${theme}-${width}.png`),fullPage:true});}
  pass(`${theme} ${width}: copy, artwork, minimal controls, footer, public navigation, no overflow`);
 }
 await p.setViewportSize({width:390,height:844});
 const menu=p.getByRole('button',{name:'Open menu'});await menu.focus();await p.keyboard.press('Enter');
 const drawer=p.getByRole('dialog',{name:'Workspace navigation'});await drawer.waitFor();
 const first=drawer.getByRole('button',{name:'Close menu'}),last=drawer.getByRole('link',{name:'OKMD Website ↗'});
 await first.focus();await p.keyboard.press('Shift+Tab');assert(await last.evaluate(e=>e===document.activeElement));
 await p.keyboard.press('Tab');assert(await first.evaluate(e=>e===document.activeElement));
 await drawer.getByRole('combobox',{name:'Color theme'}).selectOption('light');
 await p.keyboard.press('Escape');await drawer.waitFor({state:'hidden'});assert(await menu.evaluate(e=>e===document.activeElement));
 pass('Home drawer: keyboard entry, both trap directions, theme access, Escape and focus return');
 await p.reload();assert.equal(await p.evaluate(()=>localStorage.getItem('okmd_theme_mode')),'light');
 await menu.click();await drawer.getByRole('link',{name:'Query',exact:true}).click();await p.getByTestId('boq-source').waitFor();
 assert.equal(await p.locator('.landing-header').count(),0);assert.equal(await p.getByRole('combobox',{name:'Color theme'}).inputValue(),'light');
 pass('Home preference persists; navigation restores standard workspace shell');
 await p.setViewportSize({width:1440,height:900});await p.goto(base);await p.keyboard.press('Tab');
 assert.equal(await p.evaluate(()=>document.activeElement.textContent),'Skip to content');await p.keyboard.press('Enter');
 assert.equal(await p.evaluate(()=>document.activeElement.id),'workspace-content');
 await p.locator('footer a').focus();assert.notEqual(await p.locator('footer a').evaluate(e=>getComputedStyle(e).outlineStyle),'none');
 pass('Skip link and visible footer keyboard focus');
 assert.deepEqual(errors,[]);pass('No client runtime errors');
 console.log(`TOTAL ${count} landing checks passed.`);
}
main().catch(e=>{console.error(e);console.error(log);process.exitCode=1;}).finally(async()=>{await browser?.close();server?.kill('SIGTERM');});
