"""Small owner-project knowledge seed, not a general-world knowledge base.

Each bilingual entry is a short project-authored summary of the corresponding
pinned repository report. No page is fetched and no user records are included.
"""
REVISION="14f24c03e45e988c3fde43b36370d3f2f1c82598"
ROOT=f"https://github.com/mhtiger0903727-ux/Azad-Andishan-/blob/{REVISION}/"
RIGHTS="Owner-project documentation summary; administrator must confirm authorization. Pinned report is the primary reference."
SOURCES=[
("cpu","آزمون پردازشی اولیه | CPU diagnostic","training/cpu-smoke-report.json",
 "آزمون پردازشی اولیه شامل شبکه بازگشتی RNN با ۱۳۲۴۲ پارامتر، ۳۰۰ گام و ۲۰۰ نمونه ارزیابی بود. نتیجه فقط آزمون صحت آموزش است، نه توانایی گفتگو.\nThe CPU diagnostic uses a recurrent RNN with 13242 parameters, 300 training steps and 200 validation records. It is not a general chat model."),
("corpus","پیکره اولیه دوزبانه | seed corpus","training/seed-corpus-report.json",
 "پیکره اولیه دوزبانه شامل ۲۷ سند بود: ۱۸ سند آموزشی و ۹ سند ارزیابی. آثار کلاسیک سعدی و فردوسی برای آموزش و عطار برای ارزیابی فارسی جدا شدند.\nThe reviewed seed corpus contains 27 documents, 18 training and 9 validation. Persian classical authors Saadi and Ferdowsi are training authors; Attar is held out."),
("expanded","مدل توسعه‌یافته | expanded transformer","training/expanded-transformer-report.json",
 "مدل ترنسفورمر توسعه یافته با ۶۷۳۴۰۸ پارامتر و ۱۸۰ سند در ۶۰۰ گام از وزن‌های تصادفی آموزش یافت. این مدل آزمایشی است.\nThe expanded Transformer uses 673408 parameters, 180 source documents and 600 training steps from random weights. It is experimental."),
("instruction","آموزش دستورپذیری | instruction tuning","training/instruction-transformer-report.json",
 "آموزش دستورپذیری شامل ۱۲۰۰ گام بود. آزمون محدود دستورها از صفر به ۱۸۷ پاسخ دقیق از ۲۳۸ رسید. تمرین شامل زوج یا فرد، مقایسه، جمع، کپی کد و شمارش بود.\nInstruction tuning ran 1200 steps and obtained 187 of 238 exact answers on procedural tests: parity, comparison, addition, copying and counting."),
("reasoning","آزمایش استدلال حسابی | arithmetic reasoning","training/reasoning-transformer-report.json",
 "در آزمایش استدلال حسابی ۱۶۰۰ گام جدید اجرا شد. مدل عصبی در آزمون ۳۸۸ سوال از ۲۱ به ۶۸ پاسخ دقیق رسید. ماشین حساب قطعی جداگانه ۳۸۸ پاسخ درست داشت.\nThe arithmetic reasoning experiment used 1600 extra steps. Neural exact match increased from 21 to 68 out of 388; the separate deterministic calculator scored 388 of 388."),
("planner","موتور تصمیم‌گیری | planner benchmark","training/planner-report.json",
 "موتور تصمیم گیری با ۵۲۵ نمونه آموزشی و ۹۶ درخواست ارزیابی شد. مسیریاب ترکیبی ۹۵ مورد را درست تشخیص داد و طبقه‌بند تنها ۷۲ مورد. این ابزار کار را پیشنهاد می‌دهد و خودکار اجرا نمی‌کند.\nThe planner uses 525 training examples; hybrid routing classified 95 of 96 held-out requests, the classifier alone 72. Recommendations do not execute jobs."),
("memory","حافظه خصوصی | private memory","training/azad_memory.py",
 "حافظه خصوصی SQLite به حساب مالک محدود است. ظرفیت هر حساب ۱۰۰ نوبت گفتگو و ۵۰ یادداشت است. حذف داده از ذخیره مجدد کارهای قدیمی جلوگیری می‌کند.\nPrivate SQLite memory is owner-scoped, with 100 conversation turns and 50 notes. Deletion invalidates older in-flight writes."),
("context","زمینه طولانی | longer context","training/context-transformer-report.json",
 "نسخه زمینه طولانی ۵۱۲ توکن بایتی، ۷۲۶۶۵۶ پارامتر و ۶۰۰ گام آموزش جدید داشت. در آزمون حافظه ۵۹ از ۲۱۶، بدون حافظه ۲۸ از ۲۱۶؛ مدل آماده تولید نیست.\nThe longer context checkpoint has 512 byte tokens and 726656 parameters. After 600 extra steps, memory exact match was 59 of 216; without memory 28 of 216. Not production validated."),
("gateway","درگاه دسترسی | AI gateway","supabase/functions/azad-ai/index.ts",
 "درگاه دسترسی موتور اختصاصی به تأیید مالک و نشست معتبر نیاز دارد. مجوز تولید نیز به فعال بودن موتور و آماده بودن مدل وابسته است.\nThe AI gateway requires an authenticated owner session; model generation requires both engine-enabled and trained-model-ready switches."),
("media","تنظیم صوتی محلی | audio adjustment","ai/studio.js",
 "تنظیم فایل صوتی محلی در مرورگر انجام می‌شود و سرعت، زیر و بمی، بلندی، صدای بم و زیر را تغییر می‌دهد. خروجی WAV است؛ این ابزار جایگزین تبدیل هویت صدای خواننده نیست.\nLocal audio adjustment uses browser processing for playback speed, pitch, gain, bass and treble, exporting WAV. It does not convert singer identity."),
]

def seed_documents():
    return [{"key":key,"title":title,"url":ROOT+path,"rights":RIGHTS,"body":body} for key,title,path,body in SOURCES]
