const {test}=require('node:test');
const assert=require('node:assert/strict');
const path=require('node:path');
const {chromium}=require('playwright');

const dir=path.resolve(__dirname,'../extension');
const conversation='https://chatgpt.com/c/12345678-1234-1234-1234-123456789abc';

async function fixture({error=false,staleStop=false,initiallyGenerating=false,preparedDraft=false,
  maxSends=1,delaySeconds=0,targetConversation=null,interrupted=false,
  stuckProgressAfterStop=false,initialReceipt=null,oldError=false,maxed=false,domVariant=null,urlVariant=null,enableIncident=false,
  remountEditor=false,remountEmptyEditor=false,remountSend=false,delayedSend=false,
  timeoutError=false,staleInProgressNoStop=false,initialDraft='',draftMode='append',
  delayInitialWebLock=false,throwFirstWebLock=false,normalizeInsertedBreaks=false,holdSendMs=0,message='ادامه بده',
  scrollComposer=false,throwBeforeClick=false,rolloverTest=false,rolloverLimit=0,delayedNewChat=1300,rolloverReject=false,rolloverReload=false,rolloverHiddenUser=false,rolloverDefaultOff=false,rolloverAnswerDelay=0}={}){
  const browser=await chromium.launch({channel:'msedge',headless:true,chromiumSandbox:true});
  const context=await browser.newContext();
  await context.addInitScript(({maxSends,delaySeconds,targetConversation,initialReceipt,draftMode,message,rolloverTest})=>{
    window.__autoState=JSON.parse(localStorage.getItem('__fixtureStore')||'null')||{
      enabled:true,message,delaySeconds,maxSends,targetConversation,draftMode,
      autoContinueReceipt:initialReceipt,autoContinueRunId:null,
      logs:[],metrics:{}
    };
    window.__autoState['autoContinue:conversation:/c/12345678-1234-1234-1234-123456789abc'] ||= {enabled:true,message,delaySeconds,maxSends,autoContinueRunId:null,draftMode};
    window.__autoState['autoContinue:conversation:/c/12345678-1234-1234-1234-123456789abc:receipt'] ??=initialReceipt;
    const listeners=new Set();
    window.browser={
      runtime:{async sendMessage(req){if(req.type==='autoContinue:tabIdentity'&&rolloverTest)return {tabId:42};}},
      storage:{
        local:{
          async get(d={}){return {...d,...window.__autoState}},
          async set(v){
            const changes=Object.fromEntries(Object.entries(v).map(([k,value])=>
              [k,{oldValue:window.__autoState[k],newValue:value}]));
            Object.assign(window.__autoState,v);
            localStorage.setItem('__fixtureStore',JSON.stringify(window.__autoState));
            for(const listener of listeners)listener(changes,'local');
          }
        },
        onChanged:{addListener(fn){listeners.add(fn)}}
      }
    };
  },{maxSends,delaySeconds,targetConversation,initialReceipt,draftMode,message,rolloverTest});
  await context.route('https://chatgpt.com/**',route=>route.fulfill({
    status:200,contentType:'text/html; charset=utf-8',
    body:`<!doctype html><html><body>
      <main style="padding:40px">
        <div id="transcript">
          ${oldError?'<div data-talvt-turn-state="complete"><div data-chatgpt-search-unit-key="old:assistant"><div role="alert">Error in input stream</div><button aria-label="Retry" id="old-retry" onclick="window.__oldRetried++">Retry</button></div></div>':''}
          ${rolloverReload&&new URL(route.request().url()).pathname==='/'?'':`<div data-talvt-turn-state="${initiallyGenerating||interrupted||staleInProgressNoStop?'in_progress':'complete'}" id="assistant-wrapper">
            <div data-chatgpt-search-unit-key="initial:assistant">
              <p>Previous answer</p>
              ${interrupted?'<div id="interrupted-banner">Connection interrupted. Waiting for the complete answer</div>':''}
            </div>
          </div>`}
          ${staleStop||initiallyGenerating||interrupted?'<button data-testid="stop-button" id="stale-stop" onclick="endStop()">Stop</button>':''}
          ${error?`<div role="alert" id="delivery-error"><span>${timeoutError?'Message delivery timed out. Please try again.':'Error in input stream'}</span><div class="flex gap-2 shrink-0 mt-2 min-w-fit"><button type="button" class="no-drag cursor-interaction rounded-full border px-2 py-0.5" id="retry" onclick="recover()">Retry</button></div></div>`:''}
          ${maxed?'<div role="alert" id="max-warning">You have reached the maximum length for this conversation, but you can keep talking by starting a new chat.</div>':''}
        </div>
        ${scrollComposer?'<form id="expanded-form" onsubmit="return false">':''}
        <div id="prompt-textarea" contenteditable="true" role="textbox" aria-label="Ask ChatGPT"
          style="width:600px;min-height:35px;border:1px solid #ddd;white-space:pre-wrap;${scrollComposer?'max-height:90px;overflow:auto;':''}"></div>
        ${scrollComposer?'<button data-testid="send-button" style="display:none" type="button">Old Send</button></form>':''}
        <button data-testid="send-button" id="send" ${scrollComposer?'form="expanded-form" type="button"':''} disabled onclick="window.send()">Send</button>
      </main>
      <script>
      window.__sent=JSON.parse(localStorage.getItem('__fixtureSent')||'[]');
      window.__retried=Number(localStorage.getItem('__fixtureRetried')||0);
      window.__loads=Number(localStorage.getItem('__fixtureLoads')||0)+1;
      localStorage.setItem('__fixtureLoads',String(window.__loads));
      window.__oldRetried=0;
      window.__rolloverClicks=Number(sessionStorage.getItem('__fixtureRollovers')||0);window.__newChatIds=[];
      window.__limitAt=0;window.__firstLimitAt=0;window.__firstClickAt=0;window.__rejected=0;
      function maxAlert(){
        const transcript=document.getElementById('transcript');
        const aside=document.createElement('aside');
        aside.setAttribute('role','alert');aside.id='max-warning';
        aside.innerHTML='<div>You have reached the maximum length for this conversation, but you can keep talking by starting a new chat.</div>';
        transcript.appendChild(aside);window.__limitAt=Date.now();
        if(!window.__firstLimitAt)window.__firstLimitAt=window.__limitAt;
        setTimeout(()=>{
          if(!aside.isConnected)return;
          const btn=document.createElement('button');btn.type='button';
          btn.textContent='Start new chat';btn.onclick=startNewChat;aside.appendChild(btn);
        },${delayedNewChat});
      }
      function startNewChat(){
        window.__rolloverClicks++;
        sessionStorage.setItem('__fixtureRollovers',String(window.__rolloverClicks));
        if(!window.__firstClickAt)window.__firstClickAt=Date.now();
        document.getElementById('transcript').replaceChildren();
        editor.textContent='';button.disabled=true;
        if(${rolloverReload}){location.assign('/');return;}
        history.pushState({},'','/');
      }
      let editor=document.getElementById('prompt-textarea');
      let button=document.getElementById('send');
      let editorRemounted=false,sendRemounted=false;
      const renderedText=()=>Object.getOwnPropertyDescriptor(HTMLElement.prototype,'innerText').get.call(editor);
      if(${scrollComposer}){
        Object.defineProperty(editor,'innerText',{get:()=>renderedText().slice(0,80)});
        editor.addEventListener('scroll',()=>{
          if(editor.scrollTop>=editor.scrollHeight-editor.clientHeight-2)
            button.disabled=false;
        });
      }
      if(${throwBeforeClick}){
        const originalFocus=editor.focus.bind(editor);
        editor.focus=(...args)=>{
          if(!window.__focusThrew){window.__focusThrew=true;throw Error('temporary focus failure');}
          return originalFocus(...args);
        };
      }
      function onEditorInput(){
        button.disabled=!(renderedText()||editor.textContent||'').trim();
        if(${scrollComposer}){
          editor.scrollTop=0;
          button.disabled=editor.scrollHeight>editor.clientHeight+1;
        }
        if(${holdSendMs}>0 && !window.__holdSendStarted){
          window.__holdSendStarted=true;
          window.__holdSendReleased=false;
          setTimeout(()=>{
            window.__holdSendReleased=true;
            button.disabled=false;
          },${holdSendMs});
        }
        if(${holdSendMs}>0 && !window.__holdSendReleased)
          button.disabled=true;
        button.style.display=document.getElementById('stale-stop')?'none':'';
        if(${normalizeInsertedBreaks} && !window.__normalizedInsertedBreaks &&
           (editor.innerText||editor.textContent||'').includes(window.__autoState.message) &&
           (editor.innerText||editor.textContent||'').startsWith('A user draft')){
          window.__normalizedInsertedBreaks=true;
          editor.textContent='A user draft\\n\\n\\n'+window.__autoState.message;
        }
        if(${delayedSend}){
          button.setAttribute('aria-disabled','true');
          setTimeout(()=>button.removeAttribute('aria-disabled'),750);
        }
        if(${remountEditor} && !editorRemounted){
          editorRemounted=true;
          const next=editor.cloneNode(!${remountEmptyEditor});
          editor.replaceWith(next);
          editor=next;
          editor.addEventListener('input',onEditorInput);
        }
        if(${remountSend} && !sendRemounted){
          sendRemounted=true;
          const next=button.cloneNode(true);
          button.replaceWith(next);
          button=next;
        }
      }
      editor.addEventListener('input',onEditorInput);
      if(${JSON.stringify(initialDraft)}){
        editor.textContent=${JSON.stringify(initialDraft)};
        editor.dispatchEvent(new InputEvent('input',{bubbles:true}));
      }
      // While Stop exists, ChatGPT exposes Stop instead of Send.
      if(document.getElementById('stale-stop'))button.style.display='none';
      function send(){
        if(button.disabled)return;
        if(${rolloverReject}&&window.__rolloverClicks===0){
          window.__rejected++;
          editor.textContent='';button.disabled=true;
          maxAlert();return;
        }
        const text=(renderedText()||editor.textContent||'').trim();
        window.__sent.push(text);
        localStorage.setItem('__fixtureSent',JSON.stringify(window.__sent));
        const transcript=document.getElementById('transcript');
        if(${rolloverTest}&&location.pathname==='/'){
          const id='/c/'+String(window.__rolloverClicks).repeat(8)+'-aaaa-bbbb-cccc-dddddddddddd';
          // URL is intentionally assigned AFTER the first user turn exists.
          window.__newChatIds.push(id);
          setTimeout(async()=>{
            if(${rolloverDefaultOff})await browser.storage.local.set({
              ['autoContinue:conversation:'+id]:{enabled:false,message:'ادامه بده',delaySeconds:3,maxSends:0,draftMode:'append',autoContinueRunId:null}
            });
            history.pushState({},'',id);
          },600);
        }
        const user=document.createElement('div');
        user.setAttribute('data-chatgpt-search-unit-key','test'+window.__sent.length+':user');
        user.textContent=text;
        const isSeed=${rolloverTest}&&location.pathname==='/';
        if(!isSeed||!${rolloverHiddenUser})transcript.appendChild(user);
        const complete=document.createElement('div');
        complete.setAttribute('data-talvt-turn-state','complete');
        const answer=document.createElement('div');
        answer.setAttribute('data-chatgpt-search-unit-key','reply'+window.__sent.length+':assistant');
        answer.innerHTML='<div class="MarkdownRoot-text">Finished</div>';
        complete.appendChild(answer);
        if(isSeed&&${rolloverAnswerDelay}>0)setTimeout(()=>transcript.appendChild(complete),${rolloverAnswerDelay});
        else transcript.appendChild(complete);
        editor.textContent='';button.disabled=true;
        if(${rolloverTest}&&window.__rolloverClicks<${rolloverLimit}&&
           window.__sent.length===2)maxAlert();
      }
      if(${rolloverTest}&&${maxed}&&location.pathname!=='/'){
        document.getElementById('max-warning')?.remove();
        maxAlert();
      }
      function endStop(){
        document.getElementById('stale-stop')?.remove();
        if(!${stuckProgressAfterStop}){
          document.getElementById('assistant-wrapper')
            ?.setAttribute('data-talvt-turn-state','complete');
          document.getElementById('interrupted-banner')?.remove();
        }
      }
      function recover(){
        window.__retried++;
        localStorage.setItem('__fixtureRetried',String(window.__retried));
        document.getElementById('delivery-error').remove();
        // Retry must finish an assistant response, not just hide a banner.
        const wrapper=document.createElement('div');
        wrapper.setAttribute('data-talvt-turn-state','complete');
        const reply=document.createElement('div');
        reply.setAttribute('data-chatgpt-search-unit-key','recovered'+window.__retried+':assistant');
        reply.textContent='Recovered answer';
        wrapper.appendChild(reply);
        document.getElementById('transcript').appendChild(wrapper);
      }
      </script>
    </body></html>`
  }));
  const page=await context.newPage();
  await page.goto(urlVariant||conversation);
  if(delayInitialWebLock)await page.evaluate(()=>{
    const locks=navigator.locks;
    const original=locks.request.bind(locks);
    let intercepted=false;
    Object.defineProperty(locks,'request',{configurable:true,value:(name,options,callback)=>{
      if(!intercepted && name.includes('12345678-1234-1234-1234-123456789abc')){
        intercepted=true;
        window.__heldLockRequest=true;
        return new Promise(resolve=>{
          window.__releaseOldLock=()=>resolve(original(name,options,callback));
        });
      }
      return original(name,options,callback);
    }});
  });
  if(throwFirstWebLock)await page.evaluate(()=>{
    const locks=navigator.locks;
    const original=locks.request.bind(locks);
    let thrown=false;
    Object.defineProperty(locks,'request',{configurable:true,value:(...args)=>{
      if(!thrown){
        thrown=true;
        window.__lockThrewOnce=true;
        throw new TypeError('temporary Web Locks failure');
      }
      return original(...args);
    }});
  });
  if(preparedDraft)await page.evaluate(()=>{
    const editor=document.getElementById('prompt-textarea');
    editor.textContent='ادامه بده';
    editor.dispatchEvent(new InputEvent('input',{bubbles:true}));
  });
  if(domVariant)await page.evaluate(variant=>{
    const initial=document.querySelector('[data-chatgpt-search-unit-key="initial:assistant"]');
    initial.removeAttribute('data-chatgpt-search-unit-key');
    if(variant==='legacy'){
      initial.setAttribute('data-message-author-role','assistant');
      initial.setAttribute('data-message-id','initial');
    }else if(variant==='section'){
      const section=document.createElement('section');
      section.setAttribute('data-turn','assistant');
      section.setAttribute('data-turn-key','initial');
      section.innerHTML=initial.innerHTML;
      initial.replaceWith(section);
    }
    const btn=document.getElementById('send');
    btn.removeAttribute('data-testid');
    btn.id='composer-submit-button';
  },domVariant);
  const extensionFiles=['watchdog-core.js','conversation-settings.js','trace.js',
    'recovery-policy.js',...(enableIncident?['incident-recovery.js']:[]),
    'storage.js','in-page-ui.js','content.js'];
  if(enableIncident){
    await context.addInitScript(()=>{
      const rawNow=Date.now.bind(Date);
      Date.now=()=>rawNow()+Number(localStorage.getItem('__timeOffset')||0);
    });
    page.on('domcontentloaded',()=>{
      (async()=>{
        if(Number(await page.evaluate(()=>window.__loads))<=1)return;
        for(const file of extensionFiles)await page.addScriptTag({path:path.join(dir,file)});
      })().catch(()=>{});
    });
  }
  if(rolloverReload)page.on('domcontentloaded',()=>{
    (async()=>{if(await page.evaluate(()=>window.__loads)>1){
      for(const file of extensionFiles)await page.addScriptTag({path:path.join(dir,file)});
    }})().catch(error=>console.error('rollover reload injection',error));
  });
  for(const file of extensionFiles){
    if(interrupted && file==='content.js'){
      await page.evaluate(()=>{
        window.ContinueWatchdog.DEFAULT_CFG.interruptWaitMs=1200;
        window.ContinueWatchdog.DEFAULT_CFG.interruptStableMs=800;
      });
    }
    await page.addScriptTag({path:path.join(dir,file)});
  }
  return {browser,page,context};
}
async function waitFor(page,condition,timeout=13000){
  try{
    // Playwright treats a Promise returned from waitForFunction as truthy on
    // some runtimes. Await async predicates explicitly or tests pass early.
    if(condition.constructor.name==='AsyncFunction'){
      const deadline=Date.now()+timeout;
      let lastError=null;
      while(Date.now()<deadline){
        try{if(await page.evaluate(condition))return;}
        catch(error){lastError=error;}
        await page.waitForTimeout(150);
      }
      throw lastError||Error('Async browser predicate timed out');
    }
    await page.waitForFunction(condition,null,{timeout,polling:150});
  }catch(error){
    const debug=await page.evaluate(async()=>({
      sends:window.__sent,
      logs:window.__autoState?.logs?.slice(-12),
      metrics:window.__autoState?.metrics,
      trace:(await window.AutoContinueTrace?.readAll(window.browser.storage.local))?.events?.slice(-30),
      stopButton:!!window.ContinueWatchdog?.stopButton(document),
      observation:window.ContinueWatchdog?.observe(document,window),
      latestTurn:window.ContinueWatchdog?.lastVisibleTurn(document)?.key,
      ui:document.querySelector('#chatdesk-auto-continue-controls')
        ?.shadowRoot?.getElementById('runtime')?.textContent
    })).catch(e=>({error:String(e)}));
    console.error('WATCHDOG_TEST_DIAGNOSTICS',JSON.stringify(debug).slice(0,5000));
    throw error;
  }
}

test('legacy message roles and alternative composer Send ID work',async()=>{
  const {browser,page}=await fixture({domVariant:'legacy',maxSends:1});
  try{
    await waitFor(page,()=>window.__sent.length===1,18000);
    assert.deepEqual(await page.evaluate(()=>window.__sent),['ادامه بده']);
    const traces=await page.evaluate(()=>window.AutoContinueTrace.readAll(browser.storage.local));
    assert.ok(traces.events.some(x=>x.event==='send-clicked'));
  }finally{await browser.close();}
});
test('section[data-turn] responses are detected in alternate ChatGPT layout',async()=>{
  const {browser,page}=await fixture({domVariant:'section',maxSends:1});
  try{
    await waitFor(page,()=>window.__sent.length===1,18000);
    assert.deepEqual(await page.evaluate(()=>window.__sent),['ادامه بده']);
  }finally{await browser.close();}
});
test('auto-continue inserts text before checking the initially disabled Send button',async()=>{
  const {browser,page}=await fixture();
  try{
    assert.equal(await page.locator('#send').isDisabled(),true);
    await waitFor(page,()=>window.__sent.length===1);
    assert.deepEqual(await page.evaluate(()=>window.__sent),['ادامه بده']);
    assert.equal(await page.locator('[data-chatgpt-search-unit-key$=":user"]').count(),1);
    await page.waitForTimeout(1700);
    assert.deepEqual(await page.evaluate(()=>window.__sent),['ادامه بده'],
      'maxSends=1 must prevent a duplicate after a fast completed answer');
    const logged=await page.evaluate(()=>window.__autoState.logs);
    assert.equal(logged.filter(x=>x.action==='send').length,1);
  }finally{await browser.close();}
});

test('error in input stream clicks first-party Retry then sends one continuation',async()=>{
  const {browser,page}=await fixture({error:true});
  try{
    await waitFor(page,()=>window.__retried===1,26000);
    assert.equal(await page.locator('#delivery-error').count(),0);
    await waitFor(page,()=>window.__sent.length===1,31000);
    assert.deepEqual(await page.evaluate(()=>window.__sent),['ادامه بده']);
    assert.equal(await page.evaluate(()=>window.__retried),1);
  }finally{await browser.close();}
});

test('preserve draft mode never overwrites existing text',async()=>{
  const {browser,page}=await fixture({draftMode:'preserve'});
  try{
    // The fixture has zero delay and might send quickly, so disable and
    // prefill a real draft before re-enabling the scheduler.
    await page.evaluate(async()=>{
      await browser.storage.local.set({'autoContinue:conversation:/c/12345678-1234-1234-1234-123456789abc':{...window.__autoState['autoContinue:conversation:/c/12345678-1234-1234-1234-123456789abc'],enabled:false}});
      const e=document.getElementById('prompt-textarea');
      e.textContent='متن من';
      e.dispatchEvent(new InputEvent('input',{bubbles:true}));
      await browser.storage.local.set({'autoContinue:conversation:/c/12345678-1234-1234-1234-123456789abc':{...window.__autoState['autoContinue:conversation:/c/12345678-1234-1234-1234-123456789abc'],enabled:true,delaySeconds:0,maxSends:1}});
    });
    await page.waitForTimeout(1700);
    assert.equal(await page.locator('#prompt-textarea').innerText(),'متن من');
  }finally{await browser.close();}
});
test('finished assistant schedules continue even if a stale Stop button remains visible',async()=>{
  const {browser,page}=await fixture({staleStop:true});
  try{
    assert.equal(await page.locator('#stale-stop').isVisible(),true);
    await waitFor(page,()=>window.__sent.length===1);
    assert.deepEqual(await page.evaluate(()=>window.__sent),['ادامه بده']);
    assert.equal(await page.locator('#stale-stop').count(),0,'Stale Stop must be dismissed first');
    await page.waitForTimeout(1650);
    assert.equal(await page.evaluate(()=>window.__sent.length),1);
  }finally{await browser.close();}
});

test('transition from in-progress to completed turn triggers the next follow-up',async()=>{
  const {browser,page}=await fixture({initiallyGenerating:true});
  try{
    await page.waitForTimeout(1500);
    assert.equal(await page.evaluate(()=>window.__sent.length),0);
    await page.locator('[data-talvt-turn-state="in_progress"]').evaluate(el=>
      el.setAttribute('data-talvt-turn-state','complete'));
    await waitFor(page,()=>window.__sent.length===1);
    assert.deepEqual(await page.evaluate(()=>window.__sent),['ادامه بده']);
  }finally{await browser.close();}
});
test('prepared matching continuation is sent once after releasing stale Stop',async()=>{
  const {browser,page}=await fixture({staleStop:true,preparedDraft:true});
  try{
    assert.equal(await page.locator('#prompt-textarea').innerText(),'ادامه بده');
    await waitFor(page,()=>window.__sent.length===1,30000);
    assert.equal(await page.locator('#stale-stop').count(),0);
    assert.deepEqual(await page.evaluate(()=>window.__sent),['ادامه بده']);
    await page.waitForTimeout(1500);
    assert.equal(await page.evaluate(()=>window.__sent.length),1);
  }finally{await browser.close();}
});
test('eight consecutive completed answers trigger eight distinct continuations without refresh',async()=>{
  const {browser,page}=await fixture({maxSends:8});
  try{
    await waitFor(page,()=>window.__sent.length===8,75000);
    await page.waitForTimeout(1200);
    assert.equal(await page.evaluate(()=>window.__sent.length),8);
    const texts=await page.evaluate(()=>window.__sent);
    assert.deepEqual(texts,Array(8).fill('ادامه بده'));
    const diagnostics=await page.evaluate(()=>window.__autoState);
    assert.equal(diagnostics.logs.filter(x=>x.action==='send').length,8);
    assert.equal(diagnostics.metrics.sends,8);
  }finally{await browser.close();}
});

test('a different conversation is disabled until independently configured',async()=>{
  const {browser,page}=await fixture({maxSends:2,delaySeconds:60});
  try{
    await page.evaluate(()=>history.pushState({},'','/c/aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'));
    await page.waitForTimeout(3500);
    assert.deepEqual(await page.evaluate(()=>window.__sent),[]);
    const status=await page.locator('#chatdesk-auto-continue-controls')
      .evaluate(host=>host.shadowRoot.getElementById('short').textContent);
    assert.equal(status,'Off');
  }finally{await browser.close();}
});

test('SPA switching loads independent settings for each conversation',async()=>{
  const {browser,page}=await fixture({maxSends:1,delaySeconds:60});
  const b='/c/bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
  try{
    await page.evaluate(async path=>{
      await window.ContinueConversationSettings.save(browser.storage.local,path,{
        enabled:true,message:'Continue conversation B',maxSends:3,delaySeconds:60
      });
      history.pushState({},'',path);
    },b);
    await waitFor(page,()=>document.querySelector('#chatdesk-auto-continue-controls')
      ?.shadowRoot?.getElementById('message')?.value==='Continue conversation B',12000);
    await page.evaluate(()=>history.pushState({},'','/c/12345678-1234-1234-1234-123456789abc'));
    await waitFor(page,()=>document.querySelector('#chatdesk-auto-continue-controls')
      ?.shadowRoot?.getElementById('message')?.value==='ادامه بده',12000);
    assert.equal(await page.evaluate(()=>window.__sent.length),0,
      'Neither job sends before its configured delay');
  }finally{await browser.close();}
});

test('telemetry heartbeat persists even when the assistant is still generating',async()=>{
  const {browser,page}=await fixture({maxSends:1,initiallyGenerating:true});
  try{
    await waitFor(page,()=>window.__autoState.logs.some(x=>x.reason==='heartbeat'),16000);
    const entries=await page.evaluate(()=>window.__autoState.logs.filter(x=>x.reason==='heartbeat'));
    assert.ok(entries.length>=1);
    assert.equal(typeof entries[0].generating,'boolean');
  }finally{await browser.close();}
});
test('interrupted response releases Stop and submits one continuation',async()=>{
  const {browser,page}=await fixture({interrupted:true,maxSends:1});
  try{
    assert.equal(await page.locator('#stale-stop').count(),1);
    await waitFor(page,()=>window.__sent.length===1,35000);
    assert.equal(await page.locator('#stale-stop').count(),0);
    assert.deepEqual(await page.evaluate(()=>window.__sent),['ادامه بده']);
    await page.waitForTimeout(1200);
    assert.equal(await page.evaluate(()=>window.__sent.length),1);
    const logs=await page.evaluate(()=>window.__autoState.logs);
    assert.equal(logs.filter(x=>x.reason==='interruption-stop-clicked').length,1);
  }finally{await browser.close();}
});
test('stale in-progress marker after Stop disappears still allows visible Send',async()=>{
  const {browser,page}=await fixture({interrupted:true,stuckProgressAfterStop:true,maxSends:1});
  try{
    await waitFor(page,()=>window.__sent.length===1,35000);
    assert.equal(await page.locator('#stale-stop').count(),0);
    assert.deepEqual(await page.evaluate(()=>window.__sent),['ادامه بده']);
    const logs=await page.evaluate(()=>window.__autoState.logs);
    assert.equal(logs.filter(x=>x.reason==='interruption-stop-clicked').length,1);
  }finally{await browser.close();}
});
test('durable receipt prevents resending the same assistant on a freshly loaded tab',async()=>{
  const receipt={
    conversation:'/c/12345678-1234-1234-1234-123456789abc',
    assistantKey:'initial:assistant',runId:'legacy',sends:1,at:Date.now()
  };
  const {browser,page}=await fixture({maxSends:0,initialReceipt:receipt});
  try{
    await page.waitForTimeout(6000);
    assert.deepEqual(await page.evaluate(()=>window.__sent),[]);
    await page.evaluate(()=>{
      const wrapper=document.createElement('div');
      wrapper.setAttribute('data-talvt-turn-state','complete');
      const answer=document.createElement('div');
      answer.setAttribute('data-chatgpt-search-unit-key','next:assistant');
      answer.textContent='A different completed response';
      wrapper.appendChild(answer);
      document.getElementById('transcript').appendChild(wrapper);
    });
    await waitFor(page,()=>window.__sent.length===1,16000);
    assert.deepEqual(await page.evaluate(()=>window.__sent),['ادامه بده']);
  }finally{await browser.close();}
});

test('max follow-up count remains enforced after reload from durable receipt',async()=>{
  const receipt={
    conversation:'/c/12345678-1234-1234-1234-123456789abc',
    assistantKey:'prior:assistant',runId:'legacy',sends:1,at:Date.now()
  };
  const {browser,page}=await fixture({maxSends:1,initialReceipt:receipt});
  try{
    await page.waitForTimeout(7500);
    assert.equal(await page.evaluate(()=>window.__sent.length),0);
  }finally{await browser.close();}
});

test('two open tabs for one chat elect only one automatic sender',async()=>{
  const {browser,page,context}=await fixture({maxSends:2});
  try{
    const second=await context.newPage();
    await second.goto(conversation);
    for(const file of ['watchdog-core.js','conversation-settings.js','trace.js','recovery-policy.js','storage.js','in-page-ui.js','content.js'])
      await second.addScriptTag({path:path.join(dir,file)});
    await waitFor(page,()=>window.__sent.length===2,30000);
    await second.waitForTimeout(2500);
    assert.equal(await second.evaluate(()=>window.__sent.length),0);
    const status=await second.locator('#chatdesk-auto-continue-controls')
      .evaluate(host=>host.shadowRoot.getElementById('runtime').textContent);
    assert.match(status,/Another ChatGPT tab owns Auto-Continue/);
  }finally{await browser.close();}
});
test('a historical Retry error does not block a newly completed assistant turn',async()=>{
  const {browser,page}=await fixture({oldError:true,maxSends:1});
  try{
    assert.equal(await page.locator('#old-retry').count(),1);
    await waitFor(page,()=>window.__sent.length===1,21000);
    assert.deepEqual(await page.evaluate(()=>window.__sent),['ادامه بده']);
    assert.equal(await page.evaluate(()=>window.__oldRetried),0);
  }finally{await browser.close();}
});
test('ChatGPT maximum-conversation notice blocks automatic continuation',async()=>{
  const {browser,page}=await fixture({maxed:true,maxSends:1});
  try{
    await waitFor(page,()=>document.querySelector('#chatdesk-auto-continue-controls')
      ?.shadowRoot?.getElementById('runtime')?.textContent
      ?.includes('maximum length'),12000);
    await page.waitForTimeout(3000);
    assert.equal(await page.evaluate(()=>window.__sent.length),0);
    const obs=await page.evaluate(()=>window.ContinueWatchdog.observe(document,window));
    assert.equal(obs.conversationMaxed,true);
  }finally{await browser.close();}
});
test('uc conversation URL shares the same configuration and can submit',async()=>{
  const {browser,page}=await fixture({urlVariant:'https://chatgpt.com/uc/12345678-1234-1234-1234-123456789abc',maxSends:1});
  try{
    await waitFor(page,()=>window.__sent.length===1,16000);
    assert.equal(await page.evaluate(()=>window.ContinueConversationSettings.pathFrom(location.href)),
      '/c/12345678-1234-1234-1234-123456789abc');
  }finally{await browser.close();}
});
async function advanceIncidentClock(page,total){
 await page.evaluate(ms=>{
   localStorage.setItem('__timeOffset',String(ms));
   window.dispatchEvent(new Event('focus'));
 },total);
}
test('incident interruption reloads, stops once and continues with stale in-progress marker',async()=>{
 const {browser,page}=await fixture({interrupted:true,stuckProgressAfterStop:true,maxSends:1,enableIncident:true});
 try{
  await waitFor(page,()=>window.__autoState['autoContinue:conversation:'+location.pathname+':incident']?.phase==='watch',20000);
  await page.evaluate(()=>{
    const rawNow=Date.now.bind(Date);
    Date.now=()=>rawNow()+Number(localStorage.getItem('__timeOffset')||0);
  });
  await advanceIncidentClock(page,90000);
  await waitFor(page,()=>Number(localStorage.getItem('__fixtureLoads')||0)===2,30000);
  await advanceIncidentClock(page,180000);
  await waitFor(page,()=>!document.getElementById('stale-stop'),30000);
  await advanceIncidentClock(page,270000);
  await waitFor(page,()=>window.__sent.length===1,30000);
  assert.deepEqual(await page.evaluate(()=>window.__sent),['ادامه بده']);
  assert.equal(await page.evaluate(()=>window.__loads),2);
 }finally{await browser.close();}
});
test('first-party Retry for a timeout fires before any refresh, then continues once',async()=>{
 const {browser,page}=await fixture({
  error:true,timeoutError:true,staleInProgressNoStop:true,maxSends:1,enableIncident:true
 });
 try{
  await waitFor(page,()=>window.__autoState[
   'autoContinue:conversation:'+location.pathname+':incident']?.phase==='watch',18000);
  await waitFor(page,()=>window.__retried===1,24000);
  assert.equal(await page.evaluate(()=>window.__loads),1,'do not reload before the Retry button');
  assert.equal(await page.locator('#delivery-error').count(),0);
  await waitFor(page,()=>window.__sent.length===1,26000);
  assert.deepEqual(await page.evaluate(()=>window.__sent),['ادامه بده']);
  const events=await page.evaluate(async()=>(
   await window.AutoContinueTrace.readAll(browser.storage.local)).events);
  assert.equal(events.filter(e=>e.event==='incident-retry-clicked').length,1);
  assert.equal(events.some(e=>e.event==='incident-reload'),false);
 }finally{await browser.close();}
});
test('controlled composer remount and delayed Send enablement still sends once',async()=>{
  const {browser,page}=await fixture({
    remountEditor:true,remountSend:true,delayedSend:true,maxSends:1
  });
  try{
    await waitFor(page,()=>window.__sent.length===1,21000);
    assert.deepEqual(await page.evaluate(()=>window.__sent),['ادامه بده']);
    await page.waitForTimeout(1800);
    assert.equal(await page.evaluate(()=>window.__sent.length),1);
    const events=await page.evaluate(async()=>(
      await window.AutoContinueTrace.readAll(browser.storage.local)).events);
    assert.equal(events.filter(e=>e.event==='send-clicked').length,1);
  }finally{await browser.close();}
});
test('empty replacement editor is repaired without duplicating text or sends',async()=>{
  const {browser,page}=await fixture({
    remountEditor:true,remountEmptyEditor:true,delayedSend:true,maxSends:1
  });
  try{
    await waitFor(page,()=>window.__sent.length===1,21000);
    assert.deepEqual(await page.evaluate(()=>window.__sent),['ادامه بده']);
    await page.waitForTimeout(1800);
    assert.equal(await page.evaluate(()=>window.__sent.length),1);
  }finally{await browser.close();}
});
test('a click that sends then throws must never be resent',async()=>{
 const {browser,page}=await fixture({maxSends:1,delaySeconds:3});
 try{
  await page.evaluate(()=>{
   const btn=document.getElementById('send');
   btn.click=function(){
    HTMLElement.prototype.click.call(this);
    throw Error('failure after first-party click dispatched');
   };
  });
  await waitFor(page,()=>window.__sent.length===1,22000);
  await waitFor(page,async()=>{
   const events=(await window.AutoContinueTrace.readAll(browser.storage.local)).events;
   return events.some(e=>e.event==='send-exception'&&e.phase==='after-click');
  },16000);
  await page.waitForTimeout(5000);
  assert.deepEqual(await page.evaluate(()=>window.__sent),['ادامه بده']);
  const detail=await page.evaluate(async()=>({
   events:(await window.AutoContinueTrace.readAll(browser.storage.local)).events,
   receipt:window.__autoState['autoContinue:conversation:/c/12345678-1234-1234-1234-123456789abc:receipt']
  }));
  assert.equal(detail.events.filter(e=>e.event==='send-prepare').length,1);
  assert.ok(detail.receipt?.assistantKey);
 }finally{await browser.close();}
});
test('rapid SPA navigation cannot let stale Web Lock release cancel new owner',async()=>{
 const {browser,page}=await fixture({maxSends:1,delaySeconds:60});
 const first='/c/12345678-1234-1234-1234-123456789abc';
 const second='/c/bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
 try{
  await page.evaluate(async path=>{
   await window.ContinueConversationSettings.save(browser.storage.local,path,{
    enabled:true,message:'B continue',maxSends:1,delaySeconds:60
   });
  },second);
  await waitFor(page,async()=>{
   const events=(await window.AutoContinueTrace.readAll(browser.storage.local)).events;
   return events.some(e=>e.event==='leader-acquired');
  },18000);
  for(let i=0;i<5;i++){
   await page.evaluate(path=>history.pushState({},'',path),second);
   await page.waitForTimeout(450);
   await page.evaluate(path=>history.pushState({},'',path),first);
   await page.waitForTimeout(450);
  }
  await waitFor(page,()=>document.querySelector('#chatdesk-auto-continue-controls')
   ?.shadowRoot?.getElementById('runtime')?.textContent
   ?.includes('Next follow-up in'),18000);
  await waitFor(page,async()=>{
   const traces=(await window.AutoContinueTrace.readAll(browser.storage.local)).events;
   return traces.filter(e=>e.event==='leader-acquired').length>=2;
  },18000);
  const traces=await page.evaluate(async()=>(
   await window.AutoContinueTrace.readAll(browser.storage.local)).events);
  assert.equal(traces.some(e=>e.event==='send-clicked'),false);
 }finally{await browser.close();}
});
test('incident reload is deferred if a manual draft appears while persisting',async()=>{
 const {browser,page}=await fixture({error:true,maxSends:1,enableIncident:true});
 const key='autoContinue:conversation:/c/12345678-1234-1234-1234-123456789abc:incident';
 try{
  await waitFor(page,()=>window.__autoState[
   'autoContinue:conversation:/c/12345678-1234-1234-1234-123456789abc:incident'
  ]?.phase==='watch',19000);
  await page.evaluate(()=>{
   const store=window.browser.storage.local;
   const original=store.set.bind(store);
   window.__sabotagedReload=false;
   store.set=async values=>{
    const hasReload=Object.entries(values).some(([k,v])=>
     k.endsWith(':incident')&&v?.phase==='reloaded');
    await original(values);
    if(hasReload&&!window.__sabotagedReload){
     window.__sabotagedReload=true;
     const ed=document.getElementById('prompt-textarea');
     ed.textContent='Manual draft';
     ed.dispatchEvent(new InputEvent('input',{bubbles:true}));
    }
   };
   const rawNow=Date.now.bind(Date);
   Date.now=()=>rawNow()+Number(localStorage.getItem('__timeOffset')||0);
  });
  await advanceIncidentClock(page,90000);
  await waitFor(page,()=>window.__sabotagedReload,20000);
  await waitFor(page,()=>window.__autoState[
   'autoContinue:conversation:/c/12345678-1234-1234-1234-123456789abc:incident'
  ]?.phase==='watch',16000);
  assert.equal(await page.evaluate(()=>window.__loads),1);
  assert.equal(await page.locator('#prompt-textarea').innerText(),'Manual draft');
  assert.equal(await page.evaluate(()=>window.__sent.length),0);
 }finally{await browser.close();}
});
test('historical in_progress marker cannot block a stable current answer',async()=>{
 const {browser,page}=await fixture({initiallyGenerating:true,maxSends:1});
 try{
  await page.evaluate(()=>{
   const old=document.createElement('div');
   old.setAttribute('data-talvt-turn-state','in_progress');
   const oldMsg=document.createElement('div');
   oldMsg.setAttribute('data-chatgpt-search-unit-key','historical:assistant');
   oldMsg.textContent='Old unfinished turn';
   old.appendChild(oldMsg);
   document.getElementById('transcript').prepend(old);
   document.getElementById('stale-stop').remove();
   document.getElementById('assistant-wrapper')
    .removeAttribute('data-talvt-turn-state');
  });
  await waitFor(page,()=>window.__sent.length===1,26000);
  assert.deepEqual(await page.evaluate(()=>window.__sent),['ادامه بده']);
 }finally{await browser.close();}
});
test('append draft mode preserves original text and submits continuation once',async()=>{
 const {browser,page}=await fixture({initialDraft:'A user draft',draftMode:'append',maxSends:1});
 try{
  await waitFor(page,()=>window.__sent.length===1,26000);
  const sent=(await page.evaluate(()=>window.__sent))[0];
  assert.equal(sent.replace(/\s+/g,' ').trim(),'A user draft ادامه بده');
  assert.equal((sent.match(/ادامه بده/g)||[]).length,1);
  await page.waitForTimeout(1600);
  assert.equal(await page.evaluate(()=>window.__sent.length),1);
 }finally{await browser.close();}
});
test('replace draft mode clears old text and submits only continuation once',async()=>{
 const {browser,page}=await fixture({initialDraft:'Do not send this draft',draftMode:'replace',maxSends:1});
 try{
  await waitFor(page,()=>window.__sent.length===1,26000);
  assert.deepEqual(await page.evaluate(()=>window.__sent),['ادامه بده']);
  await page.waitForTimeout(1400);
  assert.equal(await page.evaluate(()=>window.__sent.length),1);
 }finally{await browser.close();}
});
test('append draft mode does not add continuation twice after a prepared draft',async()=>{
 const {browser,page}=await fixture({
  initialDraft:'A user draft\n\nادامه بده',draftMode:'append',maxSends:1
 });
 try{
  await waitFor(page,()=>window.__sent.length===1,26000);
  const sent=(await page.evaluate(()=>window.__sent))[0];
  assert.equal(sent.replace(/\s+/g,' ').trim(),'A user draft ادامه بده');
  assert.equal((sent.match(/ادامه بده/g)||[]).length,1);
 }finally{await browser.close();}
});
test('preserve draft mode pauses rather than sending a user draft',async()=>{
 const {browser,page}=await fixture({initialDraft:'A private draft',draftMode:'preserve',maxSends:1});
 try{
  await page.waitForTimeout(3700);
  assert.deepEqual(await page.evaluate(()=>window.__sent),[]);
  assert.equal(await page.locator('#prompt-textarea').innerText(),'A private draft');
 }finally{await browser.close();}
});
test('first-party Retry works with a nonempty draft, then appends exactly once',async()=>{
 const {browser,page}=await fixture({
  error:true,timeoutError:true,initialDraft:'Unsent notes',
  draftMode:'append',maxSends:1,enableIncident:true
 });
 try{
  await waitFor(page,()=>window.__retried===1,27000);
  await waitFor(page,()=>window.__sent.length===1,31000);
  const messages=await page.evaluate(()=>window.__sent);
  assert.equal(messages.length,1);
  assert.match(messages[0],/^Unsent notes\s+ادامه بده$/);
  assert.equal((messages[0].match(/ادامه بده/g)||[]).length,1);
  assert.equal(await page.evaluate(()=>window.__loads),1);
 }finally{await browser.close();}
});
test('save finishing after SPA navigation cannot re-enable automation for the new chat',async()=>{
 const {browser,page}=await fixture({maxSends:1,delaySeconds:60});
 const other='/c/bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
 const old='/c/12345678-1234-1234-1234-123456789abc';
 try{
  await page.evaluate(()=>{
   const storage=browser.storage.local;
   const original=storage.set.bind(storage);
   window.__pausedSave=false;
   window.__releaseSave=()=>{};
   storage.set=async values=>{
    if(values['autoContinue:conversation:/c/12345678-1234-1234-1234-123456789abc']?.message==='Saved only for old chat' && !window.__pausedSave){
     window.__pausedSave=true;
     await new Promise(resolve=>{window.__releaseSave=resolve;});
    }
    return original(values);
   };
   const host=document.getElementById('chatdesk-auto-continue-controls');
   const ui=host.shadowRoot;
   ui.getElementById('launcher').click();
   const message=ui.getElementById('message');
   message.value='Saved only for old chat';
   message.dispatchEvent(new Event('input',{bubbles:true}));
   ui.getElementById('save').click();
  });
  await waitFor(page,()=>window.__pausedSave===true,12000);
  await page.evaluate(path=>history.pushState({},'',path),other);
  await waitFor(page,()=>{
   const host=document.getElementById('chatdesk-auto-continue-controls');
   return host?.shadowRoot.getElementById('short')?.textContent==='Off';
  },14000);
  await page.evaluate(()=>window.__releaseSave());
  await page.waitForTimeout(2300);
  const actual=await page.evaluate(async({other,old})=>{
   const oldConfig=(await browser.storage.local.get({
    ['autoContinue:conversation:'+old]:null
   }))['autoContinue:conversation:'+old];
   const newConfig=(await browser.storage.local.get({
    ['autoContinue:conversation:'+other]:null
   }))['autoContinue:conversation:'+other];
   const host=document.getElementById('chatdesk-auto-continue-controls');
   return {oldConfig,newConfig,short:host.shadowRoot.getElementById('short').textContent};
  },{other,old});
  assert.equal(actual.oldConfig?.message,'Saved only for old chat');
  assert.equal(actual.newConfig?.enabled??false,false);
  assert.equal(actual.short,'Off','late old-chat save must not re-arm the new chat');
  assert.deepEqual(await page.evaluate(()=>window.__sent),[]);
 }finally{await browser.close();}
});
test('stalled old-chat Web Lock request cannot starve or revoke the new chat',async()=>{
 const {browser,page}=await fixture({maxSends:1,delaySeconds:60,delayInitialWebLock:true});
 const other='/c/bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
 try{
  await waitFor(page,()=>window.__heldLockRequest===true,12000);
  await page.evaluate(async path=>{
    await browser.storage.local.set({
     ['autoContinue:conversation:'+path]:{
      enabled:true,message:'continue next',delaySeconds:60,maxSends:1,
      autoContinueRunId:'test-second-chat',draftMode:'preserve'
     }
    });
    history.pushState({},'',path);
  },other);
  await waitFor(page,async()=>{
   const traces=(await window.AutoContinueTrace.readAll(browser.storage.local)).events;
   return traces.some(event=>event.event==='leader-acquired'&&event.chat==='bbbbbbbb');
  },17000);
  await page.evaluate(()=>window.__releaseOldLock());
  await page.waitForTimeout(3000);
  const events=await page.evaluate(async()=>
   (await window.AutoContinueTrace.readAll(browser.storage.local)).events);
  const acquired=events.filter(event=>
   event.event==='leader-acquired'&&event.chat==='bbbbbbbb');
  const released=events.filter(event=>
   event.event==='leader-released'&&event.chat==='bbbbbbbb');
  assert.ok(acquired.length>=1);
  assert.equal(released.length,0,'old request must not release the new owner');
  assert.deepEqual(await page.evaluate(()=>window.__sent),[]);
 }finally{await browser.close();}
});
test('synchronous Web Locks failure recovers without a permanent pending state',async()=>{
 const {browser,page}=await fixture({
  maxSends:1,delaySeconds:60,throwFirstWebLock:true
 });
 try{
  await waitFor(page,()=>window.__lockThrewOnce===true,12000);
  await waitFor(page,()=>{
   const entries=Object.entries(window.__autoState)
    .filter(([key,value])=>key.startsWith('autoContinue:trace:') &&
      Array.isArray(value?.events));
   return entries.some(([,value])=>value.events.some(e=>
    e.event==='leader-acquired'&&e.chat==='12345678'));
  },20000);
  const events=await page.evaluate(async()=>(
   await window.AutoContinueTrace.readAll(browser.storage.local)).events);
  assert.ok(events.some(e=>e.event==='leader-error'));
  assert.ok(events.some(e=>e.event==='leader-acquired'));
  assert.deepEqual(await page.evaluate(()=>window.__sent),[]);
 }finally{await browser.close();}
});

test('normalizes paragraph breaks in the browser without losing or repeating Send',async()=>{
 const {browser,page}=await fixture({
  initialDraft:'A user draft',draftMode:'append',maxSends:1,normalizeInsertedBreaks:true
 });
 try{
  await waitFor(page,()=>window.__sent.length===1,29000);
  const sent=(await page.evaluate(()=>window.__sent))[0];
  assert.match(sent,/^A user draft\s+ادامه بده$/);
  assert.equal((sent.match(/ادامه بده/g)||[]).length,1);
  const traces=await page.evaluate(()=>window.AutoContinueTrace.readAll(browser.storage.local));
  assert.ok(traces.events.some(e=>e.event==='composer-break-normalized'));
  assert.ok(!traces.events.some(e=>e.event==='send-not-clicked'));
  await page.waitForTimeout(1600);
  assert.equal(await page.evaluate(()=>window.__sent.length),1);
 }finally{await browser.close();}
});

test('preserve mode retries an extension-owned prepared draft when Send becomes available',async()=>{
 const {browser,page}=await fixture({draftMode:'preserve',maxSends:1,holdSendMs:10200});
 try{
  await waitFor(page,async()=>{
    const events=(await window.AutoContinueTrace.readAll(browser.storage.local)).events;
    return events.some(e=>e.event==='send-not-clicked'&&
      e.reason==='send-button-disabled');
  },25000);
  assert.equal(await page.evaluate(()=>window.__sent.length),0);
  assert.equal((await page.locator('#prompt-textarea').innerText()).trim(),'ادامه بده');
  await waitFor(page,()=>window.__sent.length===1,38000);
  const events=await page.evaluate(async()=>
    (await window.AutoContinueTrace.readAll(browser.storage.local)).events);
  assert.equal(events.filter(e=>e.event==='send-clicked').length,1);
  assert.equal(events.filter(e=>e.event==='send-not-clicked').length,1);
  assert.deepEqual(await page.evaluate(()=>window.__sent),['ادامه بده']);
 }finally{await browser.close();}
});

test('human edit invalidates prepared draft and preserve mode never sends it',async()=>{
 const {browser,page}=await fixture({draftMode:'preserve',maxSends:1,holdSendMs:11000});
 try{
  await waitFor(page,()=>document.getElementById('prompt-textarea').innerText.trim()==='ادامه بده',17000);
  await page.locator('#prompt-textarea').fill('My private draft');
  await waitFor(page,async()=>{
    const events=(await window.AutoContinueTrace.readAll(browser.storage.local)).events;
    return events.some(e=>e.event==='prepared-draft-invalidated');
  },10000);
  await page.waitForTimeout(12000);
  assert.deepEqual(await page.evaluate(()=>window.__sent),[]);
  assert.equal((await page.locator('#prompt-textarea').innerText()).trim(),'My private draft');
 }finally{await browser.close();}
});
test('three large multiline follow-ups survive scrollable composer and external Send',async()=>{
 const message=Array.from({length:220},(_,i)=>'Line '+i+' | '+('متن ادامه‌دار and exact text '.repeat(5)).trim()).join('\n');
 assert.ok(message.length>12000);
 const {browser,page}=await fixture({message,scrollComposer:true,maxSends:3});
 try{
  await waitFor(page,()=>window.__sent.length===3,48000);
  assert.deepEqual(await page.evaluate(()=>window.__sent),[message,message,message]);
  assert.equal(await page.locator('[data-chatgpt-search-unit-key$=":user"]').count(),3);
  assert.equal(await page.evaluate(()=>window.__loads),1);
 }finally{await browser.close();}
});
test('pre-click exception rolls back receipt and retries the same completed response',async()=>{
 const {browser,page}=await fixture({throwBeforeClick:true,maxSends:1});
 try{
  await waitFor(page,()=>window.__focusThrew===true,18000);
  await waitFor(page,()=>window.__sent.length===1,42000);
  assert.deepEqual(await page.evaluate(()=>window.__sent),['ادامه بده']);
 }finally{await browser.close();}
});
test('conversation rollover waits for the official button, seeds new ID and resumes twice',async()=>{
 const message='Keep working on the current task';
 const {browser,page}=await fixture({maxed:true,rolloverTest:true,rolloverLimit:2,maxSends:4,message});
 try{
  await waitFor(page,()=>window.__sent.length===4,60000);
  const out=await page.evaluate(()=>{
   const keys=window.__newChatIds;
   const prefix='autoContinue:conversation:';
   const old='/c/12345678-1234-1234-1234-123456789abc';
   return {sent:window.__sent,clicks:window.__rolloverClicks,ids:keys,
    firstClickAt:window.__firstClickAt,firstLimitAt:window.__firstLimitAt,
    old:window.__autoState[prefix+old],
    configs:keys.map(k=>window.__autoState[prefix+k]),
    receipt:window.__autoState[prefix+keys.at(-1)+':receipt'],
    pending:window.__autoState['autoContinue:rollover:tab:42']};
  });
  assert.equal(out.clicks,2);
  assert.ok(out.firstClickAt-out.firstLimitAt>=3500);
  assert.equal(out.ids.length,2);
  assert.match(out.sent[0],/AutoContinue handoff/);
  assert.match(out.sent[0],/Previous answer/);
  assert.ok(out.sent[0].endsWith(message));
  assert.equal(out.sent[1],message);
  assert.match(out.sent[2],/AutoContinue handoff/);
  assert.ok(out.sent[2].endsWith(message));
  assert.equal(out.sent[3],message);
  assert.equal(out.old.enabled,false);
  assert.equal(out.configs[0].enabled,false);
  assert.equal(out.configs[1].enabled,true);
  assert.equal(out.configs[1].message,message);
  assert.equal(out.configs[1].maxSends,4);
  assert.equal(out.receipt.sends,4);
  assert.equal(out.pending,null);
  await page.waitForTimeout(4000);
  assert.equal(await page.evaluate(()=>window.__sent.length),4);
 }finally{await browser.close();}
});
test('explicit rejection and full page navigation recover using the tab handoff',async()=>{
 const message='Continue after rejected delivery';
 const {browser,page}=await fixture({rolloverTest:true,rolloverReject:true,rolloverReload:true,maxSends:2,message});
 try{
  await waitFor(page,()=>window.__sent?.length===2,60000);
  const out=await page.evaluate(()=>{
   const id=window.__newChatIds.at(-1),prefix='autoContinue:conversation:';
   return {sent:window.__sent,clicks:window.__rolloverClicks,loads:window.__loads,
    old:window.__autoState[prefix+'/c/12345678-1234-1234-1234-123456789abc'],
    config:window.__autoState[prefix+id],receipt:window.__autoState[prefix+id+':receipt'],
    pending:window.__autoState['autoContinue:rollover:tab:42']};
  });
  assert.equal(out.clicks,1);
  assert.equal(out.loads,2);
  assert.equal(out.old.enabled,false);
  assert.equal(out.config.enabled,true);
  assert.equal(out.config.message,message);
  assert.equal(out.receipt.sends,2);
  assert.equal(out.pending,null);
  assert.match(out.sent[0],/AutoContinue handoff/);
  assert.ok(out.sent[0].endsWith(message));
  assert.equal(out.sent[1],message);
  await page.waitForTimeout(3000);
  assert.equal(await page.evaluate(()=>window.__sent.length),2);
 }finally{await browser.close();}
});
test('new ID is automatically enabled before a virtualized seed reply arrives, including default Off record',async()=>{
 const message='Keep implementing the task';
 const {browser,page}=await fixture({maxed:true,rolloverTest:true,rolloverLimit:2,maxSends:0,
  message,rolloverHiddenUser:true,rolloverDefaultOff:true,rolloverAnswerDelay:10000});
 try{
  await waitFor(page,()=>window.__newChatIds.length===1,25000);
  await waitFor(page,()=>{
   const id=window.__newChatIds[0],job=window.__autoState['autoContinue:rollover:tab:42'];
   return location.pathname===id&&window.__autoState['autoContinue:conversation:'+id]?.enabled===true&&job?.phase==='bound';
  },8000);
  assert.equal(await page.evaluate(()=>window.__sent.length),1);
  assert.equal(await page.locator('[data-chatgpt-search-unit-key$=":user"]').count(),0);
  await waitFor(page,()=>document.querySelector('#chatdesk-auto-continue-controls')?.shadowRoot?.getElementById('short')?.textContent==='On',4000);
  assert.equal(await page.evaluate(()=>window.__sent.length),1);
  await waitFor(page,()=>window.__sent.length>=4,65000);
  const out=await page.evaluate(()=>{
   const ids=window.__newChatIds,prefix='autoContinue:conversation:';
   return {ids,config:ids.map(id=>window.__autoState[prefix+id]),sent:window.__sent.slice(0,4),
    receipt:window.__autoState[prefix+ids.at(-1)+':receipt'],pending:window.__autoState['autoContinue:rollover:tab:42']};
  });
  assert.equal(out.ids.length,2);
  assert.equal(out.config[0].enabled,false);
  assert.equal(out.config[1].enabled,true);
  assert.equal(out.config[1].message,message);
  assert.equal(out.config[1].maxSends,0);
  assert.equal(out.sent[1],message);
  assert.equal(out.sent[3],message);
  assert.equal(out.pending,null);
  assert.ok(out.receipt.sends>=4);
 }finally{await browser.close();}
});