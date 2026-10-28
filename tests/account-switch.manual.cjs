const {createRequire}=require('module');const assert=require('assert/strict');const http=require('http');
const local=createRequire(process.cwd()+'/package.json');const {build}=local('esbuild');const runtime=createRequire(process.env.PLAYWRIGHT_MODULE_ROOT ? process.env.PLAYWRIGHT_MODULE_ROOT+'/x.js' : process.cwd()+'/package.json');const {chromium}=runtime('playwright');
(async()=>{
 const output=await build({stdin:{contents:`import React from 'react';import{createRoot}from'react-dom/client';import{AiChatPanel}from'./src/components/AiChatPanel';import{ProjectGeneratorPage}from'./src/pages/ProjectGeneratorPage';const root=createRoot(document.getElementById('root'));window.show=(key,project=false)=>{window.__user={id:key,name:key};root.render(project?<ProjectGeneratorPage/>:<AiChatPanel storageKey={key} welcome="welcome" endpoint="/api/chat"/>)};`,resolveDir:process.cwd(),loader:'tsx'},bundle:true,write:false,format:'iife',plugins:[{name:'auth-fixture',setup(b){b.onResolve({filter:/context\/AuthContext$/},()=>({path:'auth',namespace:'fixture'}));b.onLoad({filter:/.*/,namespace:'fixture'},()=>({contents:'export const useAuth=()=>({user:window.__user});'}))}}]});
 let reply;const server=http.createServer((req,res)=>{if(req.url==='/bundle.js'){res.setHeader('Content-Type','text/javascript');res.end(output.outputFiles[0].text)}else if(req.url==='/api/chat'){reply=()=>{res.setHeader('Content-Type','application/json');res.end(JSON.stringify({reply:'LATE_ALICE_REPLY'}))}}else{res.setHeader('Content-Type','text/html');res.end('<div id="root"></div><script src="/bundle.js"></script>')}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({headless:true,args:['--no-sandbox']});const page=await browser.newPage();
 try{
 await page.goto('http://127.0.0.1:'+server.address().port);
 await page.evaluate(()=>{localStorage.setItem('alice',JSON.stringify([{role:'model',text:'ALICE_PRIVATE'}]));localStorage.setItem('bob',JSON.stringify([{role:'model',text:'BOB_PRIVATE'}]));window.show('alice')});
 await page.getByText('ALICE_PRIVATE',{exact:true}).waitFor();await page.locator('input[type=text]').fill('request');await page.getByRole('button',{name:'Send',exact:true}).click();
 await page.waitForFunction(()=>document.body.innerText.includes('Thinking'));
 await page.evaluate(()=>window.show('bob'));await page.getByText('BOB_PRIVATE',{exact:true}).waitFor();
 while(!reply)await new Promise(r=>setTimeout(r,10));reply();
 await page.waitForTimeout(100);assert.ok(!(await page.locator('body').innerText()).includes('ALICE'));assert.deepEqual(JSON.parse(await page.evaluate(()=>localStorage.getItem('bob'))),[{role:'model',text:'BOB_PRIVATE'}]);
 await page.evaluate(()=>{localStorage.setItem('devcollective_project_progress_alice',JSON.stringify({completedPhases:0,doneTasks:{},xp:100}));localStorage.setItem('devcollective_project_progress_bob',JSON.stringify({completedPhases:0,doneTasks:{},xp:50}));window.show('alice',true)});
 await page.getByText('100 XP',{exact:true}).waitFor();await page.evaluate(()=>window.show('bob',true));await page.getByText('50 XP',{exact:true}).waitFor();
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('devcollective_project_progress_bob')).xp),50);
 console.log('PASS: account switch preserves chat and project progress; late Alice response does not appear or save under Bob.');
 }finally{await browser.close();server.closeAllConnections();server.close()}
})().catch(e=>{console.error(e);process.exit(1)});
