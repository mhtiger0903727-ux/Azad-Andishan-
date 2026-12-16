'use strict';
(() => {
const origin='https://azadandishan.com', api='https://ouqojodxcipwfmdywmsb.supabase.co/rest/v1/music_tracks', publicKey='sb_publishable_Ne_99-zqSB9ln1k3XRfbvA_WyxZPhKK';
const $=id=>document.getElementById(id);
const uuid=v=>/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v||'');
const params=new URLSearchParams(location.search),artistWanted=params.get('artist'),albumWanted=params.get('album'),shortWanted=params.get('t');
function decodeShort(value){try{if(!/^[A-Za-z0-9_-]{22}$/.test(value||''))return '';const raw=atob(value.replace(/-/g,'+').replace(/_/g,'/')+'==');if(raw.length!==16)return '';const h=Array.from(raw,c=>c.charCodeAt(0).toString(16).padStart(2,'0')).join('');return h.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/,'$1-$2-$3-$4-$5');}catch{return '';}}
const wanted=params.get('track')??(shortWanted===null?null:decodeShort(shortWanted));
const urlFor=id=>origin+'/music/?track='+id;
const playerFor=id=>'/?song='+id+'#musicSection';
function node(tag,text){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n;}
// BEGIN LYRICS SEARCH CORE
function parseTimedLyrics(value){
 const plain=[],timed=[];
 for(const raw of String(value||'').split(/\r?\n/)){
  const line=raw.replace(/[۰-۹]/g,c=>String(c.charCodeAt(0)-1776)).replace(/[٠-٩]/g,c=>String(c.charCodeAt(0)-1632));
  const tags=line.match(/^(?:\[\d{1,3}:[0-5]\d(?:[.:]\d{1,3})?\])+/)?.[0];
  if(!tags){plain.push(raw);continue;}
  const text=raw.slice(tags.length).trim();plain.push(text);
  for(const match of tags.matchAll(/\[(\d{1,3}):([0-5]\d)(?:[.:](\d{1,3}))?\]/g)){
   timed.push({time:Number(match[1])*60+Number(match[2])+Number('0.'+(match[3]||'0')),text});
  }
 }
 timed.sort((a,b)=>a.time-b.time);
 return {plain:plain.join('\n'),timed};
}
function normalizeLyrics(value){
 return String(value||'').normalize('NFKC').toLowerCase().replace(/[يى]/g,'ی').replace(/ك/g,'ک').replace(/[أإٱ]/g,'ا').replace(/[ًٌٍَُِّْـٰ]/g,'').replace(/[\u200c\u200d]/g,' ').replace(/[^\p{L}\p{N}]+/gu,' ').trim().replace(/\s+/g,' ');
}
function lyricScore(t,query){
 const q=normalizeLyrics(query);if(!q)return 1;
 const title=normalizeLyrics([t.title,t.artist,t.album,t.genre].filter(Boolean).join(' '));
 const lyrics=normalizeLyrics(parseTimedLyrics(t.lyrics).plain);
 const compact=s=>s.replace(/ /g,'');
 if(title.includes(q)||compact(title).includes(compact(q)))return 100;
 if(lyrics.includes(q)||compact(lyrics).includes(compact(q)))return 80;
 const words=[...new Set(q.split(' ').filter(w=>w.length>=2))];
 if(words.length<2)return 0;
 const set=new Set((title+' '+lyrics).split(' '));
 const hits=words.filter(w=>set.has(w)).length;
 return hits>=2&&hits/words.length>=.6?Math.round(hits/words.length*50):0;
}
// END LYRICS SEARCH CORE
function meta(name,value){let m=document.querySelector('meta[name="'+name+'"]');if(!m){m=document.createElement('meta');m.name=name;document.head.append(m);}m.content=value;}
function canonical(url){let c=document.querySelector('link[rel="canonical"]');if(!c){c=document.createElement('link');c.rel='canonical';document.head.append(c);}c.href=url;}
function recordSchema(t){
 const s={'@context':'https://schema.org','@type':'MusicRecording',name:t.title,url:urlFor(t.id),inLanguage:'fa',byArtist:{'@type':'Person',name:t.artist},recordingOf:{'@type':'MusicComposition',name:t.title}};
 if(t.lyrics)s.recordingOf.lyrics={'@type':'CreativeWork',text:parseTimedLyrics(t.lyrics).plain,inLanguage:'fa'};
 if(t.album)s.inAlbum={'@type':'MusicAlbum',name:t.album};
 if(t.genre)s.genre=t.genre;
 if(t.release_date)s.datePublished=t.release_date;
 if(t.description)s.description=t.description;
 const script=node('script');script.type='application/ld+json';script.id='trackSchema';script.textContent=JSON.stringify(s).replace(/</g,'\\u003c');document.head.append(script);
}
async function request(params){
 const url=new URL(api);for(const [k,v] of Object.entries(params))url.searchParams.set(k,v);
 for(let i=0;i<2;i++){
  const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),10000);
  try{
   const r=await fetch(url,{headers:{apikey:publicKey,Accept:'application/json'},cache:'no-store',signal:ctrl.signal});
   if(!r.ok)throw Error('http '+r.status);
   const rows=await r.json();if(!Array.isArray(rows))throw Error('invalid response');
   return rows.filter(t=>t.published===true&&uuid(t.id));
  }catch(e){if(i===1)throw e;}finally{clearTimeout(timer);}
 }
}
const fields='id,title,artist,album,genre,release_date,lyrics,description,credits,published,artist_bio,album_description,seo_title,seo_description';
async function listTracks(){
 const all=[];
 for(let offset=0;;offset+=100){
  const rows=await request({select:fields,published:'eq.true',order:'created_at.desc,id.desc',limit:'100',offset:String(offset)});
  all.push(...rows);if(rows.length<100)return all;
 }
}
function trackCard(t){const a=node('article'),h=node('h2'),link=node('a','متن آهنگ '+t.title);link.href=urlFor(t.id);h.append(link);a.append(h,node('p',[t.artist,t.album,t.genre].filter(Boolean).join(' · ')));return a;}
let catalog=[],busy=false;
function renderCatalog(){
 const q=$('query').value;
 const matched=catalog.map(t=>({t,score:lyricScore(t,q)})).filter(x=>x.score>0).sort((a,b)=>b.score-a.score);
 $('tracks').replaceChildren(...matched.map(x=>trackCard(x.t)));
 $('catalogStatus').textContent=matched.length?matched.length.toLocaleString('fa-IR')+' آهنگ':q?'ترانه‌ای مطابق این عبارت پیدا نشد.':'هنوز آهنگی منتشر نشده است.';
}
function section(id,textId,value){$(id).hidden=!value;$(textId).textContent=value||'';}
function unavailable(){
 $('catalog').hidden=true;$('track').hidden=true;$('error').hidden=false;$('error').textContent='این آهنگ منتشر نشده یا دیگر در دسترس نیست.';
 document.title='آهنگ در دسترس نیست | آزاد اندیشان';meta('robots','noindex');
}
async function load(){
 if(busy)return;busy=true;$('retry').hidden=true;$('error').hidden=true;
 if(wanted!==null){$('catalog').hidden=true;$('track').hidden=true;$('error').hidden=false;$('error').textContent='در حال بارگذاری متن ترانه…';}
 try{
  if(wanted===null){
   catalog=await listTracks();
   if(artistWanted!==null||albumWanted!==null){
     const key=artistWanted!==null?'artist':'album',value=artistWanted??albumWanted;
     catalog=catalog.filter(t=>t[key]===value);
     canonical(origin+'/music/?'+key+'='+encodeURIComponent(value));
     document.title=(key==='artist'?'خواننده ':'آلبوم ')+value+' | آزاد اندیشان';
     const heading=$('catalog').querySelector('.intro h1'),intro=$('catalog').querySelector('.intro p');
     heading.textContent=(key==='artist'?'خواننده: ':'آلبوم: ')+value;
     const desc=key==='artist'?catalog.find(t=>t.artist_bio)?.artist_bio:catalog.find(t=>t.album_description)?.album_description;
     intro.textContent=desc||'فهرست آثار منتشرشده';meta('description',intro.textContent.slice(0,320));
     if(!catalog.length)meta('robots','noindex');
   }else canonical(origin+'/music/');
   $('query').disabled=false;renderCatalog();
  }else if(!uuid(wanted)){unavailable();}
  else{
   canonical(urlFor(wanted.toLowerCase()));
   const rows=await request({select:fields,published:'eq.true',id:'eq.'+wanted,limit:'1'});
   const t=rows[0];if(!t){unavailable();return;}
   $('error').hidden=true;$('track').hidden=false;
   $('trackTitle').textContent='متن آهنگ '+t.title;$('trackArtist').textContent=[t.artist,t.album,t.genre].filter(Boolean).join(' · ');
   $('listen').href=playerFor(t.id);
   section('wordsSection','words',parseTimedLyrics(t.lyrics).plain);section('aboutSection','aboutTrack',t.description);section('creditsSection','credits',t.credits);
   document.title=t.seo_title||('متن آهنگ '+t.title+' از '+t.artist+' | آزاد اندیشان');
   const excerpt=String(parseTimedLyrics(t.lyrics).plain||t.description||'').replace(/\s+/g,' ').trim().slice(0,120);
   meta('description',t.seo_description||('متن آهنگ '+t.title+' از '+t.artist+'؛ '+(excerpt?excerpt+' — ':'')+'پخش اثر در آزاد اندیشان.'));
   recordSchema(t);
   void request({select:'id,title,artist,album,genre,published',published:'eq.true',id:'neq.'+t.id,order:'created_at.desc,id.desc',limit:'12'}).then(others=>{$('related').replaceChildren(...others.map(trackCard));$('relatedSection').hidden=!others.length;}).catch(()=>{});
  }
 }catch{
  $('error').hidden=false;$('error').textContent='اتصال به فهرست آثار برقرار نشد. دوباره تلاش کنید.';$('retry').hidden=false;
  if(wanted===null){$('tracks').replaceChildren();$('catalogStatus').textContent='فهرست به‌روزرسانی نشد.';}
 }finally{busy=false;}
}
$('query').addEventListener('input',renderCatalog);$('retry').addEventListener('click',()=>void load());void load();
})();
