// Small supervised softmax classifier. Grammar isolates one requested attribute at a time.
function faWords(s){
 return s.normalize('NFKC').replace(/ي|ى/g,'ی').replace(/ك/g,'ک').replace(/[\u064b-\u065fـ]/g,'').replace(/\u200c/g,' ')
 .replace(/بی(ابر|باران|برف|جنگل|درخت|کاج|ماه|خورشید|آفتاب)/g,'بی $1').replace(/(کاج|ابر|درخت|کوه)ها/g,'$1 ها')
 .replace(/نمی (خوام|خواهم)/g,'نمی$1').replace(/می خوام/g,'میخوام')
 .replace(/بدون (درخت|کاج|ماه|خورشید|ابر|برف|باران|جنگل) و (ماه|خورشید|درخت|کاج|باران|برف|ابر|جنگل)(?= |$)(?! (?:نباش|نکش|نذار|نمی|نداشته|حذف))/g,'بدون $1 و بدون $2')
 .replace(/[،,؛.!؟]/g,' و ').trim().split(/\s+/).filter(Boolean)
}
const faSkip=new Set('و یک یه منظره منظره‌ای ای تصویر عکس بساز بکش بده لطفا میخوام می خواهم میخواهم برام برای من از در کنار نزدیک روی با به همراه میان بین دریاچه کوه کوهستان کوهستانی ها های آسمان آب آرام زیبا قشنگ هنگام وقت صحنه را رو نشان بده درست کن باشه باشد باشن باشند هم که تو توی اطراف طبیعت هوای هوا بارش پرپشت انبوه متراکم'.split(' '));
const faPre=['بدون','بی','فاقد'],faPost=['نباشه','نباشد','نباشن','نباشند','نکش','نذار','نداشته','نمیخوام','نمیخواهم','حذف'];
function faFeatures(word,neg){
 const f=['bias',neg?'neg':'pos'];
 const s='^'+word+'$';
 for(let i=0;i<s.length;i++)for(let n=2;n<=4&&i+n<=s.length;n++){
  const g=s.slice(i,i+n);f.push(g,(neg?'-':'+')+g)
 }
 return f
}
function faPredict(net,word,neg){
 const a=Array(15).fill(0);
 for(const key of faFeatures(word,neg)){
  const w=net.w[key];if(w)for(let i=0;i<15;i++)a[i]+=w[i]
 }
 const top=Math.max(...a);
 if(1/a.reduce((v,t)=>v+Math.exp(t-top),0)<.72)throw Error('این عبارت روشن نیست. از نمونه‌های زیر کمک بگیر.');
 return a.indexOf(top)
}
function readLandscape(net,text){
 const words=faWords(text);
 const fail=()=>{throw Error('زمان، درخت، ماه، خورشید، ابر، باران یا برف را بنویس.')};
 const conflict=()=>{throw Error('توضیحات با هم سازگار نیستند. زمان و اجزای منظره را بررسی کن.')};
 if(text.length>240)fail();
 const settings={};
 function set(k,v){if(k in settings&&settings[k]!==v)conflict();settings[k]=v}
 let pending=false;
 for(let i=0;i<words.length;i++){
  const w=words[i];
  if(faPre.includes(w)){if(pending)fail();pending=true;continue}
  if(faSkip.has(w)){if(pending)fail();continue}
  if(!net.vocab.includes(w))fail();
  if(['ها','های'].includes(words[i+1]))i++;
  if(words[i+1]==='رو'||words[i+1]==='را')i++;
  const post=faPost.includes(words[i+1]);
  if(post)i++;
  if(post&&pending)conflict();
  const neg=pending||post;pending=false;
  const label=faPredict(net,w,neg);
  if(label<3){if(neg)fail();set('mode',label)}
  else if(label<5)set('trees',label===3);
  else if(label>=7){
   const key=['rain','snow','clouds','forest'][Math.floor((label-7)/2)];
   set(key,label%2===1);
   if(key==='forest'&&!neg)set('trees',true)
  }
  else{
   set(/^(ماه|مهتاب)/.test(w)?'moon':'solar',label===5)
  }
 }
 if(pending||!Object.keys(settings).length)fail();
 if(settings.moon===true)set('mode',2);
 if(settings.solar===true&&settings.mode===2)conflict();
 const mode=settings.mode??(settings.moon===false&&settings.solar===undefined?2:0);
 if(settings.rain&&settings.snow)conflict();
 const wet=!!(settings.rain||settings.snow);
 if(wet&&settings.clouds===false)conflict();
 const result={mode,trees:settings.trees??(settings.forest!==false),sun:(mode===2?settings.moon:settings.solar)??!wet};
 if(wet)result.weather=settings.rain?'rain':'snow';
 if(settings.clouds||wet)result.clouds=true;
 if(settings.forest)result.forest=true;
 return result
}
if(typeof module!=='undefined')module.exports={faFeatures,readLandscape}
