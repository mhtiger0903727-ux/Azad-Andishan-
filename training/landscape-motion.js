// Fixed geometry, time-dependent cloud and water samples, particles with stable trajectories.
function movieFrames(render,model,c,seed){
 const W=600,H=400,mask=new Uint8Array(W*H),cloud=new Float32Array(W*240*4);
 const base=render(model,c.mode,c.trees,seed,c.sun,{...c,motion:{mask,cloud}});
 // Crossfade the edges of the cloud texture before wrapping it.
 if(c.clouds)for(let y=0;y<240;y++)for(let x=0;x<80;x++){
  const a=4*(y*W+x),b=4*(y*W+W-1-x);
  const f=.25*(1+Math.cos(Math.PI*x/80));
  for(let k=0;k<4;k++){
   const delta=(cloud[b+k]-cloud[a+k])*f;
   cloud[a+k]+=delta;cloud[b+k]-=delta
  }
 }
 const rain=c.weather==='rain',snow=c.weather==='snow';
 let state=seed>>>0;
 const rand=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
 const particles=Array.from({length:rain?1500:snow?1050:0},()=>[rand()*W,rand()*430,rand(),rand()*6.28]);
 const wrap=(v,m)=>v-Math.floor(v/m)*m;
 return function frame(t){
  if(!Number.isFinite(t)||t<0)throw Error('Invalid video timestamp');
  const out=base.slice();
  if(c.clouds)for(let y=0;y<240;y++){
   const off=wrap(t*(rain?16:7)*(1-y/600),W),whole=Math.floor(off),w=off-whole;
   for(let x=0;x<W;x++){
    const i=y*W+x;if(mask[i]!==0)continue;
    const u=(x+whole)%W;
    const a=4*(y*W+u),b=4*(y*W+(u+1)%W);
    const alpha=(1-w)*cloud[a+3],beta=w*cloud[b+3];
    for(let j=0;j<3;j++)out[i*4+j]=base[i*4+j]*(1-alpha-beta)+cloud[a+j]*alpha+cloud[b+j]*beta
   }
  }
  for(let y=288;y<H;y++){
   const drift=3*Math.sin(y*.5+t*2.7)+1.6*Math.cos(y*1.1-t*3.2);
   for(let x=0;x<W;x++){
    const i=y*W+x;if(mask[i]!==3)continue;
    const dx=drift+1.6*Math.sin(x*.05+y*.45+t*2),u=Math.floor(dx),f=dx-u;
    const k=i+u;if(x+u<0||x+u>=599||mask[k]!==3||mask[k+1]!==3)continue;
    for(let j=0;j<3;j++)out[4*i+j]=(1-f)*base[4*k+j]+f*base[4*k+j+4]
   }
  }
  function dot(x,y,a){
   if(x<0||x>=W||y<0||y>=H)return;
   const i=(y*W+x)*4;
   for(let j=0;j<3;j++)out[i+j]+=((rain?197:243)+j*(rain?23:6)-out[i+j])*a
  }
  for(const [x0,y0,z,phase] of particles){
   const fall=t*(rain?290+280*z:21+44*z);
   const y=wrap(y0+fall,430)-20;
   const x=wrap(x0-(rain?.32:.16)*fall+(snow?10*Math.sin(phase+t*1.4):0),W);
   if(rain){
    const n=6+Math.floor(z*12);
    for(let j=0;j<n;j++){
     const u=x-.32*j,l=Math.floor(u),a=(.14+.27*z)*Math.sin(Math.PI*j/n);
     dot(l,Math.floor(y)+j,a*(1-u+l));dot(l+1,Math.floor(y)+j,a*(u-l))
    }
   }else{
    const r=.8+1.8*z**4;
    for(let j=-2;j<=2;j++)for(let k=-2;k<=2;k++){
     const u=Math.round(x)+j,v=Math.round(y)+k;
     dot(u,v,(.55+.45*z)*Math.min(1,Math.max(0,r-Math.hypot(u-x,v-y))))
    }
   }
  }
  return out
 }
}
if(typeof module!=='undefined')module.exports=movieFrames
