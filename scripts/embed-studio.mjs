// Rebuild after editing the studio UI, local tools or conversational model.
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const read=f=>{
 const src=readFileSync('ai/'+f,'utf8').replace(/\r\n?/g,'\n');
 // Preserve indentation in template literals, HTML and escaped multiline strings.
 return f.endsWith('.js')&&!src.includes(String.fromCharCode(96))&&!src.includes('\\\n')?src.replace(/^[ \t]+/gm,'').replace(/^\/\/[^\n]*$/gm,''):src
};
const digest=text=>"'sha256-"+createHash('sha256').update(text).digest('base64')+"'";
const css=read('studio.css')+'\n'+read('shell.css')+
 '\n#startup{font-size:.92rem;color:var(--muted);padding:8px;text-align:center}#startup a{color:var(--accent);padding:6px}#startup .recovery{visibility:hidden;animation:reveal 0s 6s forwards}@keyframes reveal{to{visibility:visible}}';
const sources=['local-search','dialogue-action','inference','persian-core','companion-model','companion','phrases','relations','listen','assistant','reader','workshop','brief','budget','reason','tune','sound'];
const block=name=>"(()=>{\n'use strict';\n"+read(name+'.js')+'\n})();';
const core=sources.map(name=>read(name+'.js')).join('\n;\n')+'\n;\n'+block('studio')+'\n'+block('shell')+
 "\ndocument.getElementById('startup').remove();";
const speech=read('spoken.js');
if(/<\/script/i.test(core+speech)||/<\/style/i.test(css))throw Error('Unsafe inline tag');
const html=read('studio.template.html')
 .replace('@STYLES@',()=>'<style>'+css+'</style>')
 .replace('@STYLE_HASH@',digest(css))
 .replace('@SCRIPT_HASHES@',[core,speech].map(digest).join(' '))
 .replace('@RUNTIME@',()=>'<script>'+core+'</script>\n<script>'+speech+'</script>');
if(process.argv.includes('--check')){
 if(html!==read('index.html'))throw Error('Run node scripts/embed-studio.mjs');
}else writeFileSync('ai/index.html',html);
