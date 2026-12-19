// Timeline utilities shared by the standalone studio and the public page.
const ClipTimeline=(()=>{
 const digits=text=>text.replace(/[۰-۹٠-٩]/g,d=>String(d.charCodeAt(0)&15)).replace(/٫/g,'.');
 function cues(raw,duration){
  const list=[];
  for(const [i,line] of raw.split(/\r?\n/).entries()){
   if(!line.trim())continue;
   const match=line.trim().match(/^\[([^\]]+)\]\s*(.*)$/);
   const fields=match&&digits(match[1]).match(/^(\d{1,6}):([0-5]\d)(?:[.,](\d{1,3}))?$/);
   const time=fields?Number(fields[1])*60+Number(fields[2])+Number('0.'+(fields[3]||0)):NaN;
   if(!Number.isFinite(time)||time<=(list.at(-1)?.time??-1)||time>=duration)
    throw Error('زمان خط '+(i+1)+' را بررسی کن. زمان‌ها باید به ترتیب و داخل مدت فیلم باشند.');
   if(match[2].length>100)throw Error('متن خط '+(i+1)+' را به بخش‌های کوتاه‌تر تقسیم کن.');
   list.push({time,text:match[2]})
  }
  return list
 }
 function current(list,t){
  let a=0,b=list.length;
  while(a<b){const m=(a+b)>>1;if(list[m].time<=t)a=m+1;else b=m}
  return list[a-1]?.text||''
 }
 function stamp(t){
  const cs=Math.round(t*100),two=x=>String(x).padStart(2,'0');
  return '['+two(Math.floor(cs/6000))+':'+two(Math.floor(cs/100)%60)+'.'+two(cs%100)+']'
 }
 // Positive change in 10 ms RMS, compared against the local background.
 function analyze(buffer){
  const step=Math.max(1,Math.round(buffer.sampleRate/100)),n=Math.ceil(buffer.length/step);
  const energy=new Float32Array(n),flux=new Float32Array(n),peaks=[];
  const channels=Array.from({length:Math.min(buffer.numberOfChannels,2)},(_,i)=>buffer.getChannelData(i));
  for(let i=0;i<n;i++){
   let total=0;
   const end=Math.min(buffer.length,(i+1)*step);
   for(const a of channels)for(let k=i*step;k<end;k++)total+=a[k]*a[k];
   energy[i]=Math.sqrt(total/(channels.length*step));
   if(i>1)flux[i]=Math.max(0,energy[i]-Math.max(energy[i-1],energy[i-2]))
  }
  for(let i=2;i<n-1;i++){
   if(flux[i]<.003||flux[i]<flux[i-1]||flux[i]<=flux[i+1])continue;
   let sum=0;
   const start=Math.max(0,i-18),end=Math.min(n,i+19);
   for(let j=start;j<end;j++)sum+=flux[j];
   if(flux[i]<sum*3/(end-start))continue;
   const peak={time:i*step/buffer.sampleRate,strength:flux[i]},last=peaks.at(-1);
   if(last&&peak.time-last.time<.14){if(peak.strength>last.strength)peaks[peaks.length-1]=peak}
   else peaks.push(peak)
  }
  return {energy,peaks,duration:buffer.duration}
 }
 function fit(plan,analysis,snap){
  const total=analysis.duration;
  if(!Number.isFinite(total)||total<plan.shots.length*.3)throw Error('زمان آهنگ برای تعداد صحنه‌ها کوتاه است.');
  let start=0,matched=0;
  const shots=plan.shots.map((shot,i)=>{
   const last=i===plan.shots.length-1,target=shot.end*total/plan.total;
   let end=last?total:Math.max(start+.25,Math.min(target,total-.25*(plan.shots.length-1-i)));
   if(snap&&!last){
    const window=Math.min(.65,shot.len*total/plan.total*.35);
    let best=0;
    for(const peak of analysis.peaks){
     const dt=Math.abs(target-peak.time);
     if(dt>window||peak.time<start+.25||total-peak.time<.25*(plan.shots.length-i-1))continue;
     const score=peak.strength*(1-.8*dt/window);
     if(score>best){best=score;end=peak.time}
    }
    if(best)matched++
   }
   const len=end-start;start=end;return {...shot,end,len}
  });
  return {shots,total,matched}
 }
 function caption(ctx,text,position,color){
  if(!text)return;
  const {width:w,height:h}=ctx.canvas;
  const y=h*(position==='top'?.17:position==='middle'?.5:.82);
  ctx.save();ctx.direction=/[\u0600-\u06ff]/.test(text)?'rtl':'ltr';
  ctx.textAlign='center';ctx.textBaseline='middle';
  let size=Math.round(Math.min(w*.06,h*.068)),lines;
  do{
   ctx.font='bold '+size+'px Tahoma,Arial,sans-serif';
   lines=[''];
   for(const word of text.split(/\s+/)){
    const line=(lines.at(-1)+' '+word).trim();
    if(lines.at(-1)&&ctx.measureText(line).width>w*.84)lines.push(word);
    else lines[lines.length-1]=line
   }
   if(lines.length<=2||size<=14)break;
   size-=2
  }while(size>0);
  const height=size*1.52*lines.length;
  const grad=ctx.createLinearGradient(0,y-height,0,y+height);
  grad.addColorStop(0,'rgba(0,0,0,0)');grad.addColorStop(.5,'rgba(0,8,18,.62)');grad.addColorStop(1,'rgba(0,0,0,0)');
  ctx.fillStyle=grad;ctx.fillRect(0,y-height,w,2*height);
  ctx.shadowColor='#000';ctx.shadowBlur=5;ctx.fillStyle=color;
  lines.forEach((s,i)=>ctx.fillText(s,w/2,y+(i-(lines.length-1)/2)*size*1.45,w*.88));
  ctx.restore()
 }
 return {cues,current,stamp,analyze,fit,caption}
})();
if(typeof module!=='undefined')module.exports=ClipTimeline;
