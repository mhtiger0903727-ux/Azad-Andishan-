// Neural silhouettes are cached locally. Light, layout, reflection and grain use code.
function landscapeModel(p){
 const a=new Float64Array(48),b=new Float64Array(32),o=[0];
 function layer(x,w,b,out){
  for(let j=0;j<b.length;j++){
   let t=b[j];for(let i=0;i<x.length;i++)t+=x[i]*w[i][j];
   out[j]=out.length===1?t:Math.max(0,t);
  }
 }
 function predict(x,y,k){
  const v=[x,Math.abs(x),y];
  for(const t of [3,7,17,37,83])v.push(Math.sin(x*t),Math.cos(x*t));
  v.push(Math.sin(16*Math.PI*y),Math.cos(16*Math.PI*y));for(let i=0;i<6;i++)v.push(+(i===k));
  layer(v,p[0],p[1],a);layer(a,p[2],p[3],b);layer(b,p[4],p[5],o);
  return 1/(1+Math.exp(-o[0]));
 }
 const ridges=Array.from({length:4},(_,k)=>Array.from({length:720},(_,i)=>{
  let lo=0,hi=1;
  for(let n=0;n<10;n++){const m=(lo+hi)/2;if(predict(i/360-1,m,k)>.5)hi=m;else lo=m}
  return (lo+hi)/2
 }));
 const masks=[4,5].map(k=>Float32Array.from({length:128*160},(_,i)=>predict((i%128+.5)/64-1,(Math.floor(i/128)+.5)/160,k)));
 return {ridges,masks}
}
function landscape(model,mode,trees,seed,sun=true,{weather='dry',clouds=false,forest=false,motion=null}={}){
 let noiseSeed=(seed^0xad5379)>>>0;
 function random(){noiseSeed=(Math.imul(noiseSeed,1664525)+1013904223)>>>0;return noiseSeed/4294967296}
 const snow=weather==='snow',rain=weather==='rain';
 let state=seed>>>0;
 function rand(){state=(Math.imul(1664525,state)+1013904223)>>>0;return state/4294967296}
 const W=600,H=400,water=288, pixels=new Uint8ClampedArray(W*H*4);
 const colors=[
 ['37285b','ed7470','ffcf85','fff6c2','ca6371','944461','533051','281f40','14162c'],
 ['204f89','80c9dd','ffe2b1','ffffed','91b8bd','598c9d','305e76','1b4058','102737'],
 ['10112e','433c72','ce8290','fff3db','76547c','523e69','302d52','201f40','101226']
 ][mode].map(s=>s.match(/../g).map(t=>parseInt(t,16)));
 const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*Math.max(0,Math.min(1,t)));
 let layerId=0;
 function put(x,y,c,t=1){
  if(motion&&t>.08)motion.mask[y*W+x]=layerId;
  const i=(y*W+x)*4;for(let j=0;j<3;j++)pixels[i+j]+=(c[j]-pixels[i+j])*t;pixels[i+3]=255
 }
 if(rain||snow)colors.forEach((c,i)=>{
  if(i!==3)colors[i]=mix(c,mode===2?[51,63,92]:snow?[195,218,237]:[75,97,125],i<3?.56:.26)
 });
 const sx=150+Math.floor(rand()*300),sy=mode===0?146:90,r=mode===2?23:36;
 for(let y=0;y<water;y++){
  const sky=y<144?mix(colors[0],colors[1],y/144):mix(colors[1],colors[2],(y-144)/105);
  for(let x=0;x<W;x++){
   const u=(x-sx)/r,v=(y-sy)/r;
   const glow=sun ? .39*Math.exp(-(u*u+v*v)/8):0;
   put(x,y,mix(sky,colors[3],glow));
   if(mode===2&&y<130&&rand()<.002)put(x,y,colors[3],rand());
   if(sun&&Math.abs(u)<1&&Math.abs(v)<1)put(x,y,colors[3],model.masks[1][Math.floor((v+1)*80)*128+Math.floor((u+1)*64)])
  }
 }
 layerId=1;
 if(clouds){
  const grid=Float32Array.from({length:65536},random);
  function noise(x,y,period){
   const i=Math.floor(x),j=Math.floor(y),k=i%period+256*j,next=(i+1)%period+256*j;
   let u=x-i,v=y-j;u*=u*(3-2*u);v*=v*(3-2*v);
   return (grid[k]*(1-u)+grid[next]*u)*(1-v)+(grid[k+256]*(1-u)+grid[next+256]*u)*v
  }
  const shade=mode===2?[48,51,83]:rain?[60,76,103]:mode===0?[207,107,113]:[164,191,218];
  for(let y=0;y<240;y++)for(let x=0;x<W;x++){
   const u=x/120+1,v=y/48+1;
   const f=.5*noise(u,v,5)+.27*noise(u*2,v*2,10)+.14*noise(u*4,v*4,20)+.06*noise(u*8,v*8,40)+.03*noise(u*16,v*16,80);
   const opacity=Math.max(0,Math.min(.94,(f-(rain?.29:.41))*4));
   if(opacity){
    const c=mix(shade,colors[3],(f-.43)*(rain?.5:mode===2?.75:2.6));
    if(motion)motion.cloud.set([...c,opacity],4*(y*W+x));
    else put(x,y,c,opacity)
   }
  }
 }
 layerId=2;
 const shift=Math.floor(rand()*4);
 for(let l=0;l<4;l++){
  const ridge=model.ridges[(l+shift)%4],center=[80,510,20,590][l]+rand()*120-60;
  for(let x=0;x<W;x++){
   const index=Math.max(0,Math.min(719,Math.floor(360+(x-center)*.58)));
   const h=ridge[index];
   const start=Math.floor([86,125,186,230][l]+h*[176,142,96,60][l]+5*Math.sin(x/46+l));
   for(let y=start;y<water;y++)put(x,y,mix(colors[4+l],colors[2],.18*(y-start)/(water-start)))
  }
 }
 if(trees&&forest){
  for(let layer=0;layer<3;layer++){
   const tint=mix(colors[7],colors[2],.24-.09*layer);
   for(let x=0;x<W;x+=2+Math.floor(random()*4)){
    const h=12+Math.floor(random()*19+(2-layer)*(12+10*Math.sin(x/48+layer)));
    pine(x,water-1,h,tint)
   }
  }
 }
 layerId=3;
 for(let y=water;y<H;y++){
  const t=(y-water)/(H-water),off=(rand()-.5)*(6+55*t);
  for(let x=0;x<W;x++){
   const xx=Math.min(599,Math.max(0,Math.round(x+off+2*Math.sin(x/10+y))));
   const i=(Math.round(287-(y-water)*1.36+rand()*2-2)*W+xx)*4;
   const reflected=mix(Array.from(pixels.subarray(i,i+3)),colors[1],.25+.28*t);
   put(x,y,mix(reflected,colors[3],sun?Math.exp(-(((x+2*off-sx)/(17+40*t))**2))*(.2+.65*rand()):0))
  }
 }
 function pine(cx,base,h,c){
  const w=Math.ceil(h*.235);
  for(let j=0;j<h;j++)for(let dx=-w;dx<w;dx++){
   const x=cx+dx,y=base-h+j;
   if(x<0||x>=W||y<0||y>=H)continue;
   const ix=Math.floor((dx+w)*64/w),iy=Math.floor(j*160/h);
   const alpha=model.masks[0][iy*128+ix];
   if(alpha<.001)continue;
   const above=iy<6?0:model.masks[0][(iy-6)*128+ix];
   const coat=snow&&j<h*.84?(1-above)*(mode===2?.43:.77):0;
   put(x,y,coat?mix(c,[221,236,255],coat):c,alpha)
  }
 }
 layerId=2;
 for(let side=0;side<2;side++){
  const span=side?165:245;
  for(let j=0;j<span;j++){
   const x=side?599-j:j,base=Math.round(331+65*j/span+5*Math.sin(j/28));
   for(let y=base;y<H;y++)put(x,y,snow?mix(colors[8],[219,233,247],mode===2?.36:.8):colors[8]);
   if(trees&&rand()<(forest?.52:.19))pine(x,base+5,Math.round((1-j/span)*rand()*120+16),colors[8])
  }
  if(trees)pine(side?565:57,371,side?127:190,colors[8])
 }
 if(!motion&&(rain||snow)){
  const light=snow?[250,253,255]:[186,215,244];
  for(let n=0;n<(snow?1450:1820);n++){
   const x=Math.floor(random()*W),y=Math.floor(random()*H),depth=random();
   if(snow){
    const r=.5+depth**4*1.95;
    for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
     if(x+i<0||x+i>=W||y+j<0||y+j>=H)continue;
     put(x+i,y+j,light,(.4+.55*depth)*Math.max(0,Math.min(1,r-Math.hypot(i,j))))
    }
   }else{
    const length=4+Math.floor(depth*12);
    for(let i=0;i<length&&y+i<H;i++){
     const xx=x-.32*i,left=Math.floor(xx),alpha=(.14+.27*depth)*Math.sin(Math.PI*i/length);
     if(left>=0)put(left,y+i,light,alpha*(1-xx+left));
     if(left>=-1&&left+1<W)put(left+1,y+i,light,alpha*(xx-left))
    }
    if(y>water&&x>10&&x<W-10&&n%4===0)for(let i=-5;i<=5;i++)put(x+i,y,light,.3*(1-Math.abs(i)/6))
   }
  }
 }
 for(let i=0;i<pixels.length;i+=4){const n=(rand()-.5)*7;for(let j=0;j<3;j++)pixels[i+j]+=n}
 return pixels
}
if(typeof module!=='undefined')module.exports={landscape,landscapeModel}
