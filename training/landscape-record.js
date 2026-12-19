const recordButton=el('record'),stopButton=el('stop'),download=el('film');
const format=window.MediaRecorder&&canvas.captureStream&&['video/webm','video/mp4'].find(type=>MediaRecorder.isTypeSupported(type));
let previewURL='',trackURL='';
const track=el('audioTrack'),story=el('story'),sceneList=el('sceneList');
function chooseTrack(file){
 track.pause();el('preview').pause();
 if(trackURL)URL.revokeObjectURL(trackURL);
 trackURL=file?URL.createObjectURL(file):'';
 if(file)track.src=trackURL;
 else{track.removeAttribute('src');track.load();el('songFile').value=''}
 track.hidden=!file;
 el('songName').textContent=file?file.name:'';
 for(const id of ['music','vocal','style','listen'])el(id).disabled=!!file;
 track.volume=+el('trackVolume').value/100
}
track.onerror=()=>{if(trackURL)el('songName').textContent='مرورگر این صدا را نمی‌خواند. فایل را عوض کن.'};
el('songFile').onchange=()=>chooseTrack(el('songFile').files[0]);
el('removeTrack').onclick=()=>chooseTrack(null);
el('trackVolume').oninput=()=>track.volume=+el('trackVolume').value/100;
function storyboard(){
 if(!model)throw Error('اول حالت سبک یا فایل مدل را انتخاب کن.');
 const lines=sceneList.value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
 if(lines.length<1||lines.length>8)throw Error('از یک تا هشت صحنه بنویس.');
 let total=0;
 const shots=lines.map((line,i)=>{
  const at=line.indexOf('|'),raw=line.slice(0,at).trim().replace(/[۰-۹٠-٩]/g,d=>String(d.charCodeAt(0)&15));
  const len=Number(raw),prompt=line.slice(at+1).trim();
  if(at<1||!/^\d+$/.test(raw)||!Number.isSafeInteger(total+len)||!len||!prompt)throw Error('خط '+(i+1)+' را مانند «۵ | شب مهتابی» بنویس.');
  total+=len;
  try{return {end:total,len,c:readLandscape(language,prompt)}}
  catch(e){throw Error('خط '+(i+1)+' · '+e.message)}
 });
 return {shots,total}
}
function verifyScenes(){
 try{
  const result=storyboard();
  el('storyHint').textContent=result.shots.length+' صحنه · '+result.total+' ثانیه برای هر دور';
  return result
 }catch(e){el('storyHint').textContent=e.message;return null}
}
el('testStory').onclick=verifyScenes;
sceneList.oninput=()=>{el('storyHint').textContent='برای اجرا، فهرست صحنه‌ها را فعال کن.'};

function soundOptions(){
 return {seed,vocal:el('vocal').value,weather:el('weather').value,style:el('style').value,nature:+el('nature').value/100,music:+el('music').value/100}
}
el('listen').onclick=()=>{
 const preview=el('preview');
 preview.pause();
 if(previewURL)URL.revokeObjectURL(previewURL);
 previewURL=URL.createObjectURL(new Blob([AzadSound.wav(AzadSound.render(soundOptions()))],{type:'audio/wav'}));
 preview.src=previewURL;preview.hidden=false;preview.play().catch(()=>{})
};
const until=el('untilStop'),bar=el('timeline');
until.onchange=story.onchange=()=>{
 el('duration').disabled=until.checked||story.checked;
 if(story.checked)verifyScenes()
};
function deliver(blob){
 if(parent!==window && location.protocol==='https:')parent.postMessage({type:'studio-file',blob,prompt:story.checked&&blob.type.startsWith('video/')?sceneList.value:el('prompt').value},location.origin)
}
el('save').addEventListener('click',()=>canvas.toBlob(deliver));
let movieURL='';
function unlockMovie(){
 recordButton.disabled=!format;
 if(!format)el('note').textContent='مرورگر فعلی ضبط فیلم را پشتیبانی نمی‌کند.'
}
recordButton.onclick=async()=>{
 const plan=story.checked?verifyScenes():null;
 if(story.checked&&!plan){el('sequence').open=true;el('note').textContent=el('storyHint').textContent;return}
 const seconds=until.checked?Infinity:plan?.total??Number(el('duration').value);
 if(!until.checked&&(!Number.isSafeInteger(seconds)||seconds<1)){el('note').textContent='مدت را به ثانیه و با عدد صحیح مثبت وارد کن.';return}
 if(!plan&&promptPending&&!applyPrompt()){
  el('note').textContent='ضبط شروع نشد. متن را اصلاح کن یا تنظیمات دستی را تغییر بده.';
  el('prompt').focus();return
 }
 const controls=Array.from(document.querySelectorAll('button,textarea,select,input')).filter(x=>!x.disabled&&x!==stopButton);
 controls.forEach(x=>x.disabled=true);
 const chunks=[],ctx=canvas.getContext('2d'),still=ctx.getImageData(0,0,600,400);
 let context,stream,recorder,animation,started,closed=false;
 const sources=[],beds=new Map();
 let lastWeather='',failure='ضبط کامل نشد. فضای دستگاه را بررسی کن.';
 let final=false,part=0,cut=60;
 const stamp=Date.now();
 function exportPart(){
  const blob=new Blob(chunks.splice(0),{type:format});
  const link=final?download:document.createElement('a');
  if(final&&movieURL)URL.revokeObjectURL(movieURL);
  link.href=URL.createObjectURL(blob);
  link.download='azad-'+stamp+'-'+(++part)+(format.includes('mp4')?'.mp4':'.webm');
  link.textContent='دانلود فیلم · بخش '+part;
  link.hidden=false;
  if(final)movieURL=link.href;
  else{
   const row=document.createElement('section'),remove=document.createElement('button');
   remove.textContent='حذف از فهرست';
   remove.onclick=()=>{URL.revokeObjectURL(link.href);row.remove()};
   row.append(link,remove);el('parts').append(row)
  }
  deliver(blob)
 }
 function finish(error){
  if(closed)return;
  closed=true;
  cancelAnimationFrame(animation);
  track.hidden=!trackURL;
  if(context)context.close().catch(()=>{});
  if(stream)stream.getTracks().forEach(track=>track.stop());
  controls.forEach(x=>x.disabled=false);stopButton.hidden=true;
  ctx.putImageData(still,0,0);
  document.removeEventListener('visibilitychange',background);
  bar.hidden=true;
  if(error||(!chunks.length&&!part)){el('note').textContent=failure;return}
  if(chunks.length)exportPart();
  el('note').textContent='فیلم آماده شد. پیش از ضبط دوباره، آن را ذخیره کن.'
 }
 function stop(){
  final=true;
  cancelAnimationFrame(animation);
  if(recorder&&recorder.state==='recording')recorder.stop();
  stopButton.hidden=true
 }
 function background(){if(document.hidden)stop()}
 try{
  el('preview').pause();track.pause();track.hidden=true;
  const opts=soundOptions(),file=el('songFile').files[0];
  if(opts.nature||opts.music||file){
   context=new AudioContext();
   await context.resume();
   if(context.state!=='running')throw Error('audio');
  }
  const c={mode:el('sky').selectedIndex,trees:el('trees').checked,sun:el('sun').checked,weather:el('weather').value,clouds:el('clouds').checked,forest:el('forest').checked};
  const shots=plan?.shots||[{end:seconds,len:seconds,c}];
  for(const [i,shot] of shots.entries()){
   el('note').textContent='آماده‌سازی صحنهٔ '+(i+1)+' از '+shots.length;
   if(plan)await new Promise(r=>setTimeout(r,0));
   shot.frame=movieFrames(landscape,model,shot.c,seed)
  }
  stream=canvas.captureStream(24);
  if(context){
   const dest=context.createMediaStreamDestination();
   const limiter=context.createDynamicsCompressor();limiter.connect(dest);
   function channel(buf,volume,repeat){
    const player=context.createBufferSource(),gain=context.createGain();
    gain.gain.value=volume;player.buffer=buf;player.loop=repeat;
    player.connect(gain);gain.connect(limiter);sources.push(player);return gain.gain
   }
   function generate(config){
    const data=AzadSound.render(config),buf=context.createBuffer(1,data.length,AzadSound.rate);
    buf.copyToChannel(data,0);return buf
   }
   if(file){
    failure='خواندن صدا ممکن نشد. WAV یا MP3 کوتاه‌تری انتخاب کن.';
    const buf=await context.decodeAudioData(await file.arrayBuffer());
    channel(buf,+el('trackVolume').value/100,el('loopTrack').checked);
    failure='ضبط کامل نشد. فضای دستگاه را بررسی کن.'
   }else if(opts.music)channel(generate({...opts,nature:0}),1,true);
   if(opts.nature)for(const {c} of shots){
    const weather=c.weather||'dry';
    if(!beds.has(weather))beds.set(weather,channel(generate({...opts,weather,music:0,vocal:'off'}),0,true))
   }
   stream.addTrack(dest.stream.getAudioTracks()[0])
  }
  if(document.hidden)throw Error('background');
  const mimeType=context&&MediaRecorder.isTypeSupported('video/webm;codecs=vp8,opus')?'video/webm;codecs=vp8,opus':format;
  recorder=new MediaRecorder(stream,{mimeType,videoBitsPerSecond:+el('bitrate').value,audioBitsPerSecond:128000});
  recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
  recorder.onstop=()=>{
   if(closed)return;
   if(final||!chunks.length){finish(!final);return}
   try{exportPart();recorder.start(1000)}catch{finish(true)}
  };recorder.onerror=()=>finish(true);
  stopButton.onclick=stop;
  document.addEventListener('visibilitychange',background);
  const draw=()=>{
   const elapsed=(performance.now()-started)/1000;
   if(elapsed>=seconds){stop();return}
   const local=plan?elapsed%plan.total:elapsed;
   const i=shots.findIndex(shot=>local<shot.end),shot=shots[i],weather=shot.c.weather||'dry';
   if(weather!==lastWeather){
    for(const [key,gain] of beds)gain.setTargetAtTime(+(key===weather),context.currentTime,.08);
    lastWeather=weather
   }
   const pixels=shot.frame(elapsed);
   const transition=Math.min(.65,shot.len*.4),remaining=shot.end-local;
   if(plan&&shots.length>1&&el('transition').value==='fade'&&remaining<transition&&(i+1<shots.length||until.checked)){
    const next=shots[(i+1)%shots.length].frame(elapsed),x=1-remaining/transition,w=x*x*(3-2*x);
    for(let k=0;k<pixels.length;k++)pixels[k]+=(next[k]-pixels[k])*w
   }
   ctx.putImageData(new ImageData(pixels,600,400),0,0);
   if(elapsed>=cut&&seconds-cut>0.5&&recorder.state==='recording'){cut+=60;recorder.stop()}
   if(!until.checked)bar.value=elapsed;
   el('note').textContent=(plan?'صحنهٔ '+(i+1)+' · ':'')+'در حال ضبط · '+Math.floor(elapsed)+' ثانیه'+(until.checked?' · تا توقف دستی':' · باقی‌مانده '+Math.ceil(seconds-elapsed)+' ثانیه');
   animation=requestAnimationFrame(draw)
  };
  bar.hidden=false;bar.removeAttribute('value');if(!until.checked)bar.max=seconds;
  recorder.start(1000);for(const source of sources)source.start();started=performance.now();stopButton.hidden=false;download.hidden=true;draw()
 }catch(e){finish(true)}
}
