// Procedural geometry for the file-free studio. No packaged owner weights.
function simpleLandscape(){
 const ridges=Array.from({length:4},(_,j)=>Float32Array.from({length:720},(_,i)=>{
  const x=i/360-1;
  return Math.max(.02,Math.min(.98,.11+Math.abs(x)*.68+.107*Math.sin(7*x+2*j)+.048*Math.sin(17*x-j)+.023*Math.cos(37*x+j)+.012*Math.sin(83*x-j)))
 }));
 const masks=[0,1].map(body=>Float32Array.from({length:128*160},(_,i)=>{
  const x=(i%128+.5)/64-1,y=(Math.floor(i/128)+.5)/160;
  if(body)return Math.max(0,Math.min(1,64*(1-Math.hypot(x,2*y-1))+.5));
  let w=.047;
  for(let k=0;k<6;k++){
   const h=y-.012-.125*k;
   if(h>=0&&h<.196)w=Math.max(w,h*(1.55+.62*k))
  }
  return Math.max(0,Math.min(1,64*(w-Math.abs(x))+.5))
 }));
 return {ridges,masks}
}
el('quickStart').onclick=()=>{
 el('quickStart').disabled=picker.disabled=true;
 try{
  language=trainLandscapeWords(faFeatures);model=simpleLandscape();
  if(!promptPending||!applyPrompt())paint();
  el('new').disabled=false;el('apply').disabled=false;unlockMovie();
  el('modelBox').hidden=true;
  cacheNote.textContent='نسخهٔ سبک · تشخیص متن روی دستگاه و ترسیم با کد. برای انتخاب مدل خصوصی صفحه را تازه کن.'
 }catch{cacheNote.textContent='اجرای نسخهٔ سبک موفق نبود. فایل مدل را انتخاب کن.'}
 finally{el('quickStart').disabled=picker.disabled=false}
};
