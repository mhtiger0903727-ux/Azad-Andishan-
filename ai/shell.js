const $=id=>document.getElementById(id);
const base='https://ouqojodxcipwfmdywmsb.supabase.co';
const key='sb_publishable_Ne_99-zqSB9ln1k3XRfbvA_WyxZPhKK';
const paths={
 menu:'M2 5h20M2 12h20M2 19h20',send:'M21 3L3 10l8 3 3 8zM11 13L21 3',
 mic:'M9 5a3 3 0 016 0v6a3 3 0 01-6 0zM5 10a7 7 0 0014 0M12 17v4M9 21h6',
 clip:'M20 11l-9 9a6 6 0 01-8-8l9-9a4 4 0 016 6l-9 9a2 2 0 01-3-3l9-9',
 chat:'M21 11a9 9 0 01-12 9l-6 1 1-6a9 9 0 1117-4M8 11h.2M12 11h.2M16 11h.2',
 image:'M6 3h12q3 0 3 3v12q0 3-3 3H6q-3 0-3-3V6q0-3 3-3M4 17l5-5 4 4 3-3 5 5M15 8a1 1 0 102 0 1 1 0 10-2 0',
 video:'M5 5h9q2 0 2 2v10q0 2-2 2H5q-3 0-3-3V8q0-3 3-3M16 10l6-4v12l-6-4',
 music:'M9 17V5l12-3v12M9 17a3.5 3 0 11-7 0 3.5 3 0 117 0M21 14a3.5 3 0 11-7 0 3.5 3 0 117 0',
 home:'M3 10l9-8 9 8v11h-6v-8H9v8H3z',folder:'M2 6q0-2 2-2h6l3 3h7q2 0 2 2v9q0 2-2 2H4q-2 0-2-2z',
 gear:'M3 6h4m4 0h10M3 17h10m4 0h4M7 6a2 2 0 104 0 2 2 0 10-4 0M13 17a2 2 0 104 0 2 2 0 10-4 0'
};
for(const b of document.querySelectorAll('[data-icon]'))b.insertAdjacentHTML('afterbegin','<svg aria-hidden="true" width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[b.dataset.icon]+'"/></svg>');
let timer;
function tell(msg){
 clearTimeout(timer);$('toast').hidden=false;$('toast').textContent=msg;
 timer=setTimeout(()=>$('toast').hidden=true,5500);
}
function get(k){try{return localStorage.getItem('azad.studio.'+k)}catch{return null}}
function put(k,v){try{localStorage.setItem('azad.studio.'+k,v)}catch{tell('تنظیمات فقط در این صفحه فعال است.')}}
const wave=$('wave'),ctx=wave.getContext('2d');
let raf;
function draw(t=0){
 cancelAnimationFrame(raf);
 if($('home').hidden||document.hidden)return;
 ctx.clearRect(0,0,1160,256);
 const a=t/2600;
 ctx.strokeStyle=getComputedStyle(wave).getPropertyValue('--accent').trim();
 for(let j=0;j<52;j++){
  const k=j/52;
  ctx.globalAlpha=.08+.27*Math.pow(k,5);ctx.lineWidth=1+k;
  ctx.beginPath();
  for(let x=0;x<=1160;x+=5){
   const f=x/1160;
   ctx.lineTo(x,132+(40+31*k)*Math.sin(f*9+2*k+a)+26*Math.cos(f*16-4*k-a)+14*Math.sin(f*22+a))
  }
  ctx.stroke()
 }
 if($('animate').checked)raf=requestAnimationFrame(draw)
}
document.addEventListener('visibilitychange',()=>draw());
for(const id of ['theme','accent','size','wall','animate']){
 const field=$(id);
 if(id==='animate')field.checked=get(id)==='true'||(get(id)===null&&!matchMedia('(prefers-reduced-motion:reduce)').matches);
 else if(get(id))field.value=get(id);
 document.documentElement.dataset[id]=field.value;
 field.onchange=()=>{put(id,id==='animate'?field.checked:field.value);document.documentElement.dataset[id]=field.value;draw()}
}
draw();
const scene=$('scene');
function show(name){
 for(const id of ['home','work','visual','projects','prefs'])$(id).hidden=name!==id;
 for(const btn of document.querySelectorAll('[data-page]'))btn.setAttribute('aria-current',btn.dataset.page===name?'page':'false');
 $('drawer').close();window.scrollTo(0,0);draw();
 if(name==='projects')refresh()
}
$('menu').onclick=()=>$('drawer').showModal();
$('closeMenu').onclick=()=>$('drawer').close();
for(const btn of document.querySelectorAll('[data-page]'))btn.onclick=()=>show(btn.dataset.page);
function go(mode){document.querySelector('[data-mode="'+mode+'"]').click()}
for(const btn of document.querySelectorAll('[data-go]'))btn.onclick=()=>go(btn.dataset.go);
$('tools').addEventListener('click',e=>{
 const mode=e.target.closest('[data-mode]')?.dataset.mode;
 if(!mode)return;
 const idea=$('idea').value.trim();
 $('readerPane').hidden=mode!=='chat';
 $('generateForm').hidden=mode==='chat'&&!$('ownerChat').checked;
 if(mode==='chat'&&idea)$('sourceQuestion').value=idea.slice(0,600);
 if(['image','video'].includes(mode)){
  show('visual');
  const configure=()=>{
   const doc=scene.contentDocument;
   if(!doc?.getElementById('motionOptions'))return;
   doc.getElementById('motionOptions').hidden=mode==='image';
   doc.querySelector('h1').textContent=mode==='image'?'تصویر منظره':'فیلم‌ساز منظره';
   const field=doc.getElementById('prompt');
   if(idea&&!field.disabled){
    field.value=idea.slice(0,field.maxLength);field.dispatchEvent(new Event('input'));
    if(idea.length>field.maxLength)tell('فقط ۲۴۰ نویسهٔ اول به منظره‌ساز منتقل شد.')
   }
  };
  scene.onload=configure;
  if(!scene.hasAttribute('src'))scene.src='./film.html?v=20261219b';else configure();
  return
 }
 show('work');
 if(idea)$(mode==='numbers'?'numberQuestion':'prompt').value=idea
});
$('send').onclick=()=>{
 const q=$('idea').value.trim();
 if(!q){$('idea').focus();return}
 go(/فیلم|وید[یئ]و|کلیپ|video/i.test(q)?'video':/تصویر|عکس|پوستر|image/i.test(q)?'image':/موسیقی|آهنگ|ترانه|موزیک|music/i.test(q)?'music':/میانگین|جمع|اختلاف/.test(q)?'numbers':/جست|search/i.test(q)?'search':'chat')
};
function setFiles(id,files){
 const dt=new DataTransfer();for(const f of files)dt.items.add(f);
 $(id).files=dt.files;$(id).dispatchEvent(new Event('change'))
}
$('attach').onclick=()=>$('upload').click();
$('upload').onchange=()=>{
 const file=$('upload').files[0];if(!file)return;
 $('upload').value='';
 if(file.type.startsWith('audio/')){go('audio');setFiles('audioFile',[file])}
 else if(/\.(txt|csv|md)$/i.test(file.name)){go('search');setFiles('localFiles',[file])}
 else offer(file,file.name,'')
};
let mic;
$('mic').onclick=async()=>{
 if(mic?.state==='recording'){mic.stop();return}
 let stream;
 $('mic').disabled=true;
 try{
  stream=await navigator.mediaDevices.getUserMedia({audio:true});
  const chunks=[];mic=new MediaRecorder(stream);
  mic.ondataavailable=e=>chunks.push(e.data);
  mic.onstop=()=>{
   stream.getTracks().forEach(t=>t.stop());$('mic').classList.remove('active');
   const type=mic.mimeType.split(';')[0];
   go('audio');setFiles('audioFile',[new File(chunks,['voice',type.split('/')[1]].join('.'),{type})])
  };
  mic.start();$('mic').classList.add('active');tell('در حال ضبط صدا، برای پایان دوباره میکروفون را بزن.')
 }catch{stream?.getTracks().forEach(t=>t.stop());tell('ضبط صدا در دسترس نیست. مجوز میکروفون را بررسی کن.')}
 finally{$('mic').disabled=false}
};
let temporary=false;
let db,owner='',rows=[],epoch=0,serial=0,pending=null;
const urls=new Set();
const table=()=>db.from('studio_gallery'),bucket=()=>db.storage.from('studio-gallery');
const types={image:'تصویر',video:'ویدیو',audio:'صدا',text:'متن'};
function node(tag,text){const n=document.createElement(tag);n.textContent=text;return n}
function requireOK(result){if(result.error)throw result.error;return result.data}
function account(user){
 const id=user?.id||'';
 if(owner!==id){
  epoch++;owner=id;rows=[];pending=null;$('pendingFile').hidden=true;
  $('filter').value='';$('category').value='';
  $('autoSave').checked=!!id&&get('auto.'+id)==='true';
  render()
 }
 $('leaveGallery').hidden=!id; $('private').hidden=!id;$('signin').hidden=!!id;
 $('who').textContent=id?user.email:'برای دسترسی به پروژه‌های خصوصی وارد حساب عضو شو.';
 if(!id)$('recent').textContent='برای دیدن گالری، وارد حساب عضو شو.';
 else refresh()
}
$('autoSave').onchange=()=>{if(owner)put('auto.'+owner,$('autoSave').checked)};
async function refresh(){
 if(!owner)return;
 const token=++serial,rev=epoch;
 try{
  const result=[];
  for(let offset=0;;offset+=100){
   const page=requireOK(await table().select('*').order('created_at',{ascending:false}).order('id').range(offset,offset+99));
   if(token!==serial||rev!==epoch)return;
   result.push(...page);if(page.length<100)break
  }
  rows=result;render()
 }catch{if(rev===epoch)tell('خواندن گالری ممکن نشد. ورود و اتصال را بررسی کن.')}
}
$('refresh').onclick=refresh;
function render(){
 for(const url of urls)URL.revokeObjectURL(url);urls.clear();
 $('recent').replaceChildren();$('list').replaceChildren();
 const q=$('filter').value.trim().toLowerCase(),cat=$('category').value;
 for(const row of rows.slice(0,3)){
  const b=node('button',types[row.kind]+' · '+row.title+'  …');b.className='tile';
  b.onclick=()=>{$('filter').value=row.title;$('category').value='';render();show('projects')};
  $('recent').append(b)
 }
 if(!rows.length&&owner)$('recent').textContent='هنوز پروژه‌ای ذخیره نکردی.';
 for(const r of rows){
  if(cat&&(cat==='favorite'?!r.favorite:cat!==r.kind))continue;
  if(!(r.title+' '+r.prompt).toLowerCase().includes(q))continue;
  const item=node('details','');item.className='tile';
  const head=node('summary',(r.favorite?'★ ':'')+r.title);
  item.append(head,node('small',types[r.kind]+' · '+new Date(r.created_at).toLocaleString('fa-IR')));
  const path=owner+'/'+r.id,rev=epoch;
  function action(label,fn){
   const b=node('button',label);
   b.onclick=async()=>{
    if(rev!==epoch)return;
    b.disabled=true;
    try{await fn(b)}catch{tell('عملیات انجام نشد. اتصال و دسترسی را بررسی کن.')}finally{b.disabled=false}
   };item.append(b)
  }
  action('نمایش و دانلود',async b=>{
   const file=r.kind==='text'?new Blob([r.prompt],{type:'text/plain'}):requireOK(await bucket().download(path));
   if(epoch!==rev||!item.isConnected)return;
   const url=URL.createObjectURL(file);urls.add(url);
   const preview=node(r.kind==='image'?'img':r.kind==='text'?'p':r.kind,r.kind==='text'?r.prompt:'');
   if(r.kind!=='text'){preview.src=url;preview.controls=true}
   const link=node('a','دانلود');link.href=url;
   const ext=({plain:'txt',mpeg:'mp3'})[file.type.split('/')[1]]||file.type.split('/')[1]?.split(';')[0]||'bin';
   link.download=r.title.replace(/\.[a-z0-9]{2,5}$/i,'')+'.'+ext;item.append(preview,link);b.hidden=true
  });
  if(r.kind==='audio')action('تنظیم صدا',async()=>{
   const blob=requireOK(await bucket().download(path));if(rev!==epoch)return;
   go('audio');setFiles('audioFile',[new File([blob],r.title,{type:blob.type})])
  });
  if(r.prompt)action('استفاده از متن',()=>{$('idea').value=r.prompt;show('home');$('idea').focus()});
  action(r.favorite?'حذف از علاقه‌مندی':'★ علاقه‌مندی',async()=>{requireOK(await table().update({favorite:!r.favorite}).eq('id',r.id));refresh()});
  action('تغییر نام',async()=>{
   const title=prompt('نام پروژه',r.title)?.trim();
   if(title){requireOK(await table().update({title:title.slice(0,120)}).eq('id',r.id));$('filter').value='';refresh()}
  });
  action('حذف',async()=>{
   if(!confirm('«'+r.title+'» برای همیشه حذف شود؟'))return;
   if(r.kind!=='text')requireOK(await bucket().remove([path]));
   if(rev===epoch){requireOK(await table().delete().eq('id',r.id));refresh()}
  });
  $('list').append(item)
 }
 if(!$('list').childElementCount)$('list').textContent='پروژه‌ای پیدا نشد.'
}
$('category').onchange=render;$('filter').oninput=render;
async function save(project){
 if(!owner){tell('اول از سایت وارد حساب عضو شو.');return}
 if(!project||project.busy)return;
 const {blob,title,prompt}=project;
 if(blob?.size>52428800){tell('هر فایل گالری حداکثر ۵۰ مگابایت است. خروجی را روی دستگاه نگه دار.');return}
 const id=crypto.randomUUID(),rev=epoch,path=owner+'/'+id;
 project.busy=true;
 try{
  const mime=blob?.type.split(';')[0],kind=mime?.split('/')[0]||'text';
  requireOK(await table().insert({id,title:title.trim().slice(0,120),kind,prompt:prompt.slice(0,8000)}));
  if(epoch!==rev)return;
  if(blob){
   try{requireOK(await bucket().upload(path,blob,{contentType:mime}))}
   catch(e){if(epoch===rev)await table().delete().eq('id',id);throw e}
  }
  if(epoch!==rev)return;
  if(pending===project)$('discard').click();
  tell('در گالری خصوصی ذخیره شد.');refresh()
 }catch{tell('ذخیره در گالری ناموفق بود. نسخهٔ محلی را دانلود کن.')}
 finally{project.busy=false}
}
function offer(blob,title,prompt,generated=false){
 pending={blob,title,prompt};$('fileName').textContent=title;$('pendingFile').hidden=false;
 if(generated&&owner&&$('autoSave').checked)save(pending)
}
$('saveFile').onclick=()=>save(pending);
$('discard').onclick=()=>{pending=null;$('pendingFile').hidden=true};
$('saveText').onclick=()=>{
 const prompt=$('result').innerText.trim();
 if(!prompt||$('result').querySelector('audio,video,img'))return tell('ابتدا یک نتیجهٔ متنی بساز.');
 if(prompt.length>8000)return tell('متن پروژه بیش از ۸۰۰۰ نویسه است.');
 save({prompt,title:prompt.slice(0,45)})
};
document.addEventListener('studio-audio',e=>offer(e.detail,'صدا '+new Date().toLocaleString('fa-IR'),$('audioPane').hidden?$('prompt').value:'',true));
window.addEventListener('message',e=>{
 if(e.origin!==location.origin||e.source!==scene.contentWindow||e.data?.type!=='studio-file'||!(e.data.blob instanceof Blob))return;
 offer(e.data.blob,(e.data.blob.type.startsWith('video')?'فیلم ':'تصویر ')+new Date().toLocaleString('fa-IR'),e.data.prompt,true)
});
account(null);
$('reveal').onclick=()=>{
 const password=$('memberPass');
 password.type=password.type==='password'?'text':'password';
 $('reveal').textContent=password.type==='password'?'نمایش رمز':'پنهان کردن رمز'
};
$('leaveGallery').onclick=async()=>{
 if(!temporary&&!confirm('از حساب عضو در این مرورگر هم خارج می‌شوی. ادامه می‌دهی؟'))return;
 const result=await db.auth.signOut({scope:'local'});
 if(result.error)tell('خروج کامل نشد. اتصال را بررسی کن.');else location.reload()
};
$('memberLogin').onsubmit=async e=>{
 e.preventDefault();$('enterGallery').disabled=true;
 try{
  if(!temporary){location.reload();return}
  requireOK(await db.auth.signInWithPassword({email:$('memberEmail').value.trim(),password:$('memberPass').value}));
  await verify()
 }catch{tell('ورود انجام نشد. ایمیل، رمز و تأیید حساب را بررسی کن.')}
 finally{$('memberPass').value='';$('enterGallery').disabled=false}
};
$('memberMfa').onsubmit=async e=>{
 e.preventDefault();
 try{
  requireOK(await db.auth.mfa.challengeAndVerify({factorId:$('memberFactor').value,code:$('memberCode').value}));
  await verify()
 }catch{tell('کد تأیید پذیرفته نشد.')}
 finally{$('memberCode').value=''}
};
async function verify(){
 const rev=epoch;
 const user=requireOK(await db.auth.getUser()).user;
 const level=requireOK(await db.auth.mfa.getAuthenticatorAssuranceLevel());
 if(rev!==epoch)return;
 if(level.nextLevel==='aal2'&&level.currentLevel!=='aal2'){
  const factors=requireOK(await db.auth.mfa.listFactors()).totp;
  $('memberFactor').replaceChildren(...factors.map(f=>new Option(f.friendly_name||'رمزساز',f.id)));
  $('memberLogin').hidden=true;$('memberMfa').hidden=false;return
 }
 if(!user?.email_confirmed_at)throw Error();
 account(user)
}
async function connect(){
 try{
  const mod=await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/+esm');
  const storageKey='azad-member-auth-v2';
  temporary=true;
  try{temporary=!localStorage.getItem(storageKey)}catch{}
  db=mod.createClient(base,key,{auth:{storageKey:temporary?'azad-gallery-temp':storageKey,persistSession:!temporary,detectSessionInUrl:false}});
  db.auth.onAuthStateChange((event,session)=>{
   if(!session){if(owner)location.reload();else account(null);return}
   if(owner&&owner!==session.user.id){location.reload();return}
   if(!temporary&&!owner)setTimeout(()=>verify().catch(()=>tell('نشست عضو را از سایت بررسی کن.')),0)
  });
  if(temporary)$('enterGallery').disabled=false;
  else{
   $('memberLogin').hidden=true;
   const session=requireOK(await db.auth.getSession()).session;
   if(!session){$('who').textContent='نشست معتبر نیست. از سایت دوباره وارد شو.'}
  }
 }catch{$('who').textContent='گالری به اتصال اینترنت نیاز دارد.'}
}
connect();
$('ownerChat').onchange=()=>$('generateForm').hidden=!$('ownerChat').checked;
const source=$('sourceBody'),question=$('sourceQuestion');
const conversation=AzadReader.dialogue();
let reading=0;
function forget(){
 conversation.reset();
 $('readerContext').hidden=true;$('topicLabel').textContent='';
 $('readerHistory').hidden=true;$('readerHistory').open=false;$('pastTurns').replaceChildren()
}
$('forgetTopic').onclick=()=>{
 forget();question.value='';$('clear').click();question.focus()
};
function remember(outcome){
 const {topic,hits}=outcome;
 $('readerContext').hidden=!topic;
 $('topicLabel').textContent=topic?'موضوع فعلی · '+topic:'';
 if(!hits.length)return;
 const item=node('div','');item.className='memory-record';
 const label=node('strong',question.value.trim());label.dir='auto';item.append(label);
 for(const hit of hits){
  const quote=node('p',hit.sentence);quote.dir='auto';item.append(quote)
 }
 const history=$('pastTurns');
 history.prepend(item);
 if(history.childElementCount>8)history.lastElementChild.remove();
 $('readerHistory').hidden=false
}
function resetSource(){
 forget();reading++;$('sourceFile').value='';
 if($('result').dataset.reader){$('clear').click();delete $('result').dataset.reader}
}
source.oninput=resetSource;
$('tools').addEventListener('click',()=>{
 if($('result').dataset.reader){$('clear').click();delete $('result').dataset.reader}
});
$('eraseSource').onclick=()=>{
 source.value=question.value='';
 $('idea').value='';$('prompt').value='';resetSource();source.focus()
};
$('readExample').onclick=()=>{
 if(source.value.trim()&&!confirm('متن فعلی با نمونه جایگزین شود؟'))return;
 resetSource();
 source.value='کنسرت جمعه برگزار شد. کنسرت در رشت برگزار شد. قیمت بلیت ۱۲۰ هزار تومان بود.';
 question.value='کنسرت کجا برگزار شد؟';question.focus()
};
$('sourceFile').onchange=async()=>{
 const file=$('sourceFile').files[0];
 if(!file)return;
 const token=++reading;
 try{
  if(file.size>240000)throw Error();
  const raw=new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer());
  if(token!==reading)return;
  if(raw.length>60000||raw.includes('\0'))throw Error();
  source.value=raw;resetSource();question.focus()
 }catch{tell('فایل متنی UTF-8 با حداکثر ۶۰ هزار نویسه انتخاب کن.')}
};
function readText(summary){
 if(!source.value.trim()){tell('اول متن مرجع را وارد کن یا نمونه را بزن.');source.focus();return}
 if($('clear').disabled)return;
 $('clear').click();
 const outcome=summary?null:conversation.turn(source.value,question.value);
 const hits=summary?AzadReader.summarize(source.value):outcome.hits;
 if(outcome)remember(outcome);
 $('resultStatus').textContent=outcome?.needsTopic?'اول موضوع را نام ببر، مثلاً «کنسرت چه روزی بود؟»':!hits.length?'پاسخ روشنی پیدا نشد. موضوع سؤال را دقیق‌تر بنویس.':
  summary?'گزیده‌ای از جمله‌های متن':hits.length>1?'چند جملهٔ مرتبط پیدا شد. برای مقایسه، منبع هرکدام را ببین.':'نزدیک‌ترین جملهٔ متن';
 if(outcome?.inherited&&outcome.topic)$('resultStatus').textContent+=' · '+outcome.topic;
 $('result').dataset.reader='true';
 for(const {sentence,index} of hits){
  const quote=node('p',sentence);quote.dir='auto';
  const jump=node('button','جملهٔ '+index.toLocaleString('fa-IR'));
  jump.className='secondary';jump.type='button';jump.title='نمایش در متن اصلی';
  jump.onclick=()=>{
   const range=AzadReader.locate(source.value,index);
   if(!range)return;
   source.focus();source.setSelectionRange(...range);source.scrollIntoView({block:'center'})
  };
  $('result').append(jump,quote)
 }
 $('resultStatus').scrollIntoView({block:'center'})
}
$('readSummary').onclick=()=>readText(true);
$('askLocal').onsubmit=e=>{e.preventDefault();readText(false)};
