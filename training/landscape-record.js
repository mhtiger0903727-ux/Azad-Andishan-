const recordButton=el('record'),stopButton=el('stop'),download=el('film');
const format=window.MediaRecorder&&canvas.captureStream&&['video/webm','video/mp4'].find(type=>MediaRecorder.isTypeSupported(type));
let previewURL='';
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
until.onchange=()=>el('duration').disabled=until.checked;
function deliver(blob){
 if(parent!==window && location.protocol==='https:')parent.postMessage({type:'studio-file',blob,prompt:el('prompt').value},location.origin)
}
el('save').addEventListener('click',()=>canvas.toBlob(deliver));
let movieURL='';
function unlockMovie(){
 recordButton.disabled=!format;
 if(!format)el('note').textContent='مرورگر فعلی ضبط فیلم را پشتیبانی نمی‌کند.'
}
recordButton.onclick=async()=>{
 const seconds=until.checked?Infinity:Number(el('duration').value);
 if(!until.checked&&(!Number.isSafeInteger(seconds)||seconds<1)){el('note').textContent='مدت را به ثانیه و با عدد صحیح مثبت وارد کن.';return}
 if(promptPending&&!applyPrompt()){
  el('note').textContent='ضبط شروع نشد. متن را اصلاح کن یا تنظیمات دستی را تغییر بده.';
  el('prompt').focus();return
 }
 const controls=Array.from(document.querySelectorAll('button,textarea,select,input')).filter(x=>!x.disabled&&x!==stopButton);
 controls.forEach(x=>x.disabled=true);
 const chunks=[],ctx=canvas.getContext('2d'),still=ctx.getImageData(0,0,600,400);
 let context,source,stream,recorder,animation,started,closed=false;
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
  if(context)context.close().catch(()=>{});
  if(stream)stream.getTracks().forEach(track=>track.stop());
  controls.forEach(x=>x.disabled=false);stopButton.hidden=true;
  ctx.putImageData(still,0,0);
  document.removeEventListener('visibilitychange',background);
  bar.hidden=true;
  if(error||(!chunks.length&&!part)){el('note').textContent='ضبط کامل نشد. فضای دستگاه را بررسی کن.';return}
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
  el('preview').pause();
  const opts=soundOptions();
  if(opts.nature||opts.music){
   context=new AudioContext();
   await context.resume();
   if(context.state!=='running')throw Error('audio');
  }
  const c={mode:el('sky').selectedIndex,trees:el('trees').checked,sun:el('sun').checked,weather:el('weather').value,clouds:el('clouds').checked,forest:el('forest').checked};
  const frame=movieFrames(landscape,model,c,seed);
  stream=canvas.captureStream(24);
  if(context){
   const samples=AzadSound.render(opts),buf=context.createBuffer(1,samples.length,AzadSound.rate);
   buf.copyToChannel(samples,0);
   source=context.createBufferSource();source.buffer=buf;source.loop=true;
   const dest=context.createMediaStreamDestination();source.connect(dest);
   stream.addTrack(dest.stream.getAudioTracks()[0]);
  }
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
   ctx.putImageData(new ImageData(frame(elapsed),600,400),0,0);
   if(elapsed>=cut&&seconds-cut>0.5&&recorder.state==='recording'){cut+=60;recorder.stop()}
   if(!until.checked)bar.value=elapsed;
   el('note').textContent='در حال ضبط · '+Math.floor(elapsed)+' ثانیه'+(until.checked?' · تا توقف دستی':' · باقی‌مانده '+Math.ceil(seconds-elapsed)+' ثانیه');
   animation=requestAnimationFrame(draw)
  };
  bar.hidden=false;bar.removeAttribute('value');if(!until.checked)bar.max=seconds;
  recorder.start(1000);if(source)source.start();started=performance.now();stopButton.hidden=false;download.hidden=true;draw()
 }catch(e){finish(true)}
}
