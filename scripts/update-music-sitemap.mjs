import {writeFile,rename} from 'node:fs/promises';
const base='https://azadandishan.com',endpoint='https://ouqojodxcipwfmdywmsb.supabase.co/rest/v1/music_tracks',key='sb_publishable_Ne_99-zqSB9ln1k3XRfbvA_WyxZPhKK';
const ids=new Set(),artists=new Set(),albums=new Set();
for(let offset=0;offset<100000;offset+=100){
 const u=new URL(endpoint);for(const [k,v] of Object.entries({select:'id,artist,album,published',published:'eq.true',order:'id.asc',limit:'100',offset:String(offset)}))u.searchParams.set(k,v);
 const res=await fetch(u,{headers:{apikey:key,Accept:'application/json'},signal:AbortSignal.timeout(20000)});
 if(!res.ok)throw Error('catalog HTTP '+res.status);
 const rows=await res.json();if(!Array.isArray(rows)||rows.some(t=>t.published!==true||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(t.id)))throw Error('invalid catalog');
 for(const t of rows){ids.add(t.id);if(t.artist)artists.add(t.artist);if(t.album)albums.add(t.album);}
 if(rows.length<100)break;
 if(offset>=99900)throw Error('catalog limit exceeded; refuse partial sitemap');
}
const urls=[base+'/',base+'/music/',...[...ids].sort().map(id=>base+'/music/?track='+id),...[...artists].sort().map(n=>base+'/music/?artist='+encodeURIComponent(n)),...[...albums].sort().map(n=>base+'/music/?album='+encodeURIComponent(n))];
if(urls.length>50000)throw Error('sitemap limit exceeded');
const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&apos;');
const xml='<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+urls.map(u=>'  <url><loc>'+esc(u)+'</loc></url>').join('\n')+'\n</urlset>\n';
await writeFile('sitemap.xml.tmp',xml,'utf8');await rename('sitemap.xml.tmp','sitemap.xml');console.log('Sitemap URLs:',urls.length);
