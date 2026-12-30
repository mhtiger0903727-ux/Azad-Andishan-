"""Rebuild the rejected candidate in a separate directory for development evaluation.
python training/pqa-resize-replay.py model.json scratch-reader
node tests/pqa-score.cjs dev.json scratch-reader
"""
from pathlib import Path
import sys,shutil,json
model=Path(sys.argv[1]).read_text().strip()
assert len(json.loads(model))==86
dest=Path(sys.argv[2])
dest.mkdir(exist_ok=False)
shutil.copyfile('ai/workshop.js',dest/'workshop.js')
source=Path('ai/reader.js').read_text()
rule=r"""
 // Restore the subject of a complete opening definition, preserving the original evidence.
 function resizeAnswer(rows,question,result){
  const q=clean(question).trim().match(/^(.+?) (?:چیست|چیه)[؟?]?$/)
  if(!q||result.index!==1||result.answer.length<50||!rows[0])return result
  const row=rows[0],start=row.text.indexOf(result.answer)
  if(start<1||!/^\s*[.]?\s*$/.test(row.text.slice(start+result.answer.length)))return result
  const prefix=clean(row.text.slice(0,start)).trim()
  if(prefix!==q[1]||/[،؛:()«»]/.test(prefix)||/^یک /.test(clean(result.answer)))return result
  const pool=resizePool(rows,question,result)
  for(const z of pool)z.value=inferScore(resizeModel,z.features)
  pool.sort((a,b)=>b.value-a.value)
  const best=pool[0],old=pool.find(z=>z.answer===result.answer)
  if(!old||best.value<.3||best.value-old.value<.08||!best.answer.endsWith(result.answer)||
     !row.text.startsWith(best.answer))return result
  return {...result,answer:best.answer}
 }
"""
signature=' function passage(raw,question,baseline=false,retry=true){'
anchor='  // Revise evidence only.'
assert source.count(signature)==source.count(anchor)==1
source=source.replace(signature,' const resizeModel='+model+'\n'+rule+signature.replace('retry=true','retry=true,skipResize=false'))
source=source.replace(anchor,'  if(!baseline&&!short&&result?.sentence&&result.answer&&retry&&!skipResize)result=resizeAnswer(rows,question,result)\n'+anchor)
(dest/'reader.js').write_text(source)
