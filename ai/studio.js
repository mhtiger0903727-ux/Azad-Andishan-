const $=id=>document.getElementById(id);
const base='https://ouqojodxcipwfmdywmsb.supabase.co';
const key='sb_publishable_Ne_99-zqSB9ln1k3XRfbvA_WyxZPhKK';
const endpoint=base+'/functions/v1/azad-ai';
const titles={auto:'انتخاب خودکار ابزار',audio:'تنظیم فایل صوتی',chat:'گفتگو و تحلیل',search:'جستجوی هوشمند',knowledge:'موتور دانش اختصاصی',image:'ساخت تصویر',video:'ساخت ویدیو',music:'ساخت ترانه'};
let mode='chat',client=null,authorized=false,engines={},pending=null,running=false,blobUrl=null,memoryOffset=0,memoryNext=null,knowledgeOffset=0,knowledgeNext=null;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function message(s){$('resultStatus').textContent=s;}
function authMessage(s){$('authStatus').textContent=s;}
function safeUrl(s){try{const u=new URL(s);return u.protocol==='https:'&&!u.username&&!u.password?u.href:null;}catch{return null;}}
function node(tag,text){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n;}
function clearOutput(){if(blobUrl){URL.revokeObjectURL(blobUrl);blobUrl=null;}$('result').replaceChildren();}
function selectMode(next){
  mode=next;
  for(const b of document.querySelectorAll('[data-mode]'))b.setAttribute('aria-pressed',String(b.dataset.mode===mode));
  $('localSearchPane').hidden=mode!=='search';
  $('numberPane').hidden=mode!=='numbers';$('remotePane').hidden=mode==='audio'||mode==='numbers';$('audioPane').hidden=mode!=='audio';
  $('modeTitle').textContent=titles[mode]||'';
  $('chatOptions').hidden=mode!=='chat';$('imageOptions').hidden=mode!=='image';$('videoOptions').hidden=mode!=='video';$('musicOptions').hidden=mode!=='music';
  $('promptLabel').textContent=mode==='music'?'سبک، احساس، سازها و ویژگی‌های صدا':mode==='video'?'شرح صحنه و حرکت':mode==='image'?'شرح تصویر':'درخواست شما';
  updateAvailability();
}
function modeAvailable(){return mode==='auto'?engines.self?.planner===true:mode==='knowledge'?engines.self?.knowledge===true:engines.self?.modes?.includes(mode);}
function updateAvailability(){
  const info=engines.self,available=modeAvailable();
  $('generate').textContent=mode==='auto'?'تشخیص ابزار':mode==='knowledge'?'جست‌وجو در منابع':'ارسال درخواست';
  $('engineTitle').textContent=mode==='knowledge'?'نمایه منابع بررسی‌شده':'مدل اختصاصی آزاد اندیشان (آموزش از صفر)';
  $('engineNote').textContent=mode==='knowledge'?'نتیجه شامل نقل مستقیم از متن ثبت‌شده است؛ پاسخ تولیدشده یا تأیید مستقل صحت منبع نیست.':'پردازش پس از آموزش و تأیید مدل اختصاصی، فقط روی سرور خودمان و با مجوز مدیریت انجام می‌شود.';
  $('duration').max=String(info?.maxVideoSeconds||15);
  if(Number($('duration').value)>Number($('duration').max))$('duration').value=$('duration').max;
  $('durationHint').textContent='مدت قابل اجرا به مدل نصب‌شده و توان سخت‌افزار اختصاصی بستگی دارد.';
  $('prompt').maxLength=mode==='knowledge'?1000:mode==='music'?($('lyrics').value.trim()?1024:2000):8000;
  $('engineHint').textContent=available?(authorized?(mode==='auto'?'ابزار مناسب پیشنهاد می‌شود؛ هیچ کاری بدون تأیید شما اجرا نمی‌شود.':'موتور آماده دریافت درخواست است.'):'برای استفاده از این موتور وارد حساب مالک شوید.'):'این قابلیت هنوز روی موتور اختصاصی فعال نشده است.';
  $('generate').disabled=running||!authorized||!available;$('audioRender').disabled=running;$('localMusic').disabled=running;$('lookupLocal').disabled=running;
  for(const b of document.querySelectorAll('[data-mode]'))b.disabled=running;
  $('numberSubmit').disabled=running;
  $('numberExample').disabled=running||!!($('numberFacts').value||$('numberQuestion').value);
  $('clear').disabled=running;$('logout').disabled=running;$('resume').hidden=!pending||running||!authorized;
  const memoryAvailable=authorized&&info?.memory===true;
  $('memoryPanel').hidden=!memoryAvailable;
  $('memoryChoice').hidden=!(memoryAvailable&&mode==='chat'&&available);
  $('useMemory').disabled=running||$('memoryChoice').hidden;
  for(const id of ['memoryRefresh','memorySave','memoryNote','memoryConfirm'])$(id).disabled=running||!memoryAvailable;
  $('memoryClear').disabled=running||!memoryAvailable||!$('memoryConfirm').checked;
  $('memoryPrev').disabled=running||memoryOffset===0;
  $('memoryNext').disabled=running||memoryNext===null;
  const knowledgeAvailable=authorized&&info?.knowledge===true&&mode==='knowledge';
  $('knowledgePanel').hidden=!knowledgeAvailable;
  for(const id of ['knowledgeRefresh','sourceTitle','sourceUrl','sourceRights','sourceText','sourceConfirm','seedConfirm'])$(id).disabled=running||!knowledgeAvailable;
  $('sourceSave').disabled=running||!knowledgeAvailable||!$('sourceConfirm').checked;
  $('seedAdd').disabled=running||!knowledgeAvailable||!$('seedConfirm').checked;
  $('knowledgePrev').disabled=running||knowledgeOffset===0;
  $('knowledgeNext').disabled=running||knowledgeNext===null;
  for(const id of ['evidenceOperation','evidenceKeyA','evidenceRun'])$(id).disabled=running||!knowledgeAvailable;
  const sum=$('evidenceOperation').value==='sum';
  $('evidenceSecond').hidden=!sum;$('evidenceKeyB').required=sum;$('evidenceKeyB').disabled=running||!knowledgeAvailable||!sum;

}
async function call(body,auth=false){
  const headers={'Content-Type':'application/json','apikey':key};
  if(auth){
    const {data,error}=await client.auth.getSession();
    if(error||!data.session)throw Error('نشست منقضی شده. دوباره وارد شوید.');
    headers.Authorization='Bearer '+data.session.access_token;
  }
  const response=await fetch(endpoint,{method:'POST',headers,body:JSON.stringify(body),cache:'no-store',signal:AbortSignal.timeout(90000)});
  let payload;try{payload=await response.json();}catch{throw Error('پاسخ موتور نامعتبر بود.');}
  if(!response.ok)throw Error(payload.error||'ارتباط با موتور برقرار نشد.');
  return payload;
}
async function status(){
  try{
    const r=await call({action:'status'});engines=r.engines||{};
    const ready=engines.self?.modes?.length>0;
    $('connection').textContent=ready?'موتور اختصاصی پیکربندی شده است · ابزار صوتی محلی فعال است.':'مدل اختصاصی هنوز برای استفاده روی سایت فعال نشده؛ تنظیم صوتی روی دستگاه در دسترس است.';
    if(ready||engines.self?.memory===true||engines.self?.knowledge===true)$('loginForm').hidden=authorized;
  }catch{$('connection').textContent='سرور پردازش در دسترس نیست؛ تنظیم صوتی محلی همچنان فعال است.';}
  updateAvailability();
}
async function sdk(){
  if(!client){
    const mod=await import('../vendor/supabase-2.120.0.js');
    client=mod.createClient(base,key,{auth:{persistSession:false,autoRefreshToken:true,detectSessionInUrl:false}});
  }
  return client;
}
async function authorize(){
  const state=await call({action:'access'},true);
  authorized=state.allowed===true;
  if(!authorized)throw Error('دسترسی مالک تأیید نشد.');
  $('loginForm').hidden=true;$('mfaForm').hidden=true;$('logout').hidden=false;
  authMessage('ورود مالک سایت تأیید شد. نشست فقط تا زمانی که این صفحه باز است فعال می‌ماند.');
  updateAvailability();
}
async function checkMfa(){
  const {data,error}=await client.auth.mfa.getAuthenticatorAssuranceLevel();
  if(error)throw error;
  if(data.nextLevel==='aal2'&&data.currentLevel!=='aal2'){
    const factors=await client.auth.mfa.listFactors();if(factors.error)throw factors.error;
    $('factor').replaceChildren();
    for(const f of factors.data.totp){const o=node('option',f.friendly_name||'رمزساز');o.value=f.id;$('factor').append(o);}
    if(!$('factor').options.length)throw Error('رمزساز فعال پیدا نشد.');
    $('loginForm').hidden=true;$('mfaForm').hidden=false;$('logout').hidden=false;
    authMessage('تأیید دومرحله‌ای لازم است.');return;
  }
  await authorize();
}
$('loginForm').addEventListener('submit',async e=>{
  e.preventDefault();const button=e.currentTarget.querySelector('button');button.disabled=true;
  const password=$('password').value;$('password').value='';$('password').type='password';$('togglePassword').setAttribute('aria-pressed','false');$('togglePassword').textContent='نمایش رمز عبور';
  try{
    const c=await sdk();const {error}=await c.auth.signInWithPassword({email:$('email').value.trim(),password});
    if(error)throw Error('ورود انجام نشد. ایمیل و رمز را بررسی کنید.');
    await checkMfa();
  }catch(err){authorized=false;try{await client?.auth.signOut({scope:'local'});}catch{}authMessage(err.message);$('loginForm').hidden=false;updateAvailability();}
  finally{button.disabled=false;}
});
$('togglePassword').addEventListener('click',()=>{const show=$('password').type==='password';$('password').type=show?'text':'password';$('togglePassword').setAttribute('aria-pressed',String(show));$('togglePassword').textContent=show?'پنهان کردن رمز عبور':'نمایش رمز عبور';});
$('mfaForm').addEventListener('submit',async e=>{
  e.preventDefault();const button=e.currentTarget.querySelector('button');button.disabled=true;
  const code=$('otp').value;$('otp').value='';
  try{const r=await client.auth.mfa.challengeAndVerify({factorId:$('factor').value,code});if(r.error)throw Error('کد تأیید درست نیست.');await authorize();}
  catch(err){authMessage(err.message);}finally{button.disabled=false;}
});
$('logout').addEventListener('click',async()=>{
  authorized=false;pending=null;clearOutput();resetMemory();resetKnowledge();$('prompt').value='';$('mfaForm').hidden=true;$('loginForm').hidden=false;$('logout').hidden=true;
  try{await client?.auth.signOut({scope:'local'});}catch{}
  authMessage('خارج شدید.');updateAvailability();message('هنوز درخواستی ارسال نشده است.');
});
function showResult(r){
  clearOutput();
  if(r.engine==='azad-local-reasoning-v1'&&typeof r.text==='string'&&r.text.trim()){const source=node('p','نتیجهٔ محاسبهٔ قطعی موتور داخلی');source.className='hint';$('result').append(source);}
  if(typeof r.text==='string'&&r.text.trim())$('result').append(node('p',r.text));
  if(Array.isArray(r.sources))for(const item of r.sources){const url=safeUrl(item.url);if(!url)continue;const a=node('a',item.title||url);a.href=url;a.target='_blank';a.rel='noopener noreferrer';$('result').append(a);}
  if(Array.isArray(r.media))for(const file of r.media){
    const url=safeUrl(file.url);if(!url)continue;
    const tag={image:'img',video:'video',audio:'audio'}[file.kind];if(!tag)continue;
    const media=node(tag);media.src=url;media.referrerPolicy='no-referrer';
    if(tag==='img')media.alt='تصویر تولیدشده';else{media.controls=true;media.preload='metadata';}
    const link=node('a','باز کردن / دریافت فایل');link.href=url;link.target='_blank';link.rel='noopener noreferrer';$('result').append(media,link);
  }
  if(r.memory&&typeof r.memory.saved==='boolean'){
    const label='حافظه: '+r.memory.retrieved+' مورد بازیابی شد · '+r.memory.included+' مورد در زمینه اولیه مدل قرار گرفت · '+(r.memory.saved?'گفتگو ذخیره شد.':'گفتگو ذخیره نشد.');
    const line=node('p',label);line.className='hint';$('result').append(line);
  }
  message($('result').children.length?'نتیجه آماده است.':'موتور خروجی قابل نمایش نداد.');
}
function showPlan(r,requestedPrompt){
  clearOutput();
  const names={...titles,calculation:'محاسبه با موتور داخلی',voice_conversion:'تبدیل هویت صدای خواننده',clarify:'نیاز به توضیح بیشتر'};
  const reasons={multiple_intents:'چند ابزار در درخواست دیده شد؛ لطفاً هر کار را جدا بنویسید.',negated_request:'درخواست منفی یا مبهم است؛ هدف را روشن‌تر بنویسید.',unsupported_action:'اجرای دستور یا تغییر فایل‌ها از این مسیر پشتیبانی نمی‌شود.',ambiguous:'توضیح بیشتری بنویسید یا ابزار را مستقیماً انتخاب کنید.'};
  if(!Object.hasOwn(names,r.intent)||r.intent==='auto')throw Error('پیشنهاد موتور نامعتبر است.');
  $('result').append(node('p','ابزار پیشنهادی: '+names[r.intent]));
  if(r.status==='clarify'){message(reasons[r.reason]||'لطفاً درخواست را روشن‌تر بنویسید.');return;}
  if(r.status==='unavailable'){
    message(r.intent==='voice_conversion'?'مدل تبدیل هویت صدای خواننده هنوز آموزش و فعال نشده است.':'ابزار پیشنهادی هنوز برای اجرا پیکربندی نشده است.');
    return;
  }
  const route=r.intent==='calculation'?'chat':r.intent;
  if(r.mode!==route||!r.confirmation_required||!(r.status==='local'&&route==='audio'||r.status==='ready'&&['chat','search','image','video','music'].includes(route)&&engines.self?.modes?.includes(route)))throw Error('ابزار پیشنهادی در دسترس نیست.');
  const button=node('button','باز کردن ابزار پیشنهادی');
  button.type='button';button.className='primary';
  button.addEventListener('click',()=>{
    if(running||!authorized||mode!=='auto'||$('prompt').value.trim()!==requestedPrompt){message('درخواست تغییر کرده است؛ دوباره ابزار را تشخیص دهید.');return;}
    selectMode(route);clearOutput();message('ابزار انتخاب شد. برای اجرا، تنظیمات را بررسی و درخواست را ارسال کنید.');
  });
  $('result').append(button);
  message('پیشنهاد آماده است؛ هیچ پردازش یا ساخت فایلی آغاز نشده است.');
}
async function poll(){
  for(let i=0;i<180;i++){
    await sleep(i===0?1000:5000);
    const r=await call({action:'poll',ticket:pending},true);
    if(r.state==='completed'){pending=null;showResult(r);return;}
    message('در حال پردازش… '+(r.state==='queued'?'در صف':'در حال اجرا'));
  }
  message('پردازش هنوز پایان نیافته؛ وضعیت را دوباره بررسی کنید.');
}
function refreshNumbers(){
  $('numberExample').disabled=running||!!($('numberFacts').value||$('numberQuestion').value);
  if(mode==='numbers'){clearOutput();message('برای بررسی داده‌های جدید، تحلیل را اجرا کن.');}
}
for(const id of ['numberFacts','numberQuestion'])$(id).addEventListener('input',refreshNumbers);
$('numberExample').addEventListener('click',()=>{
  if($('numberFacts').value||$('numberQuestion').value)return;
  $('numberFacts').value='گزارش اول | فروش شنبه | ۱۲۰\nگزارش دوم | فروش یکشنبه | ۹۰';
  $('numberQuestion').value='جمع فروش شنبه و فروش یکشنبه چقدر است؟';
  refreshNumbers();
});
$('numberForm').addEventListener('submit',e=>{
  e.preventDefault();if(running||mode!=='numbers')return;
  clearOutput();
  try{
    const r=AzadReason.run($('numberQuestion').value,$('numberFacts').value);
    message(r.text);
    if(r.formula){const formula=node('strong',r.formula);formula.dir='ltr';$('result').append(formula);}
    if(r.matches.length)$('result').append(node('h3','ردیف‌های مرتبط'));
    for(const m of r.matches)$('result').append(node('p','خط '+m.line+' — '+m.text));
  }catch(err){message(err instanceof ReferenceError?'ابزار تحلیل بارگذاری نشد. صفحه را تازه کن.':err.message);}
  $('resultStatus').scrollIntoView?.({block:'nearest'});
});
$('generateForm').addEventListener('submit',async e=>{
  e.preventDefault();if(running||!authorized||!modeAvailable())return;
  pending=null;running=true;updateAvailability();clearOutput();message('در حال ارسال درخواست…');
  const requestedPrompt=$('prompt').value.trim();
  const p=mode==='auto'?{action:'plan',prompt:requestedPrompt}:mode==='knowledge'?{action:'knowledge',operation:'search',query:requestedPrompt}:{action:'generate',engine:'self',mode,prompt:requestedPrompt,depth:$('depth').value,imageSize:$('imageSize').value,duration:Number($('duration').value),resolution:$('resolution').value,ratio:$('ratio').value,lyrics:$('lyrics').value.trim(),voice:$('voice').value,songDuration:$('songDuration').value?Number($('songDuration').value):null,format:$('format').value};
  if(p.action==='generate'&&mode==='chat'&&!$('memoryChoice').hidden&&$('useMemory').checked){p.memory=true;$('useMemory').checked=false;}
  try{const r=await call(p,true);if(p.action==='plan')showPlan(r,requestedPrompt);else if(p.action==='knowledge')showKnowledge(r);else if(r.state==='completed')showResult(r);else if(r.ticket){pending=r.ticket;await poll();}else throw Error('پاسخ نامعتبر از موتور.');}
  catch(err){message(err.message||'درخواست انجام نشد.');}
  finally{running=false;updateAvailability();}
});
$('resume').addEventListener('click',async()=>{if(!pending||running)return;running=true;updateAvailability();try{await poll();}catch(err){message(err.message);}finally{running=false;updateAvailability();}});
$('clear').addEventListener('click',()=>{clearOutput();pending=null;message('نتیجه پاک شد.');updateAvailability();});
$('tools').addEventListener('click',e=>{const b=e.target.closest('[data-mode]');if(b&&!running)selectMode(b.dataset.mode);});
$('lyrics').addEventListener('input',updateAvailability);
function resetMemory(){
  memoryOffset=0;memoryNext=null;$('useMemory').checked=false;$('memoryConfirm').checked=false;$('memoryNote').value='';
  $('memoryRecords').replaceChildren();$('memoryPaging').hidden=true;$('memoryStatus').textContent='برای مشاهده حافظه، «نمایش / تازه‌سازی» را بزنید.';
}
function memoryMessage(text){$('memoryStatus').textContent=text;}
async function memoryList(offset=0){
  const r=await call({action:'memory',operation:'list',offset},true);
  if(!Array.isArray(r.records))throw Error('پاسخ حافظه نامعتبر است.');
  memoryOffset=offset;memoryNext=r.next_offset;
  $('memoryRecords').replaceChildren();
  for(const entry of r.records){
    const detail=node('details');detail.className='memory-record';
    const title=node('summary',(entry.kind==='note'?'یادداشت: ':'گفتگو: ')+entry.prompt.slice(0,75)+(entry.prompt.length>75?'…':''));
    detail.append(title,node('p',entry.prompt));
    if(entry.kind==='turn')detail.append(node('p','پاسخ: '+entry.response));
    const remove=node('button','حذف این مورد');remove.type='button';remove.className='secondary danger';
    remove.addEventListener('click',()=>memoryOperation(async()=>{
      await call({action:'memory',operation:'delete',id:entry.id},true);await memoryList(0);memoryMessage('این مورد حذف شد.');
    }));
    detail.append(remove);$('memoryRecords').append(detail);
  }
  $('memoryPaging').hidden=memoryOffset===0&&memoryNext===null;
  memoryMessage(r.records.length?'موارد ذخیره‌شده؛ برای دیدن متن کامل، هر مورد را باز کنید.':'حافظه خالی است.');
}
async function memoryOperation(fn){
  if(running||!authorized||engines.self?.memory!==true)return;
  running=true;updateAvailability();
  try{await fn();}catch(err){memoryMessage(err.message||'عملیات حافظه انجام نشد.');}
  finally{running=false;updateAvailability();}
}
$('memoryRefresh').addEventListener('click',()=>memoryOperation(()=>memoryList(0)));
$('memoryPrev').addEventListener('click',()=>memoryOperation(()=>memoryList(Math.max(0,memoryOffset-15))));
$('memoryNext').addEventListener('click',()=>memoryOperation(()=>memoryNext===null?Promise.resolve():memoryList(memoryNext)));
$('memoryNoteForm').addEventListener('submit',e=>{
  e.preventDefault();return memoryOperation(async()=>{
    await call({action:'memory',operation:'note',text:$('memoryNote').value.trim()},true);
    $('memoryNote').value='';await memoryList(0);memoryMessage('یادداشت ذخیره شد.');
  });
});
$('memoryConfirm').addEventListener('change',updateAvailability);
$('memoryClear').addEventListener('click',()=>{
  if(!$('memoryConfirm').checked)return;
  return memoryOperation(async()=>{
    await call({action:'memory',operation:'clear',confirm:true},true);resetMemory();await memoryList(0);memoryMessage('همه موارد حافظه پاک شدند.');
  });
});
function knowledgeMessage(text){$('knowledgeStatus').textContent=text;}
function resetKnowledge(){
  knowledgeOffset=0;knowledgeNext=null;
  for(const id of ['sourceTitle','sourceUrl','sourceRights','sourceText','evidenceKeyA','evidenceKeyB'])$(id).value='';
  $('evidenceOperation').value='verify';
  $('sourceConfirm').checked=false;$('seedConfirm').checked=false;$('knowledgeRecords').replaceChildren();$('knowledgePaging').hidden=true;
  knowledgeMessage('برای دیدن فهرست، «نمایش منابع» را بزنید.');
}
function sourceLink(item){
  const url=safeUrl(item.url);if(!url)throw Error('نشانی منبع معتبر نیست.');
  const link=node('a',item.title);link.href=url;link.target='_blank';link.rel='noopener noreferrer';return link;
}
function showKnowledge(r){
  clearOutput();
  if(!Array.isArray(r.matches)||!['matches','no_match'].includes(r.status))throw Error('پاسخ موتور دانش نامعتبر است.');
  if(r.status==='no_match'){message('در منابع ثبت‌شده، عبارت مرتبطی پیدا نشد. موتور پاسخ ساختگی تولید نکرد.');return;}
  for(const item of r.matches){
    const block=node('article');block.className='evidence';
    block.append(sourceLink(item),node('p',item.excerpt));
    const label=node('p','واژه‌های مشترک: '+item.matched_terms.join('، ')+' · مجوز/اعتبار ثبت‌شده: '+item.rights);label.className='hint';
    block.append(label);$('result').append(block);
  }
  message(r.matches.length+' بخش مرتبط از '+r.source_count+' منبع ثبت‌شده؛ ارتباط واژگانی، صحت پاسخ را تضمین نمی‌کند.');
}
function showEvidence(r){
  clearOutput();
  if(!Array.isArray(r.matches)||!['consistent','combined','conflict','insufficient','too_many'].includes(r.state))throw Error('پاسخ تحلیل نامعتبر است.');
  if(r.state==='consistent'||r.state==='combined'){
    if(!Number.isInteger(r.value))throw Error('عدد پاسخ نامعتبر است.');
    $('result').append(node('p',(r.state==='consistent'?'عدد مشترک منابع: ':'جمع داده‌ها: ')+r.value.toLocaleString('fa-IR')));
    message('نتیجهٔ محاسبه قطعی بر اساس '+r.source_count+' منبع ثبت‌شده؛ اعتبار مستقل منابع یا یکسان بودن واحدها تأیید نشده است.');
  }else if(r.state==='conflict')message('مقادیر متناقض در داده‌های ثبت‌شده پیدا شد؛ نتیجه عددی اعلام نمی‌شود.');
  else if(r.state==='too_many')message('تعداد ادعاهای مرتبط از ظرفیت تحلیل بیشتر است؛ نام داده را محدودتر کنید. نتیجه‌ای اعلام نشد.');
  else message('برای نتیجه‌گیری، داده کافی از دو منبع ثبت‌شده وجود ندارد.');
  r.matches.forEach((item,i)=>{
    const block=node('article');block.className='evidence';
    block.append(node('p','شاهد '+(i+1)),sourceLink(item),node('p',item.excerpt));
    $('result').append(block);
  });
}
$('evidenceOperation').addEventListener('change',updateAvailability);
$('evidenceForm').addEventListener('submit',e=>{
  e.preventDefault();return knowledgeOperation(async()=>{
    const analysis=$('evidenceOperation').value;
    const keys=analysis==='sum'?[$('evidenceKeyA').value.trim(),$('evidenceKeyB').value.trim()]:[$('evidenceKeyA').value.trim()];
    const r=await call({action:'knowledge',operation:'analyze',analysis,keys},true);
    showEvidence(r);knowledgeMessage('تحلیل داده‌های ساختاریافته انجام شد.');
  });
});
async function knowledgeList(offset=0){
  const r=await call({action:'knowledge',operation:'list',offset},true);
  if(!Array.isArray(r.records))throw Error('فهرست منابع نامعتبر است.');
  knowledgeOffset=offset;knowledgeNext=r.next_offset;
  $('knowledgeRecords').replaceChildren();
  for(const item of r.records){
    const detail=node('article');detail.className='memory-record';
    detail.append(sourceLink(item),node('p',item.rights+' · '+item.characters+' نویسه'));
    const view=node('button','متن ثبت‌شده');view.type='button';view.className='secondary';
    view.addEventListener('click',()=>knowledgeOperation(async()=>{
      const r=await call({action:'knowledge',operation:'get',id:item.id},true);
      clearOutput();
      if(!r.record){message('این منبع دیگر در دسترس نیست.');return;}
      $('result').append(sourceLink(r.record),node('p',r.record.body));
      message('متن کامل ذخیره‌شده منبع؛ هش متن تأیید شد.');
    }));
    detail.append(view);
    const remove=node('button','حذف منبع');remove.className='secondary danger';remove.type='button';
    remove.addEventListener('click',()=>knowledgeOperation(async()=>{
      await call({action:'knowledge',operation:'delete',id:item.id},true);clearOutput();message('منبع حذف شد؛ برای نتیجه جدید، دوباره جست‌وجو کنید.');
      await knowledgeList(0);knowledgeMessage('منبع و نمایه آن حذف شد.');
    }));
    detail.append(remove);$('knowledgeRecords').append(detail);
  }
  $('knowledgePaging').hidden=!knowledgeOffset&&knowledgeNext===null;
  knowledgeMessage(r.records.length?'منابع ثبت‌شده':'هنوز منبعی ثبت نشده است.');
}
async function knowledgeOperation(fn){
  if(running||!authorized||engines.self?.knowledge!==true||mode!=='knowledge')return;
  running=true;updateAvailability();
  try{await fn();}catch(err){knowledgeMessage(err.message||'عملیات منابع انجام نشد.');}
  finally{running=false;updateAvailability();}
}
$('knowledgeRefresh').addEventListener('click',()=>knowledgeOperation(()=>knowledgeList(0)));
$('knowledgePrev').addEventListener('click',()=>knowledgeOperation(()=>knowledgeList(Math.max(0,knowledgeOffset-15))));
$('knowledgeNext').addEventListener('click',()=>knowledgeOperation(()=>knowledgeNext===null?Promise.resolve():knowledgeList(knowledgeNext)));
$('sourceConfirm').addEventListener('change',updateAvailability);
$('seedConfirm').addEventListener('change',updateAvailability);
$('knowledgeAddForm').addEventListener('submit',e=>{
  e.preventDefault();if(!$('sourceConfirm').checked)return;
  return knowledgeOperation(async()=>{
    await call({action:'knowledge',operation:'add',title:$('sourceTitle').value.trim(),url:$('sourceUrl').value.trim(),rights:$('sourceRights').value.trim(),body:$('sourceText').value.trim(),confirm:true},true);
    for(const id of ['sourceTitle','sourceUrl','sourceRights','sourceText'])$(id).value='';
    $('sourceConfirm').checked=false;await knowledgeList(0);knowledgeMessage('منبع ثبت و نمایه‌سازی شد.');
  });
});
$('seedAdd').addEventListener('click',()=>{
  if(!$('seedConfirm').checked)return;
  return knowledgeOperation(async()=>{
    const r=await call({action:'knowledge',operation:'seed',confirm:true},true);
    $('seedConfirm').checked=false;await knowledgeList(0);knowledgeMessage(r.added+' منبع افزوده شد؛ '+r.skipped+' مورد تکراری یا خارج از ظرفیت بود.');
  });
});
for(const id of ['speed','gain','bass','treble']){
  const input=$(id);const output=$(id+'Value');input.addEventListener('input',()=>{output.textContent=id==='speed'?Number(input.value).toFixed(2)+'×':input.value+' dB';});
}
function wav(buffer){
  const channels=buffer.numberOfChannels,length=buffer.length,bytes=length*channels*2;
  const array=new ArrayBuffer(44+bytes),v=new DataView(array),str=(off,s)=>{for(let i=0;i<s.length;i++)v.setUint8(off+i,s.charCodeAt(i));};
  str(0,'RIFF');v.setUint32(4,36+bytes,true);str(8,'WAVE');str(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,channels,true);v.setUint32(24,buffer.sampleRate,true);v.setUint32(28,buffer.sampleRate*channels*2,true);v.setUint16(32,channels*2,true);v.setUint16(34,16,true);str(36,'data');v.setUint32(40,bytes,true);
  const data=Array.from({length:channels},(_,i)=>buffer.getChannelData(i));let off=44;
  for(let i=0;i<length;i++)for(let c=0;c<channels;c++){const s=Math.max(-1,Math.min(1,data[c][i]));v.setInt16(off,s<0?s*32768:s*32767,true);off+=2;}
  return new Blob([array],{type:'audio/wav'});
}
$('lookupLocal').addEventListener('click',async()=>{
  if(running)return;
  const files=Array.from($('localFiles').files);
  if(!files.length||files.length>20||files.reduce((n,f)=>n+f.size,0)>5*1024*1024){message('یک تا ۲۰ فایل با مجموع حداکثر ۵ مگابایت انتخاب کن.');return;}
  const query=$('prompt').value;
  running=true;updateAvailability();clearOutput();message('در حال جست‌وجو روی دستگاه…');
  try{
    const hits=localSearch(await Promise.all(files.map(async f=>({name:f.name,text:await f.text()}))),query);
    for(const h of hits)$('result').append(node('strong',h.name+' · خط '+h.line),node('p',h.text));
    message(hits.length?'بخش‌های مرتبط از فایل‌های انتخابی':'واژه‌ای پیدا نشد.');
  }catch(e){message(e.message);}finally{running=false;updateAvailability();}
});
$('localMusic').addEventListener('click',()=>{
  if(running)return;
  clearOutput();
  try{
    const seconds=Number($('localSeconds').value||$('songDuration').value||30);
    const bpm=Number($('localBpm').value)||null;
    if(!$('localSeconds').checkValidity()||!$('localBpm').checkValidity()){
      message('مدت قطعه و تمپو رو بررسی کن.');return
    }
    const samples=AzadSound.render({seconds,bpm,drums:$('localDrums').checked,style:$('localMood').value,vocal:$('localVocal').value,seed:crypto.getRandomValues(new Uint32Array(1))[0],nature:0});
    blobUrl=audioOutput(new Blob([AzadSound.wav(samples)],{type:'audio/wav'}));
    const player=node('audio');player.controls=true;player.src=blobUrl;
    const link=node('a','ذخیرهٔ موسیقی WAV');link.href=blobUrl;link.download='azad-music.wav';
    $('result').append(player,link);message('قطعهٔ موسیقی آماده شد.');
  }catch{message('ساخت موسیقی روی دستگاه انجام نشد.');}
});
$('audioForm').addEventListener('submit',async e=>{
  e.preventDefault();if(running)return;const file=$('audioFile').files[0];if(!file)return;
  if(file.size>60*1024*1024){message('حجم این فایل برای پردازش در مرورگر زیاد است (حداکثر ۶۰ مگابایت).');return;}
  running=true;updateAvailability();clearOutput();message('در حال پردازش صوت روی دستگاه…');
  try{
    const Context=window.OfflineAudioContext||window.webkitOfflineAudioContext;if(!Context)throw Error('مرورگر از این ابزار پشتیبانی نمی‌کند.');
    const data=await new Context(2,1,44100).decodeAudioData(await file.arrayBuffer());const speed=Number($('speed').value),seconds=data.duration/speed;
    if(!Number.isFinite(seconds)||seconds>600)throw Error('برای مدیریت حافظه دستگاه، خروجی حداکثر ۱۰ دقیقه باشد.');
    const ctx=new Context(Math.min(data.numberOfChannels,2),Math.ceil(seconds*44100),44100);
    const shift=Number($('pitch').value);
    if(shift)for(let k=0;k<data.numberOfChannels;k++)data.copyToChannel(AzadSound.pitch(data.getChannelData(k),shift),k);
    const src=ctx.createBufferSource();src.buffer=data;src.playbackRate.value=speed;
    const low=ctx.createBiquadFilter();low.type='lowshelf';low.frequency.value=180;low.gain.value=Number($('bass').value);
    const high=ctx.createBiquadFilter();high.type='highshelf';high.frequency.value=3500;high.gain.value=Number($('treble').value);
    const gain=ctx.createGain();gain.gain.value=Math.pow(10,Number($('gain').value)/20);
    const limiter=ctx.createDynamicsCompressor();limiter.threshold.value=-2;limiter.ratio.value=20;
    src.connect(low).connect(high).connect(gain).connect(limiter).connect(ctx.destination);src.start();
    const rendered=await ctx.startRendering();blobUrl=audioOutput(wav(rendered));
    const audio=node('audio');audio.src=blobUrl;audio.controls=true;const link=node('a','دانلود WAV تنظیم‌شده');link.href=blobUrl;link.download=file.name.replace(/\.[^.]+$/,'')+'-azad.wav';$('result').append(audio,link);
    message('فایل تنظیم شده آماده دانلود است.');
  }catch(err){message(err.message||'پردازش فایل صوتی انجام نشد.');}finally{running=false;updateAvailability();}
});
selectMode('chat');void status();
function audioOutput(blob){
 if(typeof CustomEvent!=='undefined')document.dispatchEvent(new CustomEvent('studio-audio',{detail:blob}));
 return URL.createObjectURL(blob)
}

$('singNow').onclick=async()=>{
 if(running)return;
 const file=$('audioFile').files[0],info=$('voiceInfo');
 if(!file){info.textContent='اول فایل صدای خودت را انتخاب کن.';return}
 if(file.size>60*1024*1024){info.textContent='یک ضبط کوتاه‌تر انتخاب کن.';return}
 const score=$('score').value,bpm=Number($('tempo').value),depth=Number($('vibrato').value);
 running=true;$('singNow').disabled=true;updateAvailability();clearOutput();
 info.textContent='تحلیل آوا روی دستگاه…';
 try{
  const ctx=new OfflineAudioContext(1,1,AzadSound.rate);
  const buf=await ctx.decodeAudioData(await file.arrayBuffer());
  const profile=AzadSound.learnVoice(buf.getChannelData(0));
  const result=AzadSound.sing(profile,score,bpm,depth);
  blobUrl=audioOutput(new Blob([AzadSound.wav(result)],{type:'audio/wav'}));
  const player=node('audio'),link=node('a','دانلود ملودی با آوای من');
  player.src=link.href=blobUrl;player.controls=true;link.download='azad-vocal.wav';
  $('result').append(player,link);
  info.textContent='فرکانس پایه '+Math.round(profile.hz)+' هرتز · '+profile.frames+' قاب تحلیل شد.';
  message('ملودی آمادهٔ پخش است.')
 }catch(err){info.textContent=err.message;message('اجرای ملودی انجام نشد.')}
 finally{running=false;$('singNow').disabled=false;updateAvailability()}
};

for(const [slider,output] of [['tuneStrength','tuneValue'],['backGain','backValue']]){
 $(slider).oninput=()=>{$(output).textContent=Number($(slider).value).toLocaleString('fa-IR')+'٪'}
}
$('dropBacking').onclick=()=>{$('instrumental').value=''};
$('tuneNow').onclick=async()=>{
 if(running)return;
 const voice=$('audioFile').files[0],music=$('instrumental').files[0];
 const info=$('tuneInfo'),bar=$('tuneProgress');
 if(!voice){info.textContent='اول صدای خودت را در کادر بالای صفحه انتخاب کن.';return}
 const options={score:$('tuneScore').value,bpm:+$('tuneBpm').value,strength:+$('tuneStrength').value/100,gain:+$('backGain').value/100};
 let last=0;
 options.progress=async fraction=>{
  bar.value=Math.floor(100*fraction);
  if(performance.now()-last>40){await new Promise(r=>setTimeout(r,0));last=performance.now()}
 };
 running=true;updateAvailability();$('tuneNow').disabled=true;
 bar.hidden=false;bar.value=0;info.textContent='در حال تحلیل صدای تو…';
 try{
  AzadTune.notes(options.score);
  async function decode(file){
   if(file.size>60*1024*1024)throw Error('برای هر فایل حداکثر ۶۰ مگابایت انتخاب کن.');
   const ctx=new OfflineAudioContext(1,1,24000);
   const buf=await ctx.decodeAudioData(await file.arrayBuffer());
   if(buf.duration>600)throw Error('برای حافظهٔ دستگاه فایل تا ۱۰ دقیقه انتخاب کن.');
   const mono=buf.getChannelData(0);
   if(buf.numberOfChannels>=2){
    const right=buf.getChannelData(1);
    for(let i=0;i<mono.length;i++)mono[i]=(mono[i]+right[i])*.5
   }
   return mono
  }
  const input=await decode(voice);
  if(music)options.backing=await decode(music);
  const {out,voiced,limited,tuned}=await AzadTune.process(input,options);
  const blob=new Blob([AzadSound.wav(out)],{type:'audio/wav'});
  clearOutput();blobUrl=audioOutput(blob);
  const player=node('audio'),link=node('a','دانلود میکس WAV');
  player.controls=true;player.src=link.href=blobUrl;
  link.download=voice.name.replace(/\.[^.]+$/,'')+'-mix.wav';
  $('result').append(player,link);
  info.textContent=voiced.toFixed(2)+' ثانیه صدای نت‌دار · '+(options.strength?tuned:0).toFixed(2)+' ثانیه برای کوک'+(limited&&options.strength?' · '+limited.toFixed(2)+' ثانیه خارج از دامنهٔ تغییر کامل':'');
  message('میکس آماده است. می‌توانی آن را پخش کنی یا به فیلم‌ساز بفرستی.')
 }catch(err){info.textContent=err.message||'خواندن صدا ممکن نشد.'}
 finally{bar.hidden=true;running=false;$('tuneNow').disabled=false;updateAvailability()}
};
