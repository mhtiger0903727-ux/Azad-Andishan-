// Bounded public page reader for the research adapter. No browser, script
// execution, login, cookies, redirect following, or automatic link traversal.
const {domain,limits}=require('./research.cjs')
const hosts=new Set([
 'openstax.org','www.openstax.org','www.mathsisfun.com','mathsisfun.com',
 'www.khanacademy.org','science.nasa.gov','spaceplace.nasa.gov','www.nasa.gov','www.ncei.noaa.gov','www.nist.gov','itl.nist.gov','www.bipm.org',
 'www.usgs.gov','www.noaa.gov','oceanservice.noaa.gov','www.loc.gov',
 'www.britannica.com','medlineplus.gov','www.genome.gov',
 'www.archives.gov','blogs.loc.gov','guides.library.harvard.edu','guides.library.cornell.edu','education.nationalgeographic.org','open.lib.umn.edu','courses.grainger.illinois.edu','kb.wisc.edu','chem.libretexts.org','goldbook.iupac.org','www.eia.gov','www.energy.gov','www.cisco.com','www.ibm.com'
])
function plain(s){
 return s.replace(/<!--[\s\S]*?-->/g,' ')
  .replace(/<(script|style|template|noscript)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,' ')
  .replace(/<[^>]*>/g,' ')
  .replace(/&(amp|lt|gt|quot|apos|nbsp);/g,(_,n)=>({amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' '})[n])
  .replace(/\s+/g,' ').trim()
}
async function readPublicPage(url,options={},fetcher=globalThis.fetch){
 if(!domain(url)||!hosts.has(new URL(url).hostname))throw Error('Source host not approved')
 const maxBytes=Math.min(limits.maxBytes,options.maxBytes??limits.maxBytes)
 if(!Number.isSafeInteger(maxBytes)||maxBytes<1)throw Error('Invalid byte limit')
 if(typeof fetcher!=='function')throw Error('No authorized fetch implementation')
 const controller=new AbortController()
 const timer=setTimeout(()=>controller.abort(),8000)
 let stream
 try{
  const response=await fetcher(url,{method:'GET',redirect:'error',credentials:'omit',cache:'no-store',signal:controller.signal,
   headers:{Accept:'text/html,text/plain','Accept-Encoding':'identity'}})
  if(!response.ok||response.redirected||response.url!==url)throw Error('Rejected response or redirect')
  const type=response.headers.get('content-type')||''
  if(!/^text\/(html|plain)(?:\s*;|$)/i.test(type))throw Error('Unsupported content')
  const size=Number(response.headers.get('content-length'))
  if(Number.isFinite(size)&&size>maxBytes)throw Error('Response exceeds byte budget')
  if(!response.body)throw Error('No readable body')
  stream=response.body.getReader()
  let bytes=0,text=''
  const decoder=new TextDecoder()
  while(true){
   const {value,done}=await stream.read()
   if(done)break
   bytes+=value.byteLength
   if(bytes>maxBytes)throw Error('Response exceeds byte budget')
   text+=decoder.decode(value,{stream:true})
  }
  text+=decoder.decode()
  // Even the extracted text is not trusted and cannot promote a fact by itself.
  return {url,text:/^text\/html/i.test(type)?plain(text):text,status:'unverified',bytes}
 }finally{
  clearTimeout(timer)
  controller.abort()
  if(stream)try{await stream.cancel()}catch{}
 }
}
module.exports={readPublicPage}
