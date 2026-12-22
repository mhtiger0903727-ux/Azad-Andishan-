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
let raf,waveVisible=true,lastFrame=-Infinity;
function draw(t=0){
 cancelAnimationFrame(raf);
 if(!ctx||!waveVisible||$('home').hidden||document.hidden)return;
 if($('animate').checked)raf=requestAnimationFrame(draw);
 const mobile=wave.clientWidth<600;
 if(t&&t-lastFrame<(mobile?40:30))return;
 lastFrame=t||-Infinity;
 ctx.clearRect(0,0,1160,256);
 const a=t/2600,lines=mobile?26:52,step=mobile?10:5;
 ctx.strokeStyle=getComputedStyle(wave).getPropertyValue('--accent').trim();
 for(let j=0;j<lines;j++){
  const k=j/lines;
  ctx.globalAlpha=.08+.27*Math.pow(k,5);ctx.lineWidth=1+k;
  ctx.beginPath();
  for(let x=0;x<=1160;x+=step){
   const f=x/1160;
   ctx.lineTo(x,132+(40+31*k)*Math.sin(f*9+2*k+a)+26*Math.cos(f*16-4*k-a)+14*Math.sin(f*22+a))
  }
  ctx.stroke()
 }
}
if('IntersectionObserver' in window){
 new IntersectionObserver(([entry])=>{
  waveVisible=entry.isIntersecting;draw()
 }).observe(wave)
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
let nextSong=null,nextFilm=null,nextPicture=null;
function prepareFilm(doc,plan){
 const field=id=>doc.getElementById(id);
 if(!field('stop').hidden||field('songFile').files.length||(field('story').disabled&&field('modelBox').hidden)){
  tell('اول ضبط یا فایل فعال رو ببند.');return
 }
 if(!field('modelBox').hidden)field('quickStart').click();
 if(!field('modelBox').hidden){tell('فیلم‌ساز آماده نشد.');return}
 if(field('story').checked&&!confirm('فهرست صحنه‌های قبلی جایگزین بشه؟'))return;
 const captions=Companion.captions(plan.lines,plan.seconds);
 if(captions&&field('lyricText').value.trim()&&field('lyricText').value!==captions&&!confirm('زیرنویس فعلی با ترانهٔ جدید جایگزین بشه؟'))return;
 if(captions){
  field('lyricText').value=captions;
  field('lyricText').dispatchEvent(new Event('input'));
 }
 field('prompt').value=plan.shots[0][1];field('apply').click();
 field('sceneList').value=plan.shots.map(([n,t])=>n+' | '+t).join('\n');
 field('untilStop').checked=false;field('duration').value=plan.seconds;
 field('story').checked=plan.shots.length>1;
 field('story').dispatchEvent(new Event('change'));
 field('sequence').open=field('story').checked;
 if(field('story').checked)field('testStory').click();
 field('frameShape').value=plan.shape;
 field('frameShape').dispatchEvent(new Event('change'));
 field('music').value=plan.silent||plan.noMusic?0:75;
 field('nature').value=plan.silent?0:65;
 field('style').value=plan.style;field('vocal').value='off';
 field('clipPanel').open=true;
 field('apply').scrollIntoView({block:'start'})
}

document.addEventListener('studio-audio',e=>{
 const file=new File([e.detail],'azad-melody.wav',{type:'audio/wav'});
 const send=document.createElement('button');
 send.type='button';send.className='secondary';send.textContent='ساخت ویدیو با این صدا';
 send.id='toFilm';
 send.onclick=()=>{nextSong=file;go('video')};
 $('result').append(send)
});
function show(name){
 if(name!=='home')cancelEar();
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
 if(mode==='chat'&&idea)$('sourceQuestion').value=idea.length<=600?idea:'';
 if(['image','video'].includes(mode)){
  show('visual');
  const configure=()=>{
   const doc=scene.contentDocument;
   if(!doc?.getElementById('motionOptions'))return;
   doc.getElementById('motionOptions').hidden=mode==='image';
   doc.querySelector('h1').textContent=mode==='image'?'تصویر منظره':'فیلم‌ساز منظره';
   const field=doc.getElementById('prompt');
   if(mode==='image'&&nextPicture){
    const value=nextPicture;nextPicture=null;
    const get=id=>doc.getElementById(id);
    if(!get('stop').hidden){tell('اول ضبط فعلی رو تموم کن.');return}
    if(!get('modelBox').hidden)get('quickStart').click();
    if(field.disabled){tell('منظره‌ساز هنوز آماده نیست.');return}
    field.value=value;get('apply').click();return
   }
   if(mode==='video'&&nextFilm){
    const plan=nextFilm;nextFilm=null;prepareFilm(doc,plan);return
   }
   if(mode==='video'&&nextSong){
    const file=nextSong;nextSong=null;
    const input=doc.getElementById('songFile');
    if(input.disabled){tell('اول ضبط فعلی را تمام کن.');return}
    if(input.files.length&&!confirm('آهنگ فعلی فیلم عوض شود؟'))return;
    if(!doc.getElementById('modelBox').hidden)doc.getElementById('quickStart').click();
    for(const id of ['soundtrack','clipPanel'])doc.getElementById(id).open=true;
    const dt=new DataTransfer();dt.items.add(file);input.files=dt.files;
    input.dispatchEvent(new Event('change'));
    doc.getElementById('nature').value=0;
    doc.getElementById('analyzeSong').click();
    doc.getElementById('soundtrack').scrollIntoView();
    return
   }
   if(mode==='video'&&/موزیک\s*وید[یئ]و|music video/i.test(idea)){
    for(const id of ['soundtrack','clipPanel'])doc.getElementById(id).open=true;
    return
   }
   if(idea&&!field.disabled){
    field.value=idea.slice(0,field.maxLength);field.dispatchEvent(new Event('input'));
    if(idea.length>field.maxLength)tell('فقط ۲۴۰ نویسهٔ اول به منظره‌ساز منتقل شد.')
   }
  };
  scene.onload=configure;
  if(!scene.hasAttribute('src'))scene.src='./film.html?v=clip12';else configure();
  return
 }
 show('work');
 if(idea)$(mode==='numbers'?'numberQuestion':'prompt').value=idea
});
const quick=$('quickReply'),talk=StudioAssistant.dialogue(),workshop=Workshop.session(),briefs=CreativeBrief.session(),companion=Companion.session();
for(const starter of document.querySelectorAll('[data-start]'))starter.onclick=()=>{
 const field=$('idea');
 if(!field.value.trim())field.value=starter.dataset.start;
 field.focus();field.dispatchEvent(new Event('input'));
 field.setSelectionRange(field.value.length,field.value.length)
};
$('newChat').onclick=()=>{show('home');$('freshTalk').click()};

const writer=PersianCore.session(),inference=Inference.session(),budget=Budget.session();
let generation=0;
function clearTalk(keep=true){
 generation++;writer.reset();inference.reset();budget.reset();
 clearEar(keep);
 companion.reset();briefs.reset();workshop.reset();nextPicture=nextFilm=null;talk.reset();$('chatter').hidden=true;$('exchanges').replaceChildren();
 $('idea').value='';quick.hidden=true;quick.replaceChildren()
}
$('freshTalk').onclick=()=>{clearTalk();$('idea').focus()};
$('toTalk').onclick=()=>{show('home');$('idea').focus()};
function respond(q,response){
 const list=$('exchanges');
 if(response.clear){clearTalk();$('idea').focus();return}
 const row=node('div',''),user=node('p',q),bot=node('p',response.text);
 user.dir=bot.dir='auto';row.append(user,bot);
 if(response.picture){
  const button=node('button','ساخت تصویر منظره');button.dataset.plan='image';button.className='primary';
  button.onclick=()=>{nextPicture=response.picture;go('image')};row.append(button)
 }
 if(response.plan){
  const plan=response.plan,review=node('button',plan.type==='music'?'تنظیم و ساخت آهنگ':'بازبینی صحنه‌ها');
  review.className='primary';review.dataset.plan=plan.type;
  review.onclick=()=>{
   if(plan.type==='video'){nextFilm=plan;go('video');return}
   go('music');$('prompt').value=plan.input;
   $('localBpm').value=plan.bpm;$('localSeconds').value=plan.seconds;
   $('localDrums').checked=plan.beat;$('localVocal').value=plan.vocal;
   $('localMood').value=plan.style;
   $('musicOptions').scrollIntoView({block:'center'})
  };
  row.append(review)
 }
 if(response.practice)row.dataset.practice="";
 if(response.lesson){
  row.lesson=response.lesson;
  row.append(node('small','جوابی که خودت یادم دادی'));
  const correct=node('button','اصلاح جواب');correct.className='secondary';correct.dataset.correctLesson='';
  correct.onclick=()=>{
   const saved=lessons.lookup(response.lesson.question);
   if(!saved||capture)return;
   if(saved.url&&!confirm('ذخیرهٔ متن جدید، ضبط این جواب رو جایگزین می‌کنه. ادامه می‌دی؟'))return;
   $('earPanel').open=true;$('earPhrase').value=saved.question;$('lessonText').value=saved.text;
   $('lessonText').focus();$('lessonText').select();$('lessonText').scrollIntoView({block:'center'})
  };
  row.append(correct);
  if(response.lesson.url){
   const audio=document.createElement('audio');
   audio.controls=true;audio.src=response.lesson.url;
   audio.setAttribute('aria-label','پخش جواب ضبط‌شده');row.append(audio)
  }
 }
 for(const prior of list.querySelectorAll('[data-quick-answer]'))prior.remove();
 for(const choice of response.choices||[]){
  const button=node('button',choice);
  button.type='button';button.className='secondary';button.dataset.quickAnswer='';
  button.onclick=()=>{
   const field=$('idea');
   if(field.value.trim()){field.focus();return}
   field.value=choice;$('send').click()
  };
  row.append(button)
 }
 const copy=node('button','کپی');copy.className='copyAnswer';copy.title='کپی پاسخ';
 copy.onclick=async()=>{
  try{await navigator.clipboard.writeText(bot.textContent);copy.textContent='کپی شد'}
  catch{const range=document.createRange();range.selectNodeContents(bot);const selection=getSelection();selection.removeAllRanges();selection.addRange(range);tell('پاسخ انتخاب شد. از گزینهٔ کپی مرورگر استفاده کن.')}
 };
 row.append(copy);
 for(const id of response.options){
  const button=node('button',labels[id]);button.className='secondary';
  button.onclick=()=>{
   if(id==='projects'){show('projects');return}
   if(id==='microphone'){
    $('mic').scrollIntoView({block:'center'});$('mic').focus();
    tell('برای ضبط خودت روی میکروفون بزن.');return
   }
   if(response.mood)$('localMood').value=response.mood;
   go(id);
   if(id==='audio'){
    const pitch=(response.skill||response.guide)==='pitch';
    $('tunePanel').open=!pitch;
    if(pitch)$('pitch').scrollIntoView({block:'center'})
   }
   if(id==='video'){
    const open=()=>{
     const d=scene.contentDocument;
     for(const key of ['soundtrack','clipPanel'])if(d?.getElementById(key))d.getElementById(key).open=true
    };
    if(scene.contentDocument?.getElementById('clipPanel'))open();
    else scene.addEventListener('load',open,{once:true})
   }
  };
  row.append(button)
 }
 quick.hidden=true;quick.replaceChildren();$('chatter').hidden=false;
 list.append(row);while(list.childElementCount>8)discardRow(list.firstElementChild);
 $('idea').value='';list.scrollTop=list.scrollHeight;
 $('composer').scrollIntoView({block:'nearest'})
}
const labels={microphone:'جای میکروفون',projects:'گالری من',chat:'پرسش از متن',image:'تصویر منظره',video:'فیلم منظره',music:'ساخت موسیقی',search:'جستجو در فایل',audio:'ویرایش صدا',numbers:'تحلیل عددی'};
function reply(message,options=[],value=null){
 quick.replaceChildren();quick.hidden=false;
 const line=node('p',message);line.dir='auto';quick.append(line);
 if(value!==null){
  const output=node('output',value);output.dir='auto';quick.append(output)
 }
 for(const mode of options){
  if(!Object.hasOwn(labels,mode))continue;
  const b=node('button',labels[mode]);b.className='secondary';b.onclick=()=>go(mode);quick.append(b)
 }
}
$('idea').oninput=()=>{quick.hidden=true;quick.replaceChildren()};
$('idea').onkeydown=e=>{
 if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)&&!e.isComposing){e.preventDefault();$('send').click()}
};
$('send').onclick=()=>{
 const q=$('idea').value.trim();
 if(!q){$('idea').focus();return}
 const turnId=++generation;
 const practice=lessons.turn(q);
 if(practice){
  briefs.reset();talk.interrupt();
  if(practice.saved)updateEar();
  return respond(q,practice)
 }
 const expense=budget.turn(q);
 if(expense){
  inference.reset();writer.reset();briefs.reset();talk.interrupt();companion.reset();workshop.reset();
  return respond(q,expense)
 }
 const proof=inference.turn(q);
 if(proof){
  writer.reset();briefs.reset();talk.interrupt();companion.reset();workshop.reset();
  return respond(q,proof)
 }
 const draft=writer.turn(q);
 if(draft){
  talk.interrupt();briefs.reset();companion.reset();workshop.reset();
  reply('در حال نوشتن روی دستگاه…',[]);
  PersianCore.write(draft).then(answer=>{
   if(turnId!==generation)return;
   const pending=$('idea').value;
   respond(q,answer);
   if(pending.trim()!==q)$('idea').value=pending;
  }).catch(()=>{
   if(turnId===generation)reply('مدل نوشتن روی این دستگاه آماده نشد. اتصال رو بررسی کن و دوباره بفرست. ابزارهای دیگه فعّالن.',[])
  });
  return
 }
 const extra=companion.turn(q,workshop.source());
 if(extra&&!extra.prompt){talk.interrupt();briefs.reset();return respond(q,extra)}
 const plan=briefs.turn(extra?.prompt||q);
 if(plan){
  talk.interrupt();workshop.reset();
  if(extra?.lines&&plan.type==='video')plan.lines=extra.lines;
  const note=plan.lines?(Companion.captions(plan.lines,plan.seconds)?'\nزیرنویس این بند و ترجیع‌بند با زمان‌بندی تقریبی اضافه می‌شه. قبل از ضبط می‌تونی زمان‌ها رو عوض کنی.':'\nاین مدت برای زیرنویس خودکار مناسب نیست.'):'';
  return respond(q,plan.error?{text:plan.error,options:[]}:{text:plan.text+note,options:[],choices:plan.choices,plan})
 }
 const writing=workshop.answer(q);
 if(writing){talk.interrupt();return respond(q,writing)}
 const {intent,answer,greet,candidates,suggestion}=StudioAssistant.route(q);
 const response=intent==='calculation'?null:talk.answer(q);
 if(response)return respond(q,response);
 talk.interrupt();
 for(const prior of $('exchanges').querySelectorAll('[data-quick-answer]'))prior.remove();
 const en=/[a-z]/i.test(q)&&!/[آ-ی]/.test(q);
 if(intent==='calculation')return reply(en?'On-device calculation':'محاسبه روی دستگاه',[],answer);
 if(greet)return reply(en?'Hello! I can compare documents, calculate or help you edit audio.':'سلام! دوست داری روی چی کار کنیم؟',['chat','audio','numbers']);
 if(en&&intent==='chat'&&/^how (to|do)/i.test(q)){
  if(/فیلم|وید[یئ]و|کلیپ|video|movie/i.test(q))return reply('Pick a scene, set the duration and press Record.',['video']);
  if(/صدا|آهنگ|موسیقی|audio|music/i.test(q))return reply('Choose an audio file to edit its pitch or speed.',['audio','music']);

 }
 if(intent==='voice_conversion')return reply('تبدیل هویت خواننده فعال نیست. می‌تونی زیر و بمی، سرعت و بلندی صدا رو تنظیم کنی.',['audio']);
 if(intent==='clarify'){
  const choices=candidates||[...new Set([suggestion,'chat','search','audio'])];
  if(!en&&!candidates&&!/نساز|نکن|نمی.?خوام/.test(q)&&q.length<=600)return respond(q,talk.missed());
  return reply(en?'Choose a tool to continue.':'کدومش رو می‌خوای؟',choices)
 }
 if(intent==='search'&&/اینترنت|وب |اخبار|آب و هوا|online|news|web |weather/i.test(q))
  return reply('جستجوی زندهٔ وب فعال نیست. می‌تونی در فایل‌های خودت جستجو کنی.',['search','chat']);
 if(intent==='chat'&&q.length>600)return reply('سؤال از متن حداکثر ۶۰۰ نویسه است. برای بررسی متن طولانی، آن را در بخش متن مرجع وارد کن.',['chat']);
 if(intent==='chat'&&!en&&!/متن|تحلیل|خلاصه|مقایسه|بنویس|توضیح|منبع|فایل/.test(q))
  return respond(q,{text:'راستش اینو مطمئن نیستم. اگه متنی درباره‌ش داری، بده با هم نگاه کنیم.',options:['chat']});
 if(intent==='music'&&/شاد|پر انرژی|happy|upbeat|غمگین|آرام|calm|sad/i.test(q))$('localMood').value=/شاد|پر انرژی|happy|upbeat/i.test(q)?'day':'dusk';
 go(intent)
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
const ear=AzadEar.create(),earStatus=$('earStatus');
let capture=null,guess='',lastSound=null;
function discardRow(row){
 const audio=row.querySelector('audio');
 if(audio){audio.pause();audio.removeAttribute('src');audio.load()}
 row.remove()
}
const lessons=AzadEar.lessons(item=>{
 for(const row of [...$('exchanges').children])if(row.lesson===item)discardRow(row);
 if(!$('exchanges').childElementCount)$('chatter').hidden=true;
 if(item.url)URL.revokeObjectURL(item.url)
});
function updateEar(){
 $('lessonList').replaceChildren();
 for(const item of lessons.entries()){
  const row=node('li',item.question+(item.url?' · صوتی ': ' ')),edit=node('button','ویرایش'),del=node('button','حذف جواب');
  edit.disabled=del.disabled=!!capture;
  edit.onclick=()=>{$('earPhrase').value=item.question;$('lessonText').value=item.text;$('lessonText').focus()};
  del.onclick=()=>{
   if(item.pinned&&!confirm('این جواب ماندگار از مرورگر هم پاک بشه؟'))return;
   try{lessons.remove(item.question);updateEar();earStatus.textContent='جواب پاک شد.'}catch(e){earStatus.textContent=e.message}
  };
  if(owner){
   const pin=node('button',item.pinned?'ماندگار · لغو':'نگه‌دار');
   pin.dataset.pin='';pin.disabled=!!capture;pin.setAttribute('aria-pressed',String(!!item.pinned));
   pin.onclick=()=>{
    if(item.pinned&&!confirm('متن از حافظهٔ مرورگر پاک بشه و فقط توی همین گفت‌وگو بمونه؟'))return;
    try{
     lessons.pin(item.question);updateEar();
     earStatus.textContent=item.pinned?'متن جواب توی این مرورگر موند.':'از حافظهٔ مرورگر پاک شد. فعلاً توی همین گفت‌وگو هست.'
    }catch(e){earStatus.textContent=e.message}
    earStatus.scrollIntoView({block:'center'})
   };
   row.append(pin)
  }
  row.append(edit,del);$('lessonList').append(row)
 }

 const list=$('earList'),items=ear.entries();
 list.replaceChildren();
 for(const {text,count} of items){
  const row=node('li',text+' · '+count.toLocaleString('fa-IR')+' نمونه '),del=node('button','حذف');
  del.disabled=!!capture;
  del.onclick=()=>{ear.remove(text);hideGuess();earStatus.textContent='الگو پاک شد.';updateEar()};
  row.append(del);list.append(row)
 }
 $('earTeach').disabled=!!capture;
 $('earHear').disabled=!!capture||items.filter(x=>x.count>=2).length<2;
 $('earStop').hidden=capture?.rec?.state!=='recording';
 for(const key of ['earPhrase','earFile','lessonText','lessonSave','lessonRecord'])$(key).disabled=!!capture;
 $('mic').disabled=!!capture
}
function hideGuess(){guess='';lastSound=null;$('earUse').hidden=$('earFix').hidden=true}
$('earFix').onclick=()=>{
 if(!lastSound||capture)return;
 const label=$('earPhrase').value.trim();
 if(!label){earStatus.textContent='عبارت درست رو بالا بنویس.';$('earPhrase').focus();return}
 try{
  ear.teach(label,lastSound);hideGuess();updateEar();
  earStatus.textContent='نمونه رو برای «'+label+'» توی همین جلسه یاد گرفتم.'
 }catch(e){earStatus.textContent=e.message}
};
function cancelEar(){
 const job=capture;
 if(!job)return;
 capture=null;clearTimeout(job.timer);
 if(job.rec?.state==='recording')job.rec.stop();
 job.stream?.getTracks().forEach(t=>t.stop());
 earStatus.textContent='ضبط لغو شد.';updateEar()
}
function clearEar(keep=false){
 for(const row of $('exchanges').querySelectorAll('[data-practice]'))discardRow(row);
 if(!$('exchanges').childElementCount)$('chatter').hidden=true;
 cancelEar();hideGuess();ear.reset();lessons.reset(keep);$('lessonText').value='';
 $('earPhrase').value=$('earFile').value='';
 earStatus.textContent=lessons.pinned().length?'فقط جواب‌های ماندگار موندن.':'تمرین‌ها و جواب‌ها پاک شدن.';updateEar()
}
$('earClear').onclick=()=>{
 if(lessons.pinned().length&&!confirm('متن‌های ماندگار این حساب هم از این مرورگر پاک بشن؟'))return;
 try{lessons.forgetPins();clearEar(true)}catch(e){earStatus.textContent=e.message}
};
$('earUse').onclick=()=>{
 if(!guess)return;
 const field=$('idea');
 if(field.value.trim()){earStatus.textContent='اول پیام قبلی رو بفرست یا کادر رو خالی کن.';return}
 field.value=guess;field.dispatchEvent(new Event('input'));hideGuess();
 $('earPanel').open=false;field.focus();field.scrollIntoView({block:'center'})
};
$('earStop').onclick=()=>{if(capture?.rec?.state==='recording')capture.rec.stop()};
$('earPanel').ontoggle=()=>{if(!$('earPanel').open)cancelEar()};
document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelEar()});
window.addEventListener('pagehide',()=>clearEar(false));
window.addEventListener('pageshow',e=>{if(e.persisted&&owner)location.reload()});
function saveLesson(url=''){
 lessons.interrupt();
 lessons.save($('earPhrase').value,$('lessonText').value,url);
 $('lessonText').value='';earStatus.textContent='یاد گرفتم! حالا عبارت رو توی کادر پیام امتحان کن.';updateEar()
}
$('lessonSave').onclick=()=>{try{saveLesson()}catch(e){earStatus.textContent=e.message}};
$('lessonRecord').onclick=()=>learnAudio(false,true);
async function learnAudio(teaching,recordReply=false){
 const text=$('earPhrase').value.trim(),file=$('earFile').files[0];
 if(capture||$('mic').disabled||mic?.state==='recording'){earStatus.textContent='اول ضبط قبلی رو تموم کن.';return}
 if(teaching&&!text){earStatus.textContent='اول عبارت رو بنویس.';return}
 const job={};capture=job;hideGuess();updateEar();
 try{
  if(recordReply){
   lessons.validate(text,$('lessonText').value);
   earStatus.scrollIntoView({block:'center'})
  }
  let blob=file;
  if(!file){
   earStatus.textContent='منتظر اجازهٔ میکروفون…';
   job.stream=await navigator.mediaDevices.getUserMedia({audio:true});
   if(capture!==job)return;
   job.rec=new MediaRecorder(job.stream);
   const chunks=[];
   blob=await new Promise((resolve,reject)=>{
    job.rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
    job.rec.onstop=()=>resolve(new Blob(chunks,{type:job.rec.mimeType}));
    job.rec.onerror=()=>reject(Error('ضبط قطع شد.'));
    job.rec.start();updateEar();
    earStatus.textContent='دارم گوش می‌دم، الان بگو…';
    job.timer=setTimeout(()=>{if(job.rec.state==='recording')job.rec.stop()},recordReply?15000:4000)
   });
   job.stream.getTracks().forEach(t=>t.stop())
  }
  if(capture!==job)return;
  if(blob.size>3000000)throw Error('یه نمونهٔ کوتاه‌تر و کم‌حجم‌تر انتخاب کن.');
  earStatus.textContent='دارم صدا رو روی دستگاه بررسی می‌کنم…';
  const ctx=new OfflineAudioContext(1,1,recordReply?AzadSound.rate:16000);
  const buffer=await ctx.decodeAudioData(await blob.arrayBuffer());
  if(capture!==job)return;
  const samples=buffer.getChannelData(0);
  if(recordReply){
   if(buffer.duration>15.1)throw Error('یه جواب کوتاه‌تر از ۱۵ ثانیه انتخاب کن.');
   if(!samples.some(x=>Math.abs(x)>.003))throw Error('صدایی نشنیدم. دوباره ضبط کن.');
   const url=URL.createObjectURL(new Blob([AzadSound.wav(samples)],{type:'audio/wav'}));
   try{saveLesson(url)}catch(e){URL.revokeObjectURL(url);throw e}
  }else if(teaching){
   ear.teach(text,samples);
   const n=ear.entries().find(x=>x.text===text).count;
   earStatus.textContent=n===1?'یه بار دیگه «'+text+'» رو بگو.':'«'+text+'» آماده‌ست. '+(ear.entries().filter(x=>x.count>=2).length<2?'حالا یه عبارت دیگه یادم بده.':'حالا «گوش کن» رو امتحان کن.')
  }else{
   guess=ear.hear(samples)||'';lastSound=samples.slice();$('earFix').hidden=false;
   $('earUse').hidden=!guess;
   earStatus.textContent=guess?'فکر کنم گفتی «'+guess+'». درست شنیدم؟':'مطمئن نیستم چی شنیدم. یه بار دیگه می‌گی؟'
  }
 }catch(e){
  if(capture===job)earStatus.textContent=e.name==='NotAllowedError'?'دسترسی به میکروفون داده نشد. می‌تونی فایل بدی.':/[آ-ی]/.test(e.message)?e.message:'نتونستم صدا رو بخونم. فایل WAV کوتاه رو امتحان کن.'
 }finally{
  job.stream?.getTracks().forEach(t=>t.stop());clearTimeout(job.timer);
  if(capture===job){capture=null;$('earFile').value='';updateEar()}
 }
}
$('earTeach').onclick=()=>learnAudio(true);
$('earHear').onclick=()=>learnAudio(false);
let temporary=false;
let db,owner='',rows=[],epoch=0,serial=0,pending=null;
const urls=new Set();
const table=()=>db.from('studio_gallery'),bucket=()=>db.storage.from('studio-gallery');
const kindOf=row=>row.has_conversation?'conversation':row.kind;
const types={conversation:'گفتگو',image:'تصویر',video:'ویدیو',audio:'صدا',text:'متن'};
function node(tag,text){const n=document.createElement(tag);n.textContent=text;return n}
function requireOK(result){if(result.error)throw result.error;return result.data}
function account(user){
 const id=user?.id||'';
 if(owner!==id){
  if(owner)clearTalk(false);
  epoch++;owner=id;rows=[];pending=null;$('pendingFile').hidden=true;
  $('filter').value='';$('category').value='';
  if(id){
   try{lessons.restore(localStorage,id)}
   catch{earStatus.textContent='جواب‌های ماندگار باز نشدن. حافظهٔ مرورگر رو بررسی کن و صفحه رو تازه کن.'}
   updateEar()
  }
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
   const page=requireOK(await table().select('id,member_id,title,kind,prompt,favorite,created_at,has_conversation').order('created_at',{ascending:false}).order('id').range(offset,offset+99));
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
  const b=node('button',types[kindOf(row)]+' · '+row.title+'  …');b.className='tile';
  b.onclick=()=>{$('filter').value=row.title;$('category').value='';render();show('projects')};
  $('recent').append(b)
 }
 if(!rows.length&&owner)$('recent').textContent='هنوز پروژه‌ای ذخیره نکردی.';
 for(const r of rows){
  if(cat&&(cat==='favorite'?!r.favorite:cat!==kindOf(r)))continue;
  if(!(r.title+' '+r.prompt).toLowerCase().includes(q))continue;
  const item=node('details','');item.className='tile';
  const head=node('summary',(r.favorite?'★ ':'')+r.title);
  item.append(head,node('small',types[kindOf(r)]+' · '+new Date(r.created_at).toLocaleString('fa-IR')));
  const path=owner+'/'+r.id,rev=epoch;
  function action(label,fn){
   const b=node('button',label);
   b.onclick=async()=>{
    if(rev!==epoch)return;
    b.disabled=true;
    try{await fn(b)}catch{tell('عملیات انجام نشد. اتصال و دسترسی را بررسی کن.')}finally{b.disabled=false}
   };item.append(b)
  }
  if(r.has_conversation)action('ادامهٔ گفتگو',async()=>{
   const saved=requireOK(await table().select('conversation').eq('id',r.id).eq('member_id',owner).single());
   if(rev!==epoch||!item.isConnected)return;
   openThread(saved.conversation,r.title)
  });
  else action('نمایش و دانلود',async b=>{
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
  if(r.prompt&&!r.has_conversation)action('استفاده از متن',()=>{$('idea').value=r.prompt;show('home');$('idea').focus()});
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
 if(result.error)tell('خروج کامل نشد. اتصال را بررسی کن.');else{clearTalk(false);location.reload()}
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
  const mod=await import('../vendor/supabase-2.120.0.js');
  const storageKey='azad-member-auth-v2';
  temporary=true;
  try{temporary=!localStorage.getItem(storageKey)}catch{}
  db=mod.createClient(base,key,{auth:{storageKey:temporary?'azad-gallery-temp':storageKey,persistSession:!temporary,detectSessionInUrl:false}});
  db.auth.onAuthStateChange((event,session)=>{
   if(!session){if(owner){clearTalk(false);location.reload()}else account(null);return}
   if(owner&&owner!==session.user.id){clearTalk(false);location.reload();return}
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
let conversation=AzadReader.dialogue();
let turns=[];
const inputs=()=>[source,...$('moreSources').querySelectorAll('textarea')];
const docs=()=>inputs().map((field,i)=>({name:field.dataset.name||'منبع '+(i+1).toLocaleString('fa-IR'),text:field.value}));
function countSources(){
 const fields=inputs(),total=fields.reduce((n,f)=>n+f.value.length,0);
 $('moreText').disabled=fields.length>=5;
 $('sourceCount').textContent=fields.length.toLocaleString('fa-IR')+' از ۵ متن · '+total.toLocaleString('fa-IR')+' از ۶۰٬۰۰۰ نویسه';
 $('firstLabel').textContent=source.dataset.name||'متن مرجع';
 return total
}
function extra(name='',text=''){
 if(inputs().length>=5)return;
 const box=node('div',''),field=node('textarea',''),label=node('label',name||'متن دیگر'),remove=node('button','حذف این منبع');
 field.rows=3;field.maxLength=60000;field.value=text;field.dataset.name=name;field.dir='auto';field.oninput=resetSource;
 label.append(field);remove.className='secondary';remove.type='button';
 remove.onclick=()=>{
  if(field.value&&!confirm('این منبع و تاریخچهٔ موقت پاک شوند؟'))return;
  box.remove();resetSource()
 };
 box.append(label,remove);$('moreSources').append(box);return field
}
function replaceSources(items){
 $('moreSources').replaceChildren();source.value=items[0].text;source.dataset.name=items[0].name;
 for(const d of items.slice(1))extra(d.name,d.text);
 $('threadName').value='';resetSource()
}
$('moreText').onclick=()=>{const field=extra();resetSource();field?.focus()};
$('pickSources').onclick=()=>$('sourceFile').click();
countSources();
let reading=0;
function forget(){
 conversation.reset();turns=[];
 $('readerContext').hidden=true;$('topicLabel').textContent='';
 $('readerHistory').hidden=true;$('readerHistory').open=false;$('pastTurns').replaceChildren()
}
$('forgetTopic').onclick=()=>{
 forget();question.value='';$('clear').click();question.focus()
};
function remember(outcome,q=question.value.trim()){
 const {topic,hits}=outcome;
 $('readerContext').hidden=!topic;
 $('topicLabel').textContent=topic?'موضوع فعلی · '+topic:'';
 if(!hits.length)return;
 turns.push({q,refs:hits.map(h=>[h.docIndex,h.index])});if(turns.length>8)turns.shift();
 const item=node('div','');item.className='memory-record';
 const label=node('strong',q);label.dir='auto';item.append(label);
 for(const hit of hits){
  const quote=node('p',docs()[hit.docIndex].name+' · '+hit.sentence);quote.dir='auto';item.append(quote)
 }
 const history=$('pastTurns');
 history.prepend(item);
 if(history.childElementCount>8)history.lastElementChild.remove();
 $('readerHistory').hidden=false
}
function resetSource(){
 countSources();forget();reading++;$('sourceFile').value='';
 if($('result').dataset.reader){$('clear').click();delete $('result').dataset.reader}
}
source.oninput=resetSource;
$('tools').addEventListener('click',()=>{
 if($('result').dataset.reader){$('clear').click();delete $('result').dataset.reader}
});
$('eraseSource').onclick=()=>{
 replaceSources([{name:'',text:''}]);question.value='';
 $('idea').value='';$('prompt').value='';source.focus()
};
function canReplace(){
 return !inputs().some(f=>f.value.trim())||confirm('متن‌های فعلی و تاریخچهٔ موقت جایگزین شوند؟')
}
$('readExample').onclick=()=>{
 if(!canReplace())return;
 replaceSources([{name:'',text:'کنسرت جمعه برگزار شد. کنسرت در رشت برگزار شد. قیمت بلیت ۱۲۰ هزار تومان بود.'}]);
 question.value='کنسرت کجا برگزار شد؟';question.focus()
};
$('compareExample').onclick=()=>{
 if(!canReplace())return;
 replaceSources([{name:'اطلاعیهٔ اول',text:'کنسرت جمعه در رشت برگزار شد. قیمت بلیت ۱۲۰ هزار تومان بود.'},
  {name:'اطلاعیهٔ دوم',text:'کنسرت جمعه در رشت برگزار شد. قیمت بلیت ۱۵۰٬۰۰۰ تومان بود.'}]);
 question.value='قیمت بلیت چقدر بود؟';question.focus()
};
$('sourceFile').onchange=async()=>{
 const files=[...$('sourceFile').files];$('sourceFile').value='';
 if(!files.length)return;
 const token=++reading;
 try{
  const kept=docs().filter(d=>d.text.trim());
  if(files.length+kept.length>5||files.reduce((n,f)=>n+f.size,0)>240000)throw Error();
  const added=await Promise.all(files.map(async file=>{
   const text=new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer());
   if(!text.trim()||text.includes('\0'))throw Error();
   return {name:file.name.slice(0,120),text}
  }));
  if(token!==reading)return;
  const items=kept.concat(added);
  if(items.reduce((n,d)=>n+d.text.length,0)>60000)throw Error();
  replaceSources(items);question.focus()
 }catch{tell('حداکثر ۵ متن UTF-8 با مجموع ۶۰ هزار نویسه وارد کن.')}
};
function validDocs(){
 if(countSources()>60000){tell('مجموع متن‌ها بیشتر از ۶۰ هزار نویسه است.');return false}
 const empty=inputs().find(f=>!f.value.trim());
 if(empty){tell('برای هر منبع متن بنویس یا منبع خالی را حذف کن.');empty.focus();return false}
 return true
}
function readText(summary){
 if(!validDocs()||$('clear').disabled)return;
 $('clear').click();
 const items=docs(),texts=items.map(d=>d.text);
 const outcome=summary?null:conversation.turn(texts,question.value);
 const hits=summary?texts.flatMap((text,docIndex)=>AzadReader.summarize(text).map(h=>({...h,docIndex}))):outcome.hits;
 if(outcome)remember(outcome);
 const result=$('result'),matched=new Set(hits.map(h=>h.docIndex)).size;
 $('resultStatus').textContent=outcome?.needsTopic?'اول موضوع رو بگو. مثلاً «کنسرت چه روزی بود؟»':!hits.length?'توی متن جواب روشنی پیدا نکردم. می‌تونی دقیق‌تر بپرسی؟':
  summary?'این بخش‌ها رو از متن جدا کردم':items.length>1?'جملهٔ مرتبط در '+matched.toLocaleString('fa-IR')+' از '+items.length.toLocaleString('fa-IR')+' منبع':hits.length>1?'این چند جمله به سؤالت می‌خورن.':'این جمله رو توی متن پیدا کردم';
 if(outcome?.inherited&&outcome.topic)$('resultStatus').textContent+=' · '+outcome.topic;
 result.dataset.reader='true';
 const comparison=!summary&&AzadReader.compare(hits);
 if(comparison){
  const gap=comparison.gap.replace(/\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[+d]).replace('.','٫');
  result.append(node('strong',comparison.equal?'مقدارهای ذکرشده یکسان‌اند.':'اختلاف بیشترین و کمترین مقدار · '+gap+' '+comparison.unit))
 }
 if(hits.length)items.forEach(({name,text},i)=>{
  const group=hits.filter(h=>h.docIndex===i);
  if(items.length>1)result.append(node('h3',(i+1).toLocaleString('fa-IR')+' · '+name));
  if(!group.length)result.append(node('p','جملهٔ مرتبط پیدا نشد.'));
  for(const {sentence,index} of group){
   const quote=node('p',sentence);quote.dir='auto';
   const jump=node('button','جملهٔ '+index.toLocaleString('fa-IR'));
   jump.className='secondary';jump.type='button';jump.title='نمایش در متن اصلی';
   jump.onclick=()=>{
    const range=AzadReader.locate(text,index),field=inputs()[i];
    if(!range||field?.value!==text)return;
    field.focus();field.setSelectionRange(...range);field.scrollIntoView({block:'center'})
   };
   result.append(jump,quote)
  }
 });
 $('resultStatus').scrollIntoView({block:'center'})
}
$('readSummary').onclick=()=>readText(true);
$('askLocal').onsubmit=e=>{e.preventDefault();readText(false)};
function snapshot(){
 return {version:1,docs:docs(),question:question.value,turns:turns.slice(),context:conversation.context()}
}
function openThread(saved,title){
 const restored=AzadReader.unpack(saved);
 if($('clear').disabled||!canReplace())return;
 $('idea').value='';$('prompt').value='';$('ownerChat').checked=false;go('chat');$('clear').click();
 replaceSources(saved.docs);conversation=restored.session;
 question.value=saved.question;$('threadName').value=title;
 const topic=saved.context.words.join(' ');
 for(const t of restored.turns)remember({topic,hits:t.hits},t.q);
 $('readerHistory').open=!!turns.length;
 $('resultStatus').textContent='گفتگو باز شد. حالا سؤال بعدی رو بپرس.';
 question.focus();question.select()
}
$('storeThread').onclick=async()=>{
 if(!validDocs())return;
 if(!owner){show('projects');tell('وارد حساب شو و برای ذخیره به گفتگو برگرد.');return}
 const conversation=snapshot(),rev=epoch;
 const title=($('threadName').value.trim()||turns[0]?.q||docs()[0].name).slice(0,120);
 $('storeThread').disabled=true;
 try{
  AzadReader.unpack(conversation);
  requireOK(await table().insert({id:crypto.randomUUID(),title,kind:'text',prompt:'',conversation}));
  if(rev!==epoch)return;
  tell('نسخهٔ گفتگو در گالری خصوصی ذخیره شد.');refresh()
 }catch{tell('ذخیره انجام نشد. می‌توانی نسخهٔ متنی را روی دستگاه دانلود کنی.')}
 finally{$('storeThread').disabled=false}
};
$('exportThread').onclick=()=>{
 if(!validDocs())return;
 const data=snapshot(),{turns}=AzadReader.unpack(data);
 const body=data.docs.map((d,i)=>(i+1)+' · '+d.name+'\n'+d.text);
 for(const t of turns)body.push(t.q+'\n'+t.hits.map(h=>'['+data.docs[h.docIndex].name+' · '+h.index+'] '+h.sentence).join('\n'));
 if(data.question&&data.question!==turns.at(-1)?.q)body.push(data.question);
 const link=node('a','');link.href=URL.createObjectURL(new Blob(['\uFEFF',body.join('\n\n')],{type:'text/plain;charset=utf-8'}));
 link.download='azad-dialogue.txt';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000)
};

// Direct links to the studio may be the first visit to this origin.
if('serviceWorker' in navigator&&window.isSecureContext){
 navigator.serviceWorker.register('../sw.js',{scope:'../',updateViaCache:'none'}).catch(()=>{})
}
