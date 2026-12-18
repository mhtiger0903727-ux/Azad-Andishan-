const recordButton=el('record'),stopButton=el('stop'),download=el('film');
const format=window.MediaRecorder&&canvas.captureStream&&['video/webm;codecs=vp8','video/webm','video/mp4'].find(type=>MediaRecorder.isTypeSupported(type));
let movieURL='';
function unlockMovie(){
 recordButton.disabled=!format;
 if(!format)el('note').textContent='مرورگر فعلی ضبط فیلم را پشتیبانی نمی‌کند.'
}
recordButton.onclick=()=>{
 const seconds=Number(el('duration').value);
 if(!Number.isSafeInteger(seconds)||seconds<1){el('note').textContent='مدت را به ثانیه و با عدد صحیح مثبت وارد کن.';return}
 const controls=Array.from(document.querySelectorAll('button,textarea,select,input')).filter(x=>!x.disabled&&x!==stopButton);
 controls.forEach(x=>x.disabled=true);
 const chunks=[],ctx=canvas.getContext('2d'),still=ctx.getImageData(0,0,600,400);
 let stream,recorder,animation,started,closed=false;
 function finish(error){
  if(closed)return;
  closed=true;
  cancelAnimationFrame(animation);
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
  const c={mode:el('sky').selectedIndex,trees:el('trees').checked,sun:el('sun').checked,weather:el('weather').value,clouds:el('clouds').checked,forest:el('forest').checked};
  const frame=movieFrames(landscape,model,c,seed);
  stream=canvas.captureStream(24);
  recorder=new MediaRecorder(stream,{mimeType:format,videoBitsPerSecond:3000000});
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
  recorder.start(1000);started=performance.now();stopButton.hidden=false;download.hidden=true;draw()
 }catch(e){finish(true)}
}
