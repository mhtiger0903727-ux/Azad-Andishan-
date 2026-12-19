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
let movieURL='';
function unlockMovie(){
 recordButton.disabled=!format;
 if(!format)el('note').textContent='مرورگر فعلی ضبط فیلم را پشتیبانی نمی‌کند.'
}
recordButton.onclick=async()=>{
 const seconds=Number(el('duration').value);
 if(!Number.isSafeInteger(seconds)||seconds<1){el('note').textContent='مدت را به ثانیه و با عدد صحیح مثبت وارد کن.';return}
 if(promptPending&&!applyPrompt()){
  el('note').textContent='ضبط شروع نشد. متن را اصلاح کن یا تنظیمات دستی را تغییر بده.';
  el('prompt').focus();return
 }
 const controls=Array.from(document.querySelectorAll('button,textarea,select,input')).filter(x=>!x.disabled&&x!==stopButton);
 controls.forEach(x=>x.disabled=true);
 const chunks=[],ctx=canvas.getContext('2d'),still=ctx.getImageData(0,0,600,400);
 let context,source,stream,recorder,animation,started,closed=false;
 function finish(error){
  if(closed)return;
  closed=true;
  cancelAnimationFrame(animation);
  if(context)context.close().catch(()=>{});
  if(stream)stream.getTracks().forEach(track=>track.stop());
  controls.forEach(x=>x.disabled=false);stopButton.hidden=true;
  ctx.putImageData(still,0,0);
  document.removeEventListener('visibilitychange',background);
  if(error||!chunks.length){el('note').textContent='ضبط کامل نشد. مدت کوتاه‌تری را امتحان کن.';return}
  if(movieURL)URL.revokeObjectURL(movieURL);
  movieURL=URL.createObjectURL(new Blob(chunks,{type:format}));
  download.href=movieURL;download.download='azad-film.'+(format.includes('mp4')?'mp4':'webm');
  download.hidden=false;
  el('note').textContent='فیلم آماده شد. پیش از ضبط دوباره، آن را ذخیره کن.'
 }
 function stop(){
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
  recorder=new MediaRecorder(stream,{mimeType,videoBitsPerSecond:3000000,audioBitsPerSecond:128000});
  recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
  recorder.onstop=()=>finish(false);recorder.onerror=()=>finish(true);
  stopButton.onclick=stop;
  document.addEventListener('visibilitychange',background);
  const draw=()=>{
   const elapsed=(performance.now()-started)/1000;
   if(elapsed>=seconds){stop();return}
   ctx.putImageData(new ImageData(frame(elapsed),600,400),0,0);
   el('note').textContent='در حال ضبط · '+Math.floor(elapsed)+' از '+seconds+' ثانیه';
   animation=requestAnimationFrame(draw)
  };
  recorder.start(1000);if(source)source.start();started=performance.now();stopButton.hidden=false;download.hidden=true;draw()
 }catch(e){finish(true)}
}
