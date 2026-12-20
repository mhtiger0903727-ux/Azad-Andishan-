// Run after editing app.js. Keep the site script policy restricted to this exact build.
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const source=readFileSync('app.js','utf8').replace(/\r\n?/g,'\n');
if(/<\/script/i.test(source))throw Error('Unexpected closing script tag');
const hash=createHash('sha256').update(source).digest('base64');
const page=readFileSync('index.html','utf8');
const script=/<script id="homeRuntime">[\s\S]*?<\/script>/;
const policy=/script-src 'self'(?: 'sha256-[^']+')?/;
if(!script.test(page)||!policy.test(page))throw Error('Missing home runtime slot or policy');
writeFileSync('index.html',page.replace(policy,"script-src 'self' 'sha256-"+hash+"'")
 .replace(script,()=>'<script id="homeRuntime">'+source+'</script>'));
