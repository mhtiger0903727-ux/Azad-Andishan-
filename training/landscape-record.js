const recordButton=el('record'),stopButton=el('stop'),download=el('film');
const format=window.MediaRecorder&&canvas.captureStream&&['video/webm','video/mp4'].find(type=>MediaRecorder.isTypeSupported(type));
let previewURL='',trackURL='';
const track=el('audioTrack'),story=el('story'),sceneList=el('sceneList');
function chooseTrack(file){
 resetSync();if(model)unlockMovie();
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
  const result=syncedPlan(storyboard());
  el('storyHint').textContent=result.shots.length+' صحنه · '+Number(result.total.toFixed(2))+' ثانیه برای هر دور';
  return result
 }catch(e){el('storyHint').textContent=e.message;if(analysis)clipInfo.textContent=e.message;return null}
}
el('testStory').onclick=verifyScenes;
sceneList.oninput=()=>{if(analysis&&story.checked){verifyScenes();return}el('storyHint').textContent='برای اجرا، فهرست صحنه‌ها را فعال کن.'};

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
let analysis=null,analysisToken=0;
const lyric=el('lyricText'),wave=el('songWave'),clipInfo=el('clipInfo'),finished=el('finalPreview');
function resetSync(){
 analysis=null;analysisToken++;
 el('analyzeSong').disabled=false;
 wave.hidden=el('resetSync').hidden=true;
 clipInfo.textContent='زمان‌بندی دستی';
 el('duration').disabled=until.checked||story.checked
}
function syncedPlan(plan){
 if(!analysis)return plan;
 const fit=plan?ClipTimeline.fit(plan,analysis,true):null;
 const ctx=wave.getContext('2d'),energy=analysis.energy;
 ctx.clearRect(0,0,wave.width,wave.height);
 let max=.001;
 for(const v of energy)max=Math.max(max,v);
 ctx.fillStyle='#57d8c1';
 for(let i=0;i<250;i++){
  let peak=0;
  for(let j=Math.floor(i*energy.length/250);j<(i+1)*energy.length/250;j++)peak=Math.max(peak,energy[j]);
  const h=2+peak/max*100;ctx.fillRect(i*4,60-h/2,2,h)
 }
 ctx.fillStyle='#ffcb74';
 for(const shot of fit?.shots.slice(0,-1)||[])ctx.fillRect(1000*shot.end/analysis.duration-2,0,4,120);
 clipInfo.textContent=analysis.duration.toFixed(2)+' ثانیه · '+(fit?fit.matched+' تغییر صحنه روی ضرب از '+(fit.shots.length-1)+' مرز · زمان پایان صحنه‌ها '+fit.shots.map(s=>s.end.toFixed(2)).join('، '):'برای تغییر صحنه، فهرست صحنه‌ها را فعال کن.');
 return fit
}
el('resetSync').onclick=resetSync;
el('analyzeSong').onclick=async()=>{
 const file=el('songFile').files[0];
 if(!file){el('soundtrack').open=true;clipInfo.textContent='ابتدا یک فایل موسیقی انتخاب کن.';return}
 const token=++analysisToken;
 el('analyzeSong').disabled=true;recordButton.disabled=true;
 clipInfo.textContent='در حال تحلیل صدای انتخابی روی دستگاه…';
 let decoder;
 try{
  decoder=new OfflineAudioContext(2,1,24000);
  const buffer=await decoder.decodeAudioData(await file.arrayBuffer());
  if(token!==analysisToken)return;
  analysis=ClipTimeline.analyze(buffer);
  until.checked=false;el('duration').disabled=true;
  wave.hidden=el('resetSync').hidden=false;
  if(story.checked)verifyScenes();else syncedPlan(null)
 }catch{
  if(token===analysisToken){resetSync();clipInfo.textContent='خواندن آهنگ ممکن نشد. WAV یا MP3 را امتحان کن.'}
 }finally{
  if(token===analysisToken)el('analyzeSong').disabled=false;
  if(model&&!el('analyzeSong').disabled&&stopButton.hidden)unlockMovie()
 }
};
function cuePreview(){
 try{
  const list=ClipTimeline.cues(lyric.value,Infinity);
  el('cuePreview').textContent=ClipTimeline.current(list,track.currentTime);
  el('cueError').textContent=''
 }catch(e){el('cueError').textContent=e.message;el('cuePreview').textContent=''}
}
track.ontimeupdate=lyric.oninput=cuePreview;
el('chooseCues').onclick=()=>el('cueFile').click();
el('cueFile').onchange=async()=>{
 const file=el('cueFile').files[0];if(!file)return;
 el('cueFile').value='';
 try{
  if(file.size>64000)throw Error();
  const text=new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer());
  if(text.length>lyric.maxLength||text.includes('\0'))throw Error();
  if(lyric.value.trim()&&!confirm('متن فعلی با فایل انتخابی جایگزین شود؟'))return;
  lyric.value=text;cuePreview()
 }catch{el('cueError').textContent='فایل متنی UTF-8 با حداکثر ۱۶ هزار نویسه انتخاب کن.'}
};
el('markCue').onclick=()=>{
 if(!trackURL){el('cueError').textContent='اول آهنگت را انتخاب کن.';return}
 const at=lyric.selectionStart,start=at?lyric.value.lastIndexOf('\n',at-1)+1:0;
 const line=lyric.value.slice(start).split('\n')[0];
 const next=ClipTimeline.stamp(track.currentTime)+' '+line.replace(/^\s*\[[^\]]+\]\s*/,'');
 if(lyric.value.length-line.length+next.length>lyric.maxLength)return;
 lyric.setRangeText(next,start,start+line.length,'end');
 const offset=Math.min(lyric.value.length,start+next.length+1);
 lyric.setSelectionRange(offset,offset);
 cuePreview()
};
el('saveCues').onclick=()=>{
 try{
  if(!ClipTimeline.cues(lyric.value,Infinity).length)throw Error('متن ترانه را وارد کن.');
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob([lyric.value],{type:'text/plain;charset=utf-8'}));
  link.download='azad-lyrics.lrc';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000)
 }catch(e){el('cueError').textContent=e.message}
};
const footage=el('footage'),reel=el('reel');
function clearFootage(){
 story.disabled=false;
 reel.pause();
 if(reel.src)URL.revokeObjectURL(reel.src);
 reel.removeAttribute('src');reel.load();reel.hidden=true;
 el('footageInfo').textContent='';
 el('removeFootage').hidden=true
}
el('removeFootage').onclick=()=>{clearFootage();footage.value=''};
footage.onchange=()=>{
 clearFootage();
 const file=footage.files[0];if(!file)return;
 story.checked=false;story.disabled=true;story.onchange();
 el('removeFootage').hidden=false;
 el('footageInfo').textContent='در حال خواندن فیلم…';
 reel.src=URL.createObjectURL(file)
};
reel.onloadeddata=()=>{
 reel.hidden=false;
 el('footageInfo').textContent=reel.videoWidth+' × '+reel.videoHeight+' · '+(Number.isFinite(reel.duration)?reel.duration.toFixed(2)+' ثانیه':'مدت نامشخص');
 if(!analysis&&!story.checked&&Number.isFinite(reel.duration))el('duration').value=Math.ceil(reel.duration)
};
reel.onerror=()=>{if(footage.files.length)el('footageInfo').textContent='این فیلم قابل پخش نیست. فایل دیگری انتخاب کن.'};
function checkFootage(){
 if(!footage.files.length)return false;
 if(reel.error||reel.readyState<2)throw Error('صبر کن تا فیلم آماده شود یا فایل دیگری انتخاب کن.');
 return true
}
function videoOutput(input=canvas){
 const [w,h]={native:[600,400],full:[1080,1920],hd:[1920,1080],portrait:[720,1280],wide:[1280,720],square:[720,720]}[el('frameShape').value];
 const output=document.createElement('canvas');output.width=w;output.height=h;
 const ctx=output.getContext('2d'),iw=input.videoWidth||input.width,ih=input.videoHeight||input.height;
 const scale=(el('framing').value==='contain'?Math.min:Math.max)(w/iw,h/ih);
 ctx.imageSmoothingQuality='high';
 return {output,render(text){
  ctx.fillStyle='#06121e';ctx.fillRect(0,0,w,h);
  ctx.drawImage(input,(w-iw*scale)/2,(h-ih*scale)/2,iw*scale,ih*scale);
  ClipTimeline.caption(ctx,text,el('captionPosition').value,el('captionColor').value)
 }}
}
el('previewFrame').onclick=()=>{
 try{
  if(!model)throw Error('اول حالت سبک یا فایل مدل را انتخاب کن.');
  const live=checkFootage(),t=live?reel.currentTime:track.currentTime,plan=!live&&story.checked?syncedPlan(storyboard()):null;
  const cues=ClipTimeline.cues(lyric.value,analysis?.duration??Infinity);
  let input=canvas;
  if(live)input=reel;
  else if(plan){
   const shot=plan.shots.find(s=>t%plan.total<s.end);
   input=document.createElement('canvas');input.width=600;input.height=400;
   const pixels=movieFrames(landscape,model,shot.c,seed)(t);
   input.getContext('2d').putImageData(new ImageData(pixels,600,400),0,0)
  }else if(promptPending&&!applyPrompt())throw Error(el('feedback').textContent);
  const video=videoOutput(input);
  video.render(ClipTimeline.current(cues,t));
  el('frameView').replaceChildren(video.output);el('cueError').textContent=''
 }catch(e){el('cueError').textContent=e.message}
};
until.onchange=story.onchange=()=>{
 el('duration').disabled=until.checked||story.checked||!!analysis;
 if(story.checked)verifyScenes();else if(analysis)syncedPlan(null)
};
function deliver(blob){
 if(parent!==window && location.protocol==='https:')parent.postMessage({type:'studio-file',blob,prompt:blob.type.startsWith('video/')&&footage.files.length?'فیلم شخصی':story.checked&&blob.type.startsWith('video/')?sceneList.value:el('prompt').value},location.origin)
}
el('save').addEventListener('click',()=>canvas.toBlob(deliver));
let movieURL='';
function unlockMovie(){
 recordButton.disabled=!format;
 if(!format)el('note').textContent='مرورگر فعلی ضبط فیلم را پشتیبانی نمی‌کند.'
}
recordButton.onclick=async()=>{
 let live;
 try{live=checkFootage()}catch(e){el('note').textContent=e.message;return}
 const plan=!live&&story.checked?verifyScenes():null;
 if(!live&&story.checked&&!plan){el('sequence').open=true;el('note').textContent=el('storyHint').textContent;return}
 const cycle=analysis?.duration??plan?.total??Number(el('duration').value);
 const seconds=until.checked?Infinity:cycle;
 let cues;
 try{cues=ClipTimeline.cues(lyric.value,until.checked&&!analysis?Infinity:cycle)}
 catch(e){el('clipPanel').open=true;el('cueError').textContent=e.message;el('note').textContent=e.message;return}
 if(!until.checked&&!analysis&&(!Number.isSafeInteger(seconds)||seconds<1)){el('note').textContent='مدت را به ثانیه و با عدد صحیح مثبت وارد کن.';return}
 if(!live&&!plan&&promptPending&&!applyPrompt()){
  el('note').textContent='ضبط شروع نشد. متن را اصلاح کن یا تنظیمات دستی را تغییر بده.';
  el('prompt').focus();return
 }
 const controls=Array.from(document.querySelectorAll('button,textarea,select,input')).filter(x=>!x.disabled&&x!==stopButton);
 controls.forEach(x=>x.disabled=true);
 finished.pause();finished.hidden=true;download.hidden=true;
 const video=videoOutput(live?reel:canvas);
 el('frameView').replaceChildren(video.output);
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
  if(final){movieURL=link.href;finished.src=movieURL;finished.hidden=false}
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
  if(live){reel.pause();reel.controls=true;reel.hidden=false}
  track.hidden=!trackURL;el('frameView').replaceChildren();
  if(context)context.close().catch(()=>{});
  if(stream)stream.getTracks().forEach(track=>track.stop());
  controls.forEach(x=>x.disabled=false);stopButton.hidden=true;
  ctx.putImageData(still,0,0);
  document.removeEventListener('visibilitychange',background);
  bar.hidden=true;
  if(error||(!chunks.length&&!part)){finished.hidden=download.hidden=!movieURL;el('note').textContent=failure;return}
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
   if(!live)shot.frame=movieFrames(landscape,model,shot.c,seed)
  }
  stream=video.output.captureStream(24);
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
    channel(buf,+el('trackVolume').value/100,el('loopTrack').checked||!!analysis&&until.checked);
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
   const elapsed=context?context.currentTime-started:(performance.now()-started)/1000;
   if(elapsed>=seconds){stop();return}
   const local=plan?elapsed%plan.total:elapsed;
   const i=shots.findIndex(shot=>local<shot.end),shot=shots[i],weather=shot.c.weather||'dry';
   if(weather!==lastWeather){
    for(const [key,gain] of beds)gain.setTargetAtTime(+(key===weather),context.currentTime,.08);
    lastWeather=weather
   }
   if(live&&reel.error){failure='پخش فیلم قطع شد.';finish(true);return}
   if(!live){
   const pixels=shot.frame(elapsed);
   const transition=Math.min(.65,shot.len*.4),remaining=shot.end-local;
   if(plan&&shots.length>1&&el('transition').value==='fade'&&remaining<transition&&(i+1<shots.length||until.checked)){
    const next=shots[(i+1)%shots.length].frame(elapsed),x=1-remaining/transition,w=x*x*(3-2*x);
    for(let k=0;k<pixels.length;k++)pixels[k]+=(next[k]-pixels[k])*w
   }
   ctx.putImageData(new ImageData(pixels,600,400),0,0);
   }
   const cueTime=until.checked&&analysis?elapsed%cycle:elapsed;
   video.render(ClipTimeline.current(cues,cueTime));
   if(elapsed>=cut&&seconds-cut>0.5&&recorder.state==='recording'){cut+=60;recorder.stop()}
   if(!until.checked)bar.value=elapsed;
   el('note').textContent=(plan?'صحنهٔ '+(i+1)+' · ':'')+'در حال ضبط · '+Math.floor(elapsed)+' ثانیه'+(until.checked?' · تا توقف دستی':' · باقی‌مانده '+Math.ceil(seconds-elapsed)+' ثانیه');
   animation=requestAnimationFrame(draw)
  };
  bar.hidden=false;bar.removeAttribute('value');if(!until.checked)bar.max=seconds;
  if(live){
   reel.pause();reel.controls=false;reel.muted=true;reel.currentTime=0;
   failure='پخش فیلم ممکن نشد. فیلم دیگری انتخاب کن.';
   await reel.play();
   if(document.hidden){finish(true);return}
   failure='ضبط کامل نشد. فضای دستگاه را بررسی کن.'
  }
  recorder.start(1000);started=context?context.currentTime:performance.now();for(const source of sources)source.start(started);stopButton.hidden=false;draw()
 }catch(e){finish(true)}
}
