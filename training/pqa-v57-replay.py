"""Run from the v57 checkout with python training/pqa-v57-replay.py pqa_train.json.
Build and evaluate the experimental reader in a temporary directory.
"""
import json, os, re, shutil, subprocess, sys, tempfile
from pathlib import Path
root = Path(__file__).resolve().parents[1]
data = json.loads(Path(sys.argv[1]).read_text())['data']
if len(data) != 901:
    raise ValueError('Expected the 901 training articles')
with tempfile.TemporaryDirectory() as tmp:
    work = Path(tmp)
    (work/'ai').mkdir()
    (work/'training').mkdir()
    for path in ('ai/reader.js','ai/workshop.js','training/pqa-neighbors.cjs'):
        shutil.copy(root/path,work/path)
    def run(*args, **kwargs):
        subprocess.run(args,cwd=work,check=True,**kwargs)
    run('git','apply',root/'training/pqa-v57.patch')
    for name,part in [('fit',data[:780]),('dev',data[780:])]:
        (work/name).write_text(json.dumps({'data':part},ensure_ascii=False))
    run('node','training/pqa-neighbors.cjs','fit','features')
    with (work/'model').open('w') as stream:
        run(sys.executable,root/'training/pqa-fit.py','features','neighbors',stdout=stream)
    reader=work/'ai/reader.js'
    model=(work/'model').read_text().strip()
    code,count=re.subn(r' const neighborModel=.*',' const neighborModel='+model,reader.read_text())
    assert count==1 and len(json.loads(model))==101
    reader.write_text(code)
    run('node',root/'training/pqa-v57-check.cjs',env={**os.environ,'PQA_READER':str(reader)})
    run('node',root/'tests/pqa-score.cjs',work/'dev',work/'ai')
