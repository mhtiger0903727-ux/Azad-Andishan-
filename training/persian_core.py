"""Small Persian causal decoder, trained locally on original compositional examples."""
import os
os.environ['OPENBLAS_NUM_THREADS']='1'
import numpy as np
from pathlib import Path
import json,base64,sys
# Each column provides a training clause for a different writing task.
places=[
 ('باران','باران شیشه را خط می‌انداخت.','بارون به شیشه می‌زد','صدای بارون رو پشت پنجره تصور کن.'),
 ('دریا','موج‌ها تا پله‌های اسکله بالا آمده بودند.','دریا به صخره می‌خورد','به موجی فکر کن که به اسکله می‌خوره.'),
 ('قطار','قطار در آخرین ایستگاه ایستاد.','قطار کنار من وایساد','صدای ترمز قطار رو توی ذهنت بشنو.'),
 ('جنگل','مه لابه‌لای درخت‌ها می‌چرخید.','مه لای شاخه‌ها پیچید','چند لحظه جنگل مه‌آلود رو تصور کن.'),
 ('برف','برف رد پاها را پوشانده بود.','برف روی رد پام نشست','تصور کن برف داره رد پات رو می‌پوشونه.'),
 ('کوچه','چراغ آخر کوچه چشمک می‌زد.','چراغ کوچه روشن شد','نور چراغ آخر کوچه رو تصور کن.'),
 ('کافه','کافه داشت تعطیل می‌شد.','کافه پر از بوی قهوه بود','بوی قهوه رو توی یه کافه به یاد بیار.'),
 ('کوه','خورشید پشت قله پنهان شد.','خورشید پشت کوه خوابید','آخرین نور روی قله رو تصور کن.'),
 ('خانه','صدای کلید در راهرو پیچید.','صدای کلیدت پیچید','به صدای چرخیدن کلید توی قفل فکر کن.'),
 ('شب','ماه پشت ابرها پیدا شد.','ماه از پشت ابرا اومد','نور ماه رو پشت ابرها تصور کن.'),
 ('شهر','آخرین اتوبوس از میدان گذشت.','شهر توی دود گم شد','صدای آخرین اتوبوس شهر رو به یاد بیار.'),
 ('بهار','اولین شکوفه روی شاخه باز شد.','بهار به باغ برگشت','اولین شکوفهٔ بهار رو تصور کن.')]
items=[
 ('نامه','نامه‌ات را از جیبم بیرون آوردم.','نامه‌ت تو دستم لرزید','توی یه نامه از چی می‌نویسی؟'),
 ('عکس','پشت عکسمان یک تاریخ دیدم.','عکسمون از کیفم افتاد','اگه عکس بگیری، چی توی قاب می‌مونه؟'),
 ('گیتار','دستم را روی سیم‌های گیتار کشیدم.','گیتارمو بغل کردم','روی گیتار چه آهنگی می‌زنی؟'),
 ('صدا','پیام صوتی‌ات را دوباره شنیدم.','صدات تو گوشم پیچید','دوست داری صدای کی رو بشنوی؟'),
 ('خاطره','اولین دیدارمان را به یاد آوردم.','یاد تو از راه رسید','کدوم خاطره برات زنده می‌شه؟'),
 ('ساعت','ساعت مچی‌ام هنوز روی هفت مانده بود.','عقربه از نفس افتاد','دلت می‌خواد زمان کجا متوقف بشه؟'),
 ('کتاب','کتاب را از همان صفحه باز کردم.','کتابتو وا کردم','اولین جملهٔ کتابت چی می‌شه؟'),
 ('آهنگ','آهنگ قدیمی‌مان را زیر لب خواندم.','آهنگمون رو خوندم','کدوم آهنگ به این لحظه میاد؟'),
 ('چتر','چتر دونفره را باز کردم.','چتر تو رو وا کردم','زیر چتر کنار کی قدم می‌زنی؟'),
 ('قول','قولی را که داده بودم به یاد آوردم.','قول تو یادم افتاد','چه قولی به خودت می‌دی؟')]
moods=[
 ('امید','این بار راه برگشت را بلد بودم.','از ته این همه تردید / راه فردا رو دیدم','از یه شروع تازه برام بگو.'),
 ('دلتنگی','جای تو هنوز خالی بود.','دلم هواتو کرده / کجایی که ببینمت؟','از چیزی که جاش خالیه بگو.'),
 ('عشق','دستم را گرفتی و با هم رفتیم.','دست تو توی دستم / تموم دنیا رو دارم','از یک لحظهٔ صمیمی بگو.'),
 ('جدایی','این بار پشت سرم را نگاه نکردم.','از تو گذشتم آخر / بی‌تو به راه افتادم','از چیزی که پشت سر گذاشتی بگو.'),
 ('شادی','با هم زدیم زیر خنده.','خندیدمو رقصیدم / دنیا رو تازه دیدم','یه اتفاق کوچیک و خوشحال‌کننده رو تعریف کن.'),
 ('آرامش','نفس عمیقی کشیدم و همان‌جا ماندم.','چشمامو آروم بستم / با خودم آشتی کردم','از یه لحظهٔ آروم بگو.')]
modes=['داستان','ترانه','تمرین']
def corpus():
    import itertools
    for i,j,k,m in itertools.product(range(len(places)),range(len(items)),range(len(moods)),range(3)):
        fields=(places[i],items[j],moods[k])
        prompt=[modes[m]]+[x[0] for x in fields]+['>']
        answer=(' / ' if m==1 else ' ').join(x[m+1] for x in fields).split()+['$']
        yield (i*37+j*17+k*13)%11,prompt,answer
def softmax(x):
    v=np.exp(x-x.max(-1,keepdims=True))
    return v/v.sum(-1,keepdims=True)
def rms(x):
    r=1/np.sqrt((x*x).mean(-1,keepdims=True)+1e-5)
    y=x*r
    return y,lambda g:r*(g-y*(g*y).mean(-1,keepdims=True))
def mat(x,g):
    return x.reshape(-1,x.shape[-1]).T@g.reshape(-1,g.shape[-1])
def train(steps=1400):
    rng=np.random.default_rng(42)
    rows=list(corpus())
    vocab=sorted({w for _,q,a in rows for w in q+a})
    idx={w:i for i,w in enumerate(vocab)}
    train=[q+a for group,q,a in rows if group>=2]
    T=max(len(q+a) for _,q,a in rows)-1
    data=np.full((len(train),T+1),idx['$'],np.int32)
    for i,line in enumerate(train):data[i,:len(line)]=[idx[w] for w in line]
    d,h,L=48,4,2
    P={}
    def add(key,a,b,std=None):P[key]=rng.normal(0,std or a**-.5,(a,b)).astype('f')
    add('emb',len(vocab),d,.35);add('pos',T,d,.25)
    for l in range(L):
        for name,a,b in [('qkv',d,3*d),('out',d,d),('up',d,d*2),('down',2*d,d)]:add(str(l)+name,a,b)
    add('head',d,len(vocab))
    M={k:np.zeros_like(p) for k,p in P.items()};V={k:p.copy() for k,p in M.items()}
    mask=np.triu(np.full((T,T),-1e4,'f'),1)
    def layer(x,l,G):
        a,b,c,e=[str(l)+name for name in ('qkv','out','up','down')]
        batch=len(x)
        norm,back=rms(x)
        def pack(z):return z.transpose(0,2,1,3).reshape(batch,T,d)
        def heads(z):return z.reshape(batch,T,h,d//h).transpose(0,2,1,3)
        q,k,v=map(heads,np.split(norm@P[a],3,axis=-1))
        scale=(d//h)**-.5
        att=softmax((q@k.swapaxes(-1,-2))*scale+mask)
        z=pack(att@v)
        r=x+z@P[b]
        u,bk=rms(r)
        f=np.maximum(u@P[c],0)
        def backward(g):
            G[e]=mat(f,g)
            gf=(g@P[e].T)*(f>0)
            G[c]=mat(u,gf)
            gr=g+bk(gf@P[c].T)
            G[b]=mat(z,gr)
            gz=heads(gr@P[b].T)
            da=gz@v.swapaxes(-1,-2)
            ds=scale*att*(da-(da*att).sum(-1,keepdims=True))
            dv=np.concatenate([pack(ds@k),pack(ds.swapaxes(-1,-2)@q),pack(att.swapaxes(-1,-2)@gz)],axis=-1)
            G[a]=mat(norm,dv)
            return gr+back(dv@P[a].T)
        return r+f@P[e],backward
    print(len(vocab),T,len(train),sum(x.size for x in P.values()),flush=True)
    for step in range(1,steps+1):
        seq=data[rng.integers(len(data),size=32)]
        ids=seq[:,:-1]
        x=P['emb'][ids]+P['pos']
        G={};stack=[]
        for l in range(L):
            x,b=layer(x,l,G);stack.append(b)
        x,b=rms(x)
        active=(ids!=idx['$']);active[:,:4]=False
        X=x[active];y=seq[:,1:][active]
        probs=softmax(X@P['head'])
        if step==1 or step%200==0:print(step,-np.log(probs[np.arange(len(y)),y]).mean(),flush=True)
        probs[np.arange(len(y)),y]-=1
        probs/=len(y)
        G['head']=X.T@probs
        g=np.zeros_like(x);g[active]=probs@P['head'].T
        g=b(g)
        for f in reversed(stack):g=f(g)
        G['pos']=g.sum(0)
        G['emb']=np.zeros_like(P['emb']);np.add.at(G['emb'],ids,g)
        rate=.003*min(1,step/40)*(.1+.9*(1-step/steps)**.5)
        for key,p in P.items():
            M[key]=.9*M[key]+.1*G[key]
            V[key]=.99*V[key]+.01*G[key]**2
            p-=rate*(M[key]/(1-.9**step))/(np.sqrt(V[key]/(1-.99**step))+1e-8)
    def quant(p):
        scale=float(abs(p).max()/127)
        return [scale,base64.b64encode(np.rint(p/scale).astype('int8').tobytes()).decode()]
    obj=dict(version=1,width=d,heads=h,layers=L,context=T,vocab=vocab,weights={k:quant(p) for k,p in P.items()})
    return obj
if __name__=='__main__':
    Path(sys.argv[1]).write_text(json.dumps(train(),ensure_ascii=False,separators=(',',':')))
