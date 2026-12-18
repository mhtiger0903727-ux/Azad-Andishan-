"""Fixed bilingual routing benchmark authored independently of training templates."""
import argparse
from collections import Counter
import hashlib
import json
from pathlib import Path
from azad_planner import decide,predict,train_classifier,VERSION,TRAIN,TOPICS,clean

CASES={
"chat":[
"درود","سلام رفیق","چرا آسمان آبی است؟","چگونه عکس حرفه‌ای بگیرم؟","توضیح بده چطور فیلم بسازم","متن ترانه عاشقانه بنویس",
"یک داستان کوتاه بنویس","تحلیل این مسئله را انجام بده","hi","How to create a movie?","What is image generation?",
"Write lyrics for a winter song","Explain the difference between rivers and lakes","Analyze this poem",
],
"search":[
"برای تاریخچه شهر ساری جستجو کن","آخرین اخبار ایران","در وب این کتاب را پیدا کن","منابع علمی درباره انرژی را پیدا کن",
"وضعیت فعلی آب و هوا","Search for public information about volcanos","Look up the history of pottery",
"Find information about astronomy online","latest news about technology","browse the web for piano lessons",
],
"image":[
"از باغ گلستان یک تصویر بساز","پوستر یک جشن را طراحی کن","برای آلبوم یک کاور طراحی کن","یک نقاشی از جنگل بکش",
"تصویر یک کلبه تولید کن","Generate a poster for a school festival","Draw a picture of a red bicycle",
"Create an illustration of a library","Design cover art for an album","Make an image of a snowy mountain",
],
"video":[
"یک کلیپ سفر بساز","ویدئو از غروب تولید کن","فیلم کوتاه درباره کویر بساز","موزیک ویدئو برای قطعه جدید بساز",
"انیمیشن یک پرنده تولید کن","Create a video about a garden","Render an animation of a train",
"Make a music video for my new single","Produce a movie about space","Generate a clip of falling snow",
],
"music":[
"یک آهنگ شاد برای جشن بساز","ملودی آرام تولید کن","برای شعرم موسیقی بساز","ترانه‌ای درباره بهار بخوان",
"موزیک بی‌کلام خلق کن","Compose a melody for a wedding","Make a song about summer",
"Generate music with a piano","Sing a song about friendship","Produce a track for a festival",
],
"audio":[
"فایل صوتی را ویرایش کن","سرعت پخش آهنگ را تنظیم کن","اکولایزر صدای ضبط‌ شده را تنظیم کن","بلندی صدا را تغییر بده",
"تنظیم زیر و بم فایل صوتی","Edit the audio recording please","Adjust the volume of this wav",
"Change playback speed of my mp3","Adjust the pitch of a sound recording","Adjust tempo of this track",
],
"voice_conversion":[
"صدای خواننده این آهنگ را تغییر بده","صدای خواننده را تبدیل کن","تبدیل هویت صدای خواننده","صدای من را شبیه صدای دیگری کن",
"Clone the voice of a singer","Replace the singer voice in my recording","Voice conversion for a singer","Convert the voice identity of my recording",
],
"calculation":[
"حاصل ۱۲×(۵+۳)؟","محاسبه: 3/7","مقایسه: 2+3 و 2*3","27 زوج یا فرد؟","۰٫۱+۰٫۲",
"Calculate (7+9)*2","Compute 19/4","15 even or odd?","Compare: 7+2 and 3*4","(60-12)/8",
],
"clarify":[
"یک عکس و یک فیلم بساز","آهنگ و تصویر بساز","یه چیزی بساز لطفاً","عکس نساز","جستجو نکن","نمیخوام فیلم بساز",
"create a picture and a movie","make something for me","don't generate an image","do not search the web",
"make","asdf qqq","generate an image and a song","یک ویدیو و موسیقی تولید کن",
]
}

def benchmark():
    trained={clean(t.format(x=x)) for ts in TRAIN.values() for t in ts for x in (TOPICS if "{x}" in t else ("",))}
    results=[]; totals=Counter(); router_hits=Counter(); classifier_hits=Counter()
    for expected,examples in CASES.items():
        for prompt in examples:
            if clean(prompt) in trained: raise ValueError(f"Exact training overlap: {prompt}")
            route=decide(prompt)["intent"]; pred,_=predict(prompt)
            totals[expected]+=1;router_hits[expected]+=int(route==expected);classifier_hits[expected]+=int(pred==expected)
            results.append({"expected":expected,"actual":route,"classifier":pred,"prompt":prompt})
    n=len(results)
    counts,_,docs,vocab=train_classifier()
    return {"schema":VERSION,"training_examples":sum(docs.values()),"feature_vocabulary":len(vocab),
            "heldout_cases":n,"dataset_sha256":hashlib.sha256(json.dumps(CASES,ensure_ascii=False,sort_keys=True,separators=(",",":")).encode()).hexdigest(),
            "hybrid_router":{"correct":sum(router_hits.values()),"total":n,"accuracy":sum(router_hits.values())/n},
            "classifier_only":{"correct":sum(classifier_hits.values()),"total":n,"accuracy":sum(classifier_hits.values())/n},
            "per_intent":{k:{"total":totals[k],"hybrid_correct":router_hits[k],"classifier_correct":classifier_hits[k]} for k in sorted(totals)},
            "errors":[r for r in results if r["actual"]!=r["expected"]],
            "teacher_ai_used":False,"validated_for_production":False}

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__);p.add_argument("--report",type=Path);a=p.parse_args()
    msg=json.dumps(benchmark(),ensure_ascii=False,indent=2)+"\n"
    if a.report:
        with a.report.open("x",encoding="utf-8") as f:f.write(msg)
    print(msg,end="")
