"""Owner-built bilingual routing experiment. No external AI, network, or tool execution.
A small character/word classifier is fitted from scratch to authored sample phrases.
Conservative explicit-intent checks control which tool can be recommended.
"""
from collections import Counter
from functools import lru_cache
import math
import re
import unicodedata

from local_reasoning import solve_prompt

VERSION="azad-planner-v1"
INTENTS=("chat","search","image","video","music","audio","voice_conversion","calculation","clarify")
MODES={"chat":"chat","search":"search","image":"image","video":"video","music":"music","calculation":"chat","audio":"audio"}
REMOTE_MODES=frozenset(("chat","search","image","video","music"))
REASONS=frozenset(("explicit_intent","exact_arithmetic","informational_question","classifier_chat","ambiguous","multiple_intents","negated_request","unsupported_voice","unsupported_action","not_configured"))

# Independently authored templates; no AI teacher and no user records.
TRAIN={
"chat": ["سلام", "خودت را معرفی کن", "درباره {x} توضیح بده", "معنی {x} چیست", "متن درباره {x} بنویس", "مزایا و معایب {x}", "تحلیل کن: {x}", "به من کمک کن {x}", "hello", "explain {x}", "tell me about {x}", "write a paragraph about {x}", "summarize {x}", "what does {x} mean", "give advice about {x}"],
"search":["درباره {x} جستجو کن","{x} را در اینترنت پیدا کن","برای {x} سرچ کن","منابع {x} را پیدا کن","وب را برای {x} بگرد","search online for {x}","look up {x}","find web sources about {x}","search the internet for {x}","find the latest info about {x}"],
"image":["یک عکس از {x} بساز","تصویر {x} تولید کن","پوستر {x} طراحی کن","{x} را نقاشی کن","کاور برای {x} بساز","generate an image of {x}","draw a picture of {x}","design a poster for {x}","create an illustration of {x}","make cover art about {x}"],
"video":["ویدیو از {x} بساز","فیلم {x} تولید کن","کلیپ {x} بساز","موزیک ویدیو برای {x} بساز","make a video of {x}","generate a movie about {x}","create a short clip of {x}","render an animation about {x}","create a music video for {x}"],
"music":["آهنگ درباره {x} بساز","موزیک {x} تولید کن","برای {x} موسیقی بساز","ترانه {x} را بخوان","create a song about {x}","compose music for {x}","generate a melody about {x}","sing a song for {x}"],
"audio":["فایل صوتی {x} را تنظیم کن","سرعت آهنگ {x} را تغییر بده","بلندی صدا را برای {x} کم کن","اکولایزر فایل صوتی {x} را تنظیم کن","adjust audio volume for {x}","change playback speed of {x}","edit my mp3 recording {x}","adjust the pitch of audio {x}"],
"voice_conversion":["صدای خواننده {x} را عوض کن","تبدیل صدای خواننده {x}","صدای {x} را شبیه صدای دیگری کن","clone the voice of {x}","replace the singer voice in {x}","convert voice identity of {x}"],
"calculation":["حاصل 3+7؟","محاسبه: (5+2)*4","مقایسه: 3 و 5","19 زوج یا فرد؟","25*12","calculate 2+6","sum 15+8","compute 8/2","compare: 5 and 9","18 even or odd?"],
"clarify":["یه چیزی بساز","کمک کن","یه کاری بکن","درخواست نامشخص","do something","make something","help","I need something"],
}
TOPICS=("کوه","دریا","باران","کتاب","forest","sunset","city","river")


def clean(text):
    text=unicodedata.normalize("NFKC",text).casefold().replace("ي","ی").replace("ك","ک").replace("\u200c"," ")
    return " ".join(text.split())


def features(text):
    s=clean(text)
    words=re.findall(r"\w+",s,flags=re.UNICODE)
    f=set("w:"+w for w in words)
    # Character n-grams make the simple classifier bilingual without pretrained tokenizers.
    for n in (3,4):
        f.update("c:"+s[i:i+n] for i in range(len(s)-n+1))
    return f


@lru_cache(maxsize=1)
def train_classifier():
    counts={k:Counter() for k in INTENTS}; totals=Counter(); docs=Counter()
    for label,templates in TRAIN.items():
        for template in templates:
            for topic in TOPICS if "{x}" in template else ("",):
                f=features(template.format(x=topic))
                counts[label].update(f);totals[label]+=len(f);docs[label]+=1
    vocab=set().union(*(set(c) for c in counts.values()))
    return counts,totals,docs,vocab


def predict(prompt):
    counts,totals,docs,vocab=train_classifier()
    fs=features(prompt)&vocab
    if not fs:
        return "clarify",0.0
    values=[]
    for label in INTENTS:
        denom=totals[label]+len(vocab)
        # Uniform prior: no advantage for a class with more templates/topics.
        val=sum(math.log((counts[label][f]+1)/denom) for f in fs)
        values.append((val,label))
    values.sort(reverse=True)
    margin=(values[0][0]-values[1][0])/max(1,len(fs))
    return values[0][1],round(margin,5)


ACTION=r"(?:بساز|تولید\s*کن|طراحی\s*کن|بکش|خلق\s*کن|درست\s*کن|آماده\s*کن|بخوان|آهنگسازی\s*کن|نقاشی\s*کن|تصویرسازی\s*کن|\b(?:create|generate|make|draw|design|render|compose|sing|produce)\b)"
IMAGE=r"(?:عکس|تصویر|پوستر|کاور|نقاشی|\b(?:image|picture|poster|illustration|cover art)\b)"
VIDEO=r"(?:فیلم|ویدیو|ویدئو|کلیپ|انیمیشن|\b(?:video|movie|clip|animation)\b)"
MUSIC=r"(?:آهنگ|موزیک|موسیقی|ترانه|ملودی|\b(?:song|music|melody|track)\b)"
AUDIO=r"(?:صدا|فایل صوتی|صوت|آهنگ|موزیک|\b(?:audio|sound|mp3|wav|recording|track)\b)"
EDIT=r"(?:تنظیم|ویرایش|اکولایزر|تغییر\s*(?:سرعت|زیر و بم)|بلندی\s*صدا|\b(?:adjust|edit|equalizer|volume|pitch|playback speed|tempo)\b)"
SEARCH=r"(?:جست\s*(?:و\s*)?جو\s*کن|سرچ\s*کن|(?:در اینترنت|در وب)\s*(?:پیدا کن|بگرد)|منابع?.{0,35}پیدا\s*کن|\b(?:search|look up|find online|find web sources|browse the web|find .{1,60} online)\b)"
VOICE=r"(?:تبدیل\s*(?:هویت\s*)?صدای\s*خواننده|تغییر\s*(?:هویت\s*)?صدای\s*خواننده|صدای\s*خواننده.{0,60}(?:عوض کن|تغییر بده|تبدیل کن)|صدای.{0,30}شبیه صدای دیگری|\b(?:voice clone|clone (?:the )?voice|replace (?:the )?singer voice|convert (?:the )?voice identity|voice conversion)\b)"
INFORMATION=r"(?:^\s*(?:چطور|چگونه|چرا|چه فرقی|راهنمای|آموزش|معنی|توضیح بده|درباره .{1,100} توضیح بده)\b|\b(?:how to|how do|what is|what are|what does|why|explain|tutorial|guide to)\b)"
NEGATION=r"(?:نساز|تولید نکن|جستجو نکن|سرچ نکن|نمی\s*خوام.{0,40}(?:عکس|فیلم|آهنگ|تصویر|جستجو)|\b(?:do not|don't|dont|never|no need to)\b)"
GREETING=r"^(?:سلام(?:\s+(?:داداش|رفیق|دوست|عزیزم))?|درود|hello|hi|hey)(?:[!؟?. ]*)$"
CURRENT=r"(?:اخبار امروز|آخرین اخبار|وضعیت فعلی آب و هوا|\b(?:latest news|current weather|today.s news)\b)"
LYRICS_TEXT=r"(?:متن\s*(?:ترانه|آهنگ).{0,30}بنویس|ترانه.{0,30}بنویس|\b(?:write|draft|create)\s+(?:me\s+)?(?:song\s+)?lyrics\b)"
UNSUPPORTED_ACTION=r"(?:^\s*(?:run|execute)\b.{0,100}\b(?:shell|command|script)\b|^\s*delete\b.{0,50}\bfiles?\b|^\s*/v1/|(?:اجرای|اجرا کن|حذف کن).{0,35}(?:دستور|شل|فایل|اسکریپت))"
COMPOUND_VIDEO=r"(?:موزیک\s*ویدیو|موزیک\s*ویدئو|music\s+video)"


def has(pattern,text):
    return re.search(pattern,text,re.I) is not None


def decide(prompt, allowed=REMOTE_MODES, configured=REMOTE_MODES):
    """Preview a single tool only. Never invoke a tool, shell, URL or model runtime."""
    if not isinstance(prompt,str) or not 1<=len(prompt.strip())<=8000:
        raise ValueError("Invalid planner prompt")
    text=clean(prompt)
    # Classification is bounded; long requests are conservatively clarified.
    if len(text)>1200:
        return {"version":VERSION,"intent":"clarify","mode":None,"status":"clarify","reason":"ambiguous","confirmation_required":False}
    predicted,margin=predict(text)
    if solve_prompt(prompt) is not None:
        intent,reason="calculation","exact_arithmetic"
    elif has(UNSUPPORTED_ACTION,text):
        intent,reason="clarify","unsupported_action"
    elif has(NEGATION,text):
        intent,reason="clarify","negated_request"
    elif has(GREETING,text) or has(INFORMATION,text) or has(LYRICS_TEXT,text):
        intent,reason="chat","informational_question"
    else:
        candidates=set()
        if has(VOICE,text): candidates.add("voice_conversion")
        if has(SEARCH,text) or has(CURRENT,text): candidates.add("search")
        if has(EDIT,text) and has(AUDIO,text) and "voice_conversion" not in candidates: candidates.add("audio")
        if has(ACTION,text):
            media_text=re.sub(COMPOUND_VIDEO,"ویدیو",text,flags=re.I)
            if has(IMAGE,media_text): candidates.add("image")
            if has(VIDEO,media_text): candidates.add("video")
            if has(MUSIC,media_text) and not ({"audio","voice_conversion"} & candidates): candidates.add("music")
        if len(candidates)>1: intent,reason="clarify","multiple_intents"
        elif candidates:
            intent=next(iter(candidates));reason="unsupported_voice" if intent=="voice_conversion" else "explicit_intent"
        elif predicted=="chat" or (predicted!="clarify" and has(r"(?:بنویس|توضیح|تحلیل|\b(?:write|describe|summarize|analyze)\b)",text)):
            intent,reason="chat","classifier_chat"
        else:
            intent,reason="clarify","ambiguous"
    mode=MODES.get(intent)
    if intent=="clarify":
        status="clarify"
    elif intent=="voice_conversion":
        status="unavailable"
    elif mode=="audio":
        status="local"
    elif mode in allowed and mode in configured:
        status="ready"
    else:
        status="unavailable";reason="not_configured"
    return {"version":VERSION,"intent":intent,"mode":mode,"status":status,"reason":reason,
            "confirmation_required":status in ("ready","local"),
            "classifier_intent":predicted,"classifier_margin":margin}
