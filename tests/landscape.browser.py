import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='chrome')
    page=browser.new_page(viewport={'width':360,'height':800},offline=True)
    page.goto(Path(sys.argv[1]).resolve().as_uri())
    page.wait_for_selector('#save',state='visible')
    assert page.evaluate('document.documentElement.scrollWidth<=360')
    old=page.locator('#save').get_attribute('href')
    for selector in ['#new','#trees','#sun','#sky']:
        if selector=='#sky':page.select_option(selector,index=2)
        else:page.click(selector)
        new=page.locator('#save').get_attribute('href')
        assert new and new!=old
        old=new
    page.fill('#prompt','شب بدون درخت و بدون ماه')
    page.click('#apply')
    assert page.locator('#sky').evaluate('(e)=>e.selectedIndex')==2
    assert not page.is_checked('#trees') and not page.is_checked('#sun')
    last=page.get_attribute('#save','href')
    page.fill('#prompt','شب با خورشید')
    page.click('#apply')
    assert page.get_attribute('#save','href')==last
    assert 'سازگار' in page.inner_text('#feedback')
    page.locator('#examples button').first.click()
    assert page.is_checked('#sun') and page.is_checked('#trees')
    page.fill('#prompt','روز بارانی با جنگل')
    page.click('#apply')
    assert page.is_checked('#forest') and page.is_checked('#clouds')
    assert page.input_value('#weather')=='rain' and page.is_disabled('#clouds')
    page.uncheck('#trees')
    assert not page.is_checked('#forest')
    page.check('#forest')
    assert page.is_checked('#trees')
    page.select_option('#weather','snow')
    page.select_option('#weather','dry')
    assert page.is_enabled('#clouds')
    with page.expect_download() as e:page.click('#save')
    assert Image.open(e.value.path()).size==(600,400)
    page.click('#listen')
    for _ in range(50):
        if page.locator('#preview').evaluate('e=>e.currentTime')>0:break
        page.wait_for_timeout(100)
    else:raise AssertionError('Audio preview did not start')
    page.fill('#duration','0')
    page.click('#record')
    assert 'مثبت' in page.inner_text('#note')
    page.fill('#duration','2')
    page.fill('#prompt','شب با خورشید')
    page.click('#record')
    assert page.is_enabled('#record') and 'شروع نشد' in page.inner_text('#note')
    page.fill('#prompt','غروب بارانی کنار دریاچه با جنگل کاج')
    page.click('#record')
    assert page.is_disabled('#sky')
    assert page.input_value('#weather')=='rain' and page.is_checked('#forest')
    page.wait_for_selector('#film',state='visible',timeout=15000)
    with page.expect_download() as video:page.click('#film')
    assert video.value.path().stat().st_size>1000
    import base64
    encoded=base64.b64encode(video.value.path().read_bytes()).decode()
    check=page.evaluate('''async encoded=>{
      const bytes=Uint8Array.from(atob(encoded),s=>s.charCodeAt(0));
      const ctx=new AudioContext(),audio=await ctx.decodeAudioData(bytes.buffer.slice(0));
      const peak=audio.getChannelData(0).reduce((a,b)=>Math.max(a,Math.abs(b)),0);
      await ctx.close();
      const v=document.createElement('video');v.muted=true;
      v.src=URL.createObjectURL(new Blob([bytes],{type:'video/webm'}));
      await v.play();
      const w=v.videoWidth;v.pause();URL.revokeObjectURL(v.src);
      return [audio.duration,peak,w]
    }''',encoded)
    print('Recorded audio seconds, peak and video width',check)
    assert 1.4<check[0]<3.5 and .01<check[1]<=1 and check[2]==600
    assert page.is_enabled('#sky')
    page.locator('#music').evaluate('e=>e.value=0')
    page.locator('#nature').evaluate('e=>e.value=0')
    page.check('#untilStop')
    assert page.is_disabled('#duration')
    page.click('#record')
    page.wait_for_timeout(800)
    # Advance the clock for a silent segment boundary with real video codecs.
    page.evaluate("() => {const clock=performance.now.bind(performance); performance.now=()=>clock()+60000}")
    page.wait_for_selector('#parts a',timeout=15000)
    page.wait_for_timeout(1100)
    page.click('#stop')
    page.wait_for_selector('#film',state='visible',timeout=15000)
    assert '۲' in page.inner_text('#film') or '2' in page.inner_text('#film')
    for selector in ['#parts a','#film']:
        with page.expect_download() as segment:page.click(selector)
        assert segment.value.path().stat().st_size>1000
    assert page.is_enabled('#record')
    page.goto((Path.cwd()/'ai/film.html').as_uri())
    page.set_input_files('#models',str(Path(sys.argv[1]).parent/'azad-models-v7.json'))
    page.wait_for_selector('#save',state='visible',timeout=15000)
    assert page.is_enabled('#record') and page.is_hidden('#modelBox')
    assert page.evaluate('document.documentElement.scrollWidth<=360')
    # Serve local Studio files under a test origin, with all remote services unavailable.
    def local(route):
        name=route.request.url.split('?')[0].split('/')[-1]
        if name in ['film.html','index.html','fa-core-v1.json']:
            route.fulfill(path=Path.cwd()/'ai'/name)
        else:route.abort()
    page.route('**/*',local)
    page.goto('https://studio.test/film.html')
    bundle=str(Path(sys.argv[1]).parent/'azad-model.zip')
    damaged=bytearray(Path(bundle).read_bytes())
    damaged[100]^=1
    page.set_input_files('#models',dict(name='broken.zip',mimeType='application/zip',buffer=bytes(damaged)))
    page.get_by_text('فایل خوانده نشد.',exact=False).wait_for(timeout=5000)
    assert page.is_disabled('#record')
    assert not page.is_checked('#remember')
    page.set_input_files('#models',bundle)
    page.wait_for_selector('#save',state='visible')
    page.reload()
    assert page.is_visible('#modelBox') and page.is_disabled('#record')
    page.check('#remember')
    page.set_input_files('#models',bundle)
    page.wait_for_selector('#forget',state='visible')
    page.reload()
    assert page.is_visible('#forget') and page.is_enabled('#record')
    page.click('#forget')
    assert page.is_enabled('#record')
    page.reload()
    assert page.is_hidden('#forget') and page.is_visible('#modelBox')
    page.evaluate("localStorage.setItem('azad.landscape.v7','broken')")
    page.reload()
    assert page.is_visible('#modelBox') and page.evaluate("localStorage.getItem('azad.landscape.v7')") is None
    page.click('#quickStart')
    assert page.is_enabled('#record') and page.is_visible('#save')
    page.click('#sequence summary')
    page.check('#story')
    page.fill('#sceneList','۱ | روز با خورشید\n۱ | شب با خورشید')
    page.click('#record')
    assert 'خط 2' in page.inner_text('#note') and page.is_enabled('#record')
    page.fill('#sceneList','۱ | روز با خورشید\n۱ | شب مهتابی')
    page.click('#testStory')
    assert '2 صحنه' in page.inner_text('#storyHint') and page.is_disabled('#duration')
    page.click('#soundtrack summary')
    import io, math, wave, struct
    test_song=io.BytesIO()
    with wave.open(test_song,'wb') as f:
        f.setparams((1,2,24000,0,'NONE','NONE'))
        f.writeframes(b''.join(struct.pack('<h',int(10000*math.sin(2*math.pi*523*j/24000))) for j in range(60000)))
    page.set_input_files('#songFile',dict(name='test-tone.wav',mimeType='audio/wav',buffer=test_song.getvalue()))
    page.locator('#nature').evaluate('e=>e.value=0')
    assert page.is_disabled('#listen') and page.evaluate('document.documentElement.scrollWidth<=360')
    page.click('#record')
    page.wait_for_selector('#film',state='visible',timeout=20000)
    with page.expect_download() as exported:page.click('#film')
    data=base64.b64encode(exported.value.path().read_bytes()).decode()
    metrics=page.evaluate("""async encoded=>{
      const bytes=Uint8Array.from(atob(encoded),s=>s.charCodeAt(0));
      const ctx=new AudioContext(),audio=await ctx.decodeAudioData(bytes.buffer.slice(0));
      const a=audio.getChannelData(0),rate=audio.sampleRate;
      let crosses=0;
      for(let j=Math.floor(rate*.3);j<Math.floor(rate*1.3);j++)if(a[j-1]<=0&&a[j]>0)crosses++;
      await ctx.close();
      const v=document.createElement('video');v.muted=true;
      v.src=URL.createObjectURL(new Blob([bytes],{type:'video/webm'}));
      const cv=document.createElement('canvas'),g=cv.getContext('2d');
      const brightness=()=>{g.drawImage(v,0,0,300,150);return g.getImageData(0,0,300,24).data.reduce((s,n,i)=>s+(i%4===3?0:n),0)/21600};
      await v.play();await new Promise(r=>setTimeout(r,200));const first=brightness();
      await new Promise(r=>setTimeout(r,1300));const last=brightness();
      v.pause();URL.revokeObjectURL(v.src);
      return [audio.duration,crosses,first,last]
    }""",data)
    print('Recorded storyboard duration, frequency, day and night luminance',metrics)
    assert 1.4<metrics[0]<3.5 and 515<metrics[1]<531 and metrics[2]>metrics[3]+20
    page.click('#clipPanel summary')
    page.click('#analyzeSong')
    page.wait_for_selector('#songWave',state='visible',timeout=8000)
    assert '2.50' in page.inner_text('#clipInfo')
    page.select_option('#frameShape','portrait')
    page.select_option('#captionColor','#ffdc87')
    page.fill('#lyricText','[00:03] دیر')
    page.click('#record')
    assert 'زمان خط' in page.inner_text('#cueError') and page.is_enabled('#record')
    page.fill('#lyricText','[۰۰:۰۰٫۰۰] دریاچه\n[00:01.20] رویای شب')
    page.click('#previewFrame')
    assert page.locator('#frameView canvas').get_attribute('width')=='720'
    with page.expect_download() as lrc:page.click('#saveCues')
    assert 'دریاچه' in lrc.value.path().read_text(encoding='utf-8')
    page.click('#record')
    page.wait_for_selector('#film',state='visible',timeout=20000)
    assert page.is_visible('#finalPreview')
    with page.expect_download() as clip:page.click('#film')
    data=base64.b64encode(clip.value.path().read_bytes()).decode()
    checks=page.evaluate("""async encoded=>{
      const bytes=Uint8Array.from(atob(encoded),s=>s.charCodeAt(0));
      const ctx=new AudioContext(),audio=await ctx.decodeAudioData(bytes.buffer.slice(0));
      await ctx.close();
      const v=document.createElement('video');v.muted=true;
      v.src=URL.createObjectURL(new Blob([bytes],{type:'video/webm'}));
      await v.play();await new Promise(r=>setTimeout(r,500));
      const cv=document.createElement('canvas');cv.width=v.videoWidth;cv.height=v.videoHeight;
      const g=cv.getContext('2d');g.drawImage(v,0,0);
      const data=g.getImageData(70,960,580,170).data;
      let gold=0;
      for(let i=0;i<data.length;i+=4)if(data[i]>215&&data[i+1]>180&&data[i+2]<175&&data[i]-data[i+2]>65)gold++;
      v.pause();URL.revokeObjectURL(v.src);
      return [v.videoWidth,v.videoHeight,audio.duration,gold]
    }""",data)
    print('Portrait width, height, soundtrack duration, caption pixels',checks)
    assert checks[:2]==[720,1280] and 2.15<checks[2]<3.2 and checks[3]>15
    assert page.evaluate('document.documentElement.scrollWidth<=360')
    page.set_input_files('#footage',dict(name='source.webm',mimeType='video/webm',buffer=exported.value.path().read_bytes()))
    page.wait_for_selector('#reel',state='visible',timeout=8000)
    assert page.is_disabled('#story')
    page.select_option('#frameShape','hd')
    page.select_option('#framing','contain')
    page.click('#previewFrame')
    assert page.locator('#frameView canvas').get_attribute('width')=='1920'
    page.click('#record')
    page.wait_for_selector('#film',state='visible',timeout=18000)
    with page.expect_download() as dub:page.click('#film')
    assert dub.value.path().stat().st_size>10000
    page.wait_for_function('document.querySelector("#finalPreview").videoWidth===1920',timeout=6000)
    print('Local footage re-recorded at 1920x1080')
    page.click('#removeFootage')
    assert page.is_enabled('#story') and page.is_hidden('#reel')
    page.click('#removeTrack')
    assert page.is_enabled('#listen')
    page.on('pageerror',lambda error:print('STUDIO exception',str(error)[:150]))
    page.goto('https://studio.test/index.html')
    assert page.locator('#startup').count()==0
    assert page.locator('link[rel=stylesheet],script[src]').count()==0
    page.click('#menu',timeout=4000)
    page.click('#closeMenu',timeout=4000)
    print('STUDIO single document ready with all external assets blocked')
    assert page.is_visible('#idea') and page.evaluate('document.documentElement.scrollWidth<=360')
    for query,expected in [('سلااام داداش خوبی؟ 😎','مرسی'),('چخبرا رفیق؟','رفیق'),('هیچی سلامتی','سلامتی خودت'),('داداش','جانم داداش'),('منو محمد حسین صدا کن','محمد حسین'),('چجوری صدامو کوک کنم؟','بدون ساز'),('خب بعدش چی؟','شدت کوک'),('اسمم چیه؟','محمد حسین')]:
        page.fill('#idea',query)
        page.click('#send')
        assert expected in page.locator('#exchanges div:last-child p:last-of-type').inner_text()
    assert page.evaluate('document.documentElement.scrollWidth<=360')
    page.click('#freshTalk')
    assert page.is_hidden('#chatter')
    page.fill('#idea','اسمم چیه؟')
    page.click('#send')
    assert 'محمد حسین' not in page.inner_text('#exchanges')
    page.click('#freshTalk')
    page.fill('#idea','بیا گپ بزنیم')
    page.click('#send')
    for choice in ['تو بگو','لب دریا','هر دو']:
        page.locator('#exchanges').get_by_role('button',name=choice,exact=True).click(timeout=4000)
    page.fill('#idea','آرزوی محال')
    page.click('#send')
    page.fill('#idea','هنوز دارم می‌نویسم')
    page.locator('#exchanges').get_by_role('button',name='آروم',exact=True).click(timeout=4000)
    assert page.input_value('#idea')=='هنوز دارم می‌نویسم'
    page.fill('#idea','')
    page.locator('#exchanges').get_by_role('button',name='آروم',exact=True).click(timeout=4000)
    assert 'آرزوی محال' in page.locator('#exchanges div:last-child p:last-of-type').inner_text()
    assert page.locator('#exchanges [data-quick-answer]').count()==0
    assert page.evaluate('document.documentElement.scrollWidth<=360')
    page.click('#freshTalk')
    page.fill('#idea','میخوام زیرنویس با موزیک هماهنگ شه')
    page.click('#send')
    assert 'ثبت زمان سطر' in page.inner_text('#exchanges')
    page.locator('#exchanges').get_by_role('button',name='بیشتر بگو').click(timeout=4000)
    assert 'LRC' in page.inner_text('#exchanges')
    page.click('#freshTalk')
    page.fill('#idea','دکمه ضبط ویس تو استودیو کجاست')
    page.click('#send')
    page.locator('#exchanges').get_by_role('button',name='جای میکروفون').click(timeout=4000)
    assert page.evaluate("document.activeElement.id==='mic' && !document.activeElement.classList.contains('active')")
    page.fill('#idea','میخوام صدای ضبط شدم یه کم بم تر شه')
    page.click('#send')
    page.locator('#exchanges').get_by_role('button',name='ویرایش صدا').click(timeout=4000)
    assert page.is_visible('#pitch') and not page.locator('#tunePanel').evaluate('e=>e.open')
    page.click('#dock [data-page=home]')
    page.click('#freshTalk')
    page.fill('#idea','علی از امیر بلندتره. امیر از رضا بلندتره. کی بلندتره؟')
    page.click('#send')
    assert 'علی از بقیه' in page.inner_text('#exchanges')
    page.locator('#exchanges').get_by_role('button',name='چرا؟').click(timeout=4000)
    assert 'چون علی از امیر' in page.inner_text('#exchanges')
    page.fill('#idea','نه اشتباه گفتم، امیر از علی بلندتره')
    page.click('#send')
    assert 'اصلاح شد. امیر از بقیه' in page.inner_text('#exchanges')
    page.locator('#exchanges').get_by_role('button',name='به ترتیب بگو',exact=True).click(timeout=5000)
    page.locator('#exchanges').get_by_role('button',name='رضا',exact=True).click(timeout=5000)
    assert 'امیر، رضا، علی' in page.inner_text('#exchanges')
    assert page.evaluate('document.documentElement.scrollWidth<=360')
    print('Mobile correction and short clarification passed')
    page.click('#freshTalk')
    for query,expected in [('میتونی تو تصمیمم کمکم کنی','گزینه'),('بین ضبط و تمرین','مهم'),('هزینه ۳٫۵ و ۵','ضبط'),('کیفیت ۶ و ۸','تمرین')]:
        page.fill('#idea',query)
        page.click('#send')
        assert expected in page.locator('#exchanges div:last-child p:last-of-type').inner_text()
    page.locator('#exchanges').get_by_role('button',name='جمع‌بندی',exact=True).click(timeout=5000)
    page.locator('#exchanges').get_by_role('button',name='کیفیت',exact=True).click(timeout=5000)
    assert 'پیشنهاد من «تمرین»' in page.inner_text('#exchanges')
    page.fill('#idea','کیفیت رو اشتباه گفتم ۹ و ۸')
    page.click('#send')
    assert '«ضبط» جلوتره' in page.locator('#exchanges div:last-child p:last-of-type').inner_text()
    assert page.evaluate('document.documentElement.scrollWidth<=360')
    print('Decision criteria, priority and correction passed')
    page.click('#freshTalk')
    page.click('#earPanel summary')
    def utterance(start,end,seconds):
        buf=io.BytesIO()
        with wave.open(buf,'wb') as w:
            w.setparams((1,2,16000,0,'NONE','NONE'))
            w.writeframes(b''.join(struct.pack('<h',int(12000*math.sin(2*math.pi*(start*j/16000+(end-start)*(j/16000)**2/(2*seconds))))) for j in range(int(seconds*16000))))
        page.set_input_files('#earFile',dict(name='sound.wav',mimeType='audio/wav',buffer=buf.getvalue()))
    for label,lo,hi in [('سلام',250,980),('خداحافظ',980,250)]:
        page.fill('#earPhrase',label)
        for seconds in [.7,.85]:
            utterance(lo,hi,seconds)
            page.click('#earTeach')
            page.wait_for_selector('#earTeach:enabled',timeout=5000)
    assert page.is_enabled('#earHear') and page.evaluate('document.documentElement.scrollWidth<=360')
    page.fill('#earPhrase','سلام')
    page.fill('#lessonText','سلام رفیق، امروز چی می‌سازیم؟')
    utterance(300,600,.8)
    page.click('#lessonRecord')
    page.wait_for_selector('#lessonList li',timeout=5000)
    utterance(254,984,.76)
    page.click('#earHear')
    page.wait_for_selector('#earUse',timeout=5000)
    assert page.input_value('#idea')=='' and 'سلام' in page.inner_text('#earStatus')
    page.fill('#earPhrase','سلام')
    page.click('#earFix',timeout=5000)
    assert 'یاد گرفتم' in page.inner_text('#earStatus') and page.is_hidden('#earFix')
    utterance(254,984,.76)
    page.click('#earHear')
    page.wait_for_selector('#earUse',timeout=5000)
    page.click('#earUse')
    assert page.input_value('#idea')=='سلام' and page.is_hidden('#chatter')
    page.click('#send')
    assert 'سلام رفیق' in page.inner_text('#exchanges')
    assert page.locator('#exchanges audio').evaluate('async a=>{await a.play();a.pause();return a.duration}')>.7
    page.fill('#idea','داداش سلام؟')
    page.click('#send')
    page.click('#exchanges [data-quick-answer]')
    assert page.locator('#exchanges audio').count()==2
    def lesson_message(msg):
        page.fill('#idea',msg)
        page.click('#send')
        return page.locator('#exchanges div:last-child p:last-of-type').inner_text()
    assert 'سلام رفیق' in lesson_message('دوباره بگو')
    assert 'ضبط قبلی' in lesson_message('به جاش بگو سلام محمد')
    page.click('#exchanges [data-quick-answer]:has-text("بی‌خیال")')
    assert 'سلام رفیق' in lesson_message('تکرار کن')
    assert page.locator('#exchanges audio').count()==4
    page.click('#earPanel summary')
    page.fill('#lessonText','یه جواب جدید')
    page.click('#lessonSave')
    assert page.locator('#exchanges audio').count()==0
    page.fill('#idea','سَلام!')
    page.click('#send')
    assert 'یه جواب جدید' in page.inner_text('#exchanges')
    page.click('#freshTalk')
    assert page.locator('#lessonList li').count()==0
    assert page.locator('#earList li').count()==0
    assert 'صداتو' in lesson_message('وقتی گفتم بریم ضبط، بگو اول صداتو گرم کن')
    assert page.locator('#lessonList li').count()==0
    page.click('#exchanges [data-quick-answer]:has-text("ذخیره")')
    assert lesson_message('بریم ضبط')=='اول صداتو گرم کن'
    assert 'بریم ضبط' in lesson_message('اشتباه گفتم')
    lesson_message('به جاش بگو میکروفون رو چک کن')
    lesson_message('آره')
    assert lesson_message('بریم ضبط')=='میکروفون رو چک کن'
    page.click('#earClear')
    assert page.locator('#exchanges [data-practice]').count()==0
    assert page.locator('#lessonList li').count()==0
    print('Lesson in-chat teaching, correction, voice retention and clearing passed')
    print('Lesson audio playback, confirmation, text replacement and reset passed')
    print('Local taught sounds, confirmation and comparison explanations passed')
    print('Spoken v2 mic and pitch controls ready')
    print('Persian conversation, suggested replies, followup and reset passed')
    page.fill('#idea','حاصل ۱۲×(۵+۳)؟')
    page.click('#send')
    assert page.inner_text('#quickReply output')=='96'
    page.fill('#idea','یک عکس و یک فیلم بساز')
    page.click('#send')
    assert page.locator('#quickReply button').count()==2
    page.fill('#idea','سرعت آهنگ را تنظیم کن')
    page.click('#send')
    assert page.is_visible('#audioPane')
    page.click('#dock [data-page=home]')
    page.fill('#idea','')
    page.click('[data-go=chat]')
    page.click('#readExample')
    page.click('#askLocal button[type=submit]')
    assert 'رشت' in page.inner_text('#result') and 'جمعه' not in page.inner_text('#result')
    assert 'کنسرت' in page.inner_text('#topicLabel')
    page.fill('#sourceQuestion','چه روزی؟')
    page.click('#askLocal button[type=submit]')
    assert 'جمعه' in page.inner_text('#result')
    assert page.locator('#pastTurns .memory-record').count()==2
    page.click('#result button')
    assert 'جمعه' in page.eval_on_selector('#sourceBody','s=>s.value.slice(s.selectionStart,s.selectionEnd)')
    page.click('#forgetTopic')
    assert not page.inner_text('#pastTurns') and page.input_value('#sourceBody')
    page.fill('#sourceQuestion','کجا؟')
    page.click('#askLocal button[type=submit]')
    assert not page.inner_text('#result') and 'موضوع' in page.inner_text('#resultStatus')
    page.click('#readSummary')
    assert page.locator('#result p').count()==3
    page.click('#eraseSource')
    assert not page.input_value('#sourceBody') and not page.inner_text('#result')
    page.click('#dock [data-page=home]')
    page.click('[data-go=video]')
    scene=page.frame_locator('#scene')
    scene.locator('#untilStop').check(timeout=8000)
    assert scene.locator('#duration').is_disabled()
    page.click('#dock [data-page=projects]')
    assert page.is_hidden('#private')
    page.click('#dock [data-page=home]')
    page.click('[data-go=music]')
    page.select_option('#localVocal','low')
    page.click('#localMusic')
    with page.expect_download() as song:page.click('#result a')
    assert song.value.path().stat().st_size>10000
    page.click('#menu')
    page.click('[data-mode=audio]')
    page.set_input_files('#audioFile',dict(name='test.wav',mimeType='audio/wav',buffer=song.value.path().read_bytes()))
    page.fill('#pitch','3')
    page.click('#audioRender')
    with page.expect_download() as mix:page.click('#result a')
    assert mix.value.path().stat().st_size>10000
    page.set_input_files('#audioFile',dict(name='tone.wav',mimeType='audio/wav',buffer=test_song.getvalue()))
    page.click('#tunePanel summary')
    page.fill('#tuneScore','C9')
    page.click('#tuneNow')
    page.get_by_text('نت شمارهٔ',exact=False).wait_for(timeout=5000)
    page.fill('#tuneScore','A4 - C5')
    page.fill('#tuneBpm','60')
    page.set_input_files('#instrumental',dict(name='base.wav',mimeType='audio/wav',buffer=test_song.getvalue()))
    page.click('#tuneNow')
    page.get_by_text('ثانیه صدای نت‌دار',exact=False).wait_for(timeout=8000)
    with page.expect_download() as tuned:page.click('#result a')
    with wave.open(str(tuned.value.path()),'rb') as result:
        assert result.getframerate()==24000 and result.getnframes()==60000
        print('Tuned vocal mix samples',result.getnframes())
    page.click('#dropBacking')
    assert not page.input_value('#instrumental')
    assert page.evaluate('document.documentElement.scrollWidth<=360')
    page.click('#singPanel summary')
    page.click('#singNow')
    page.get_by_text('فرکانس پایه',exact=False).wait_for(timeout=8000)
    with page.expect_download() as harmony:page.click('#result a')
    assert harmony.value.path().stat().st_size>10000
    print('Learned melody',page.inner_text('#voiceInfo'))
    page.click('#toFilm')
    scene.locator('#songWave').wait_for(state='visible',timeout=8000)
    assert 'azad-melody.wav' in scene.locator('#songName').inner_text()
    print('Melody transferred to video')
    assert page.evaluate('document.documentElement.scrollWidth<=360')
    page.click('#menu')
    page.click('[data-mode=search]')
    page.set_input_files('#localFiles',dict(name='poem.txt',mimeType='text/plain',buffer='غروب در جنگل'.encode()))
    page.fill('#prompt','جنگل')
    page.click('#lookupLocal')
    page.wait_for_selector('#result p',timeout=8000)
    assert 'غروب در جنگل' in page.inner_text('#result')
    page.click('#menu')
    page.click('[data-mode=numbers]')
    page.click('#numberExample')
    page.click('#numberSubmit')
    assert '120 + 90 = 210' in page.inner_text('#result')
    assert page.locator('#result p').count()==2
    data=page.input_value('#numberFacts')
    page.fill('#numberFacts',data+'\nگزارش سوم | فروش شنبه | ۱۱۱')
    page.click('#numberSubmit')
    assert 'متفاوت' in page.inner_text('#resultStatus')
    assert page.locator('#result strong').count()==0
    assert page.evaluate('document.documentElement.scrollWidth<=360')
    # Exercise the gallery UI offline with an in-memory SDK test double.
    def sdk(route):
        route.fulfill(headers={'Access-Control-Allow-Origin':'*'},content_type='application/javascript',body="""
          export function createClient(){
            let rows=[],files={},listener,member='tester';
            const ok=data=>({data});
            return {auth:{
              onAuthStateChange(fn){listener=fn;fn('INITIAL_SESSION',null)},
              signInWithPassword:async({email})=>{member=email.split('@')[0];return ok({})},
              getUser:async()=>ok({user:{id:member,email:member+'@example.invalid',email_confirmed_at:'today'}}),
              mfa:{getAuthenticatorAssuranceLevel:async()=>ok({nextLevel:'aal1',currentLevel:'aal1'})}
            },from:()=>({
              select(){return this},order(){return this},range(){return ok(rows.slice())},
              eq(key,value){if(key==='id')this.id=value;return this},
              single(){return ok(rows.find(r=>r.id===this.id))},
              insert(row){rows.push({...JSON.parse(JSON.stringify(row)),has_conversation:!!row.conversation,created_at:new Date().toISOString()});return ok(null)},
              update(patch){return {eq:(_,id)=>ok(Object.assign(rows.find(r=>r.id===id),patch))}},
              delete(){return {eq:(_,id)=>ok(rows=rows.filter(r=>r.id!==id))}}
            }),storage:{from:()=>({
              upload:(name,file)=>ok(files[name]=file),download:name=>ok(files[name]),
              remove:([name])=>ok(delete files[name])
            })}}
          }""")
    page.route('**/vendor/supabase-2.120.0.js',sdk)
    page.reload()
    page.click('#dock [data-page=projects]')
    page.fill('#memberEmail','studio@example.invalid')
    page.fill('#memberPass','test')
    page.click('#enterGallery',timeout=8000)
    page.check('#autoSave',timeout=8000)
    page.click('#dock [data-page=home]')
    page.click('[data-go=music]')
    page.click('#localMusic')
    page.wait_for_selector('#pendingFile',state='hidden')
    page.click('#dock [data-page=projects]')
    page.click('#list summary',timeout=8000)
    page.click('#list button:text("نمایش و دانلود")')
    with page.expect_download() as stored:page.click('#list a')
    assert stored.value.path().stat().st_size>10000
    page.click('#list button:text("★ علاقه‌مندی")')
    page.select_option('#category','favorite')
    page.click('#list summary',timeout=8000)
    page.once('dialog',lambda dialog:dialog.accept())
    page.get_by_role('button',name='حذف',exact=True).click()
    page.wait_for_selector('#list summary',state='detached',timeout=8000)
    page.click('#dock [data-page=home]')
    page.click('[data-go=chat]')
    page.click('#compareExample')
    page.click('#askLocal button[type=submit]')
    assert '۳۰۰۰۰' in page.inner_text('#result') and page.locator('#result h3').count()==2
    page.locator('#result button').last.click()
    assert '۱۵۰' in page.eval_on_selector('#moreSources textarea','s=>s.value.slice(s.selectionStart,s.selectionEnd)')
    page.fill('#sourceQuestion','کنسرت کجا بود؟')
    page.click('#askLocal button[type=submit]')
    page.click('#readerSave summary')
    page.fill('#threadName','دو اطلاعیه')
    with page.expect_download() as exported:page.click('#exportThread')
    assert 'اطلاعیهٔ دوم' in exported.value.path().read_text(encoding='utf-8-sig')
    page.click('#storeThread')
    page.click('#eraseSource')
    page.click('#dock [data-page=projects]')
    page.select_option('#category','conversation')
    page.click('#list summary',timeout=8000)
    page.get_by_role('button',name='ادامهٔ گفتگو',exact=True).click(timeout=8000)
    assert page.locator('#pastTurns .memory-record').count()==2
    assert page.input_value('#threadName')=='دو اطلاعیه'
    page.fill('#sourceQuestion','چه روزی؟')
    page.click('#askLocal button[type=submit]')
    assert 'جمعه' in page.inner_text('#result')
    assert page.evaluate('document.documentElement.scrollWidth<=360')
    page.click('#eraseSource')
    page.set_input_files('#sourceFile',[dict(name=f'source{i}.txt',mimeType='text/plain',buffer=t.encode()) for i,t in enumerate(['جشن شنبه برگزار شد.','جشن جمعه برگزار شد.'])])
    page.wait_for_selector('#moreSources textarea',timeout=8000)
    page.fill('#sourceQuestion','جشن چه روزی بود؟')
    page.click('#askLocal button[type=submit]')
    assert page.locator('#result p').count()==2
    def open_lessons(member):
        page.reload()
        assert page.locator('#lessonList li').count()==0
        page.click('#dock [data-page=projects]')
        page.fill('#memberEmail',member+'@example.invalid')
        page.fill('#memberPass','test')
        page.click('#enterGallery',timeout=8000)
        page.wait_for_selector('#private',timeout=8000)
        page.click('#dock [data-page=home]')
        if not page.evaluate("document.getElementById('earPanel').open"):
            page.click('#earPanel summary')
    open_lessons('studio')
    for phrase,answer in [('آهنگ ۱','آرزوی محال'),('موقت','فقط امروز')]:
        page.fill('#earPhrase',phrase)
        page.fill('#lessonText',answer)
        page.click('#lessonSave')
    page.locator('#lessonList [data-pin]').first.click()
    assert page.locator('#lessonList [aria-pressed=true]').count()==1
    assert page.evaluate('document.documentElement.scrollWidth<=360')
    open_lessons('another')
    assert page.locator('#lessonList li').count()==0
    open_lessons('studio')
    assert page.locator('#lessonList li').count()==1
    assert lesson_message('آهنگ 1')=='آرزوی محال'
    lesson_message('به جاش بگو وارش شو')
    lesson_message('آره')
    page.click('#freshTalk')
    assert lesson_message('آهنگ ۱')=='وارش شو'
    open_lessons('studio')
    assert lesson_message('آهنگ ۱')=='وارش شو'
    page.once('dialog',lambda dialog:dialog.dismiss())
    page.click('#earClear')
    assert page.locator('#lessonList li').count()==1
    page.once('dialog',lambda dialog:dialog.accept())
    page.click('#earClear')
    open_lessons('studio')
    assert page.locator('#lessonList li').count()==0
    print('Lesson browser persistence, account isolation, edits, cancelled clear and deletion passed')
    page.click('#earPanel summary')
    page.click('#newChat')
    assert 'مراسم' in lesson_message('برام دعوت‌نامه اداری تهیه کن')
    invitation=lesson_message('جشن افتتاحیه، ساعت ۱۷:۳۰ در رشت')
    assert 'از شما دعوت' in invitation and '۱۷:۳۰' in invitation
    assert 'رفیق' in lesson_message('لطفاً خودمونی‌تر باشه')
    page.click('#newChat')
    lesson_message('متن: کنسرت در رشت برگزار می‌شود. کنسرت روز جمعه شروع می‌شود.')
    assert 'رشت' in lesson_message('کنسرت کجاست؟')
    assert lesson_message('چه روزی؟').startswith('جمعه')
    page.click('#exchanges [data-quick-answer]:has-text("ساعت چند")')
    assert 'مدرک کافی' in page.locator('#exchanges div:last-child p:last-of-type').inner_text()
    assert lesson_message('کجاست؟').startswith('رشت')
    print('Grounded chat citation, missing time and topic retention passed')
    assert 'اگر می‌توانید' in lesson_message('رسمی کن: اگه می‌تونید خبر رو بگین')
    page.click('#newChat')
    lesson_message('متن: بلیت رشت ۱۲۰ هزار تومان است. بلیت ساری ۱۵۰ هزار تومان است.')
    page.click('#exchanges [data-quick-answer]:has-text("ارزون")',timeout=5000)
    price_reply=page.locator('#exchanges div:last-child p:last-of-type').inner_text()
    assert 'بلیت رشت' in price_reply and '۳۰٬۰۰۰' in price_reply and '[جملهٔ ۲]' in price_reply
    assert '۲۷۰٬۰۰۰' in lesson_message('جمعشون چنده؟')
    assert page.evaluate('document.documentElement.scrollWidth<=360')
    print('Persian price comparison, references and follow-up sum passed')
    page.click('#newChat')
    page.click('#starters [data-start*="پاپ"]')
    page.click('#send')
    page.click('#exchanges [data-quick-answer]:has-text("ده ضرب تندتر")',timeout=5000)
    assert '۱۲۰ ضرب' in page.locator('#exchanges div:last-child p:last-of-type').inner_text()
    assert '۱۱۰ ضرب' in lesson_message('برگرد به قبلی')
    page.locator('#exchanges [data-plan=music]').last.click(timeout=5000)
    assert page.input_value('#localBpm')=='110' and page.input_value('#localSeconds')=='20' and page.is_checked('#localDrums')
    page.click('#localMusic')
    with page.expect_download() as exported:page.click('#result a')
    assert exported.value.path().stat().st_size>10000
    page.click('#dock [data-page=home]')
    page.click('#newChat')
    page.click('#starters [data-start*="عمودی"]')
    page.click('#send')
    assert '۲۵ ثانیه' in lesson_message('ده ثانیه بیشتر')
    page.locator('#exchanges [data-plan=video]').last.click(timeout=5000)
    scene=page.frame_locator('#scene')
    scene.locator('#story').wait_for(state='visible',timeout=8000)
    assert '2 صحنه · 25 ثانیه' in scene.locator('#storyHint').inner_text() and scene.locator('#frameShape').input_value()=='portrait'
    assert page.evaluate('document.documentElement.scrollWidth<=360')
    print('Workshop reading, tone, mobile WAV and film handoff passed')
    page.click('#dock [data-page=home]')
    page.click('#newChat')
    assert '۱۴۵ ثانیه' in lesson_message('جمع زمان: ۱۵ ثانیه، ۲ دقیقه و ۱۰ ثانیه')
    assert 'melody' in lesson_message('ملودی به انگلیسی')
    assert 'I remember' in lesson_message('مثال انگلیسی')
    assert 'ویرگول' in lesson_message('بررسی JSON: {"track":1,}')
    lesson_message('متن: گروه در ساری تمرین کرد. کنسرت در رشت بود.')
    assert 'بخش ۲' in lesson_message('جستجو در متن: رشت')
    page.click('#newChat')
    assert 'بند اول' in lesson_message('یه ترانه غمگین درباره بارون بنویس')
    assert 'بند دوم' in lesson_message('بند دوم')
    assert '۷۶ ضرب' in lesson_message('براش آهنگ بساز')
    assert '۳۰ ثانیه' in lesson_message('براش کلیپ بساز')
    page.once('dialog',lambda dialog:dialog.accept())
    page.locator('#exchanges [data-plan=video]').last.click(timeout=5000)
    assert 'هر بار بارون' in scene.locator('#lyricText').input_value()
    assert not scene.locator('#cueError').inner_text()
    with page.expect_download() as exported_text:scene.locator('#saveCues').click(timeout=5000)
    assert len(exported_text.value.path().read_text().splitlines())==8
    page.click('#dock [data-page=home]')
    lesson_message('طرح کاور منظره')
    page.click('#exchanges [data-plan=image]',timeout=6000)
    assert scene.locator('#weather').input_value()=='rain'
    assert scene.locator('#forest').is_checked()
    assert scene.locator('#save').is_visible()
    page.click('#dock [data-page=home]')
    page.click('#newChat')
    assert 'آلبوم' in lesson_message('یادت بمونه: اسم آلبوم = کوه عشق')
    lesson_message('آره')
    assert lesson_message('اسم آلبوم')=='کوه عشق'
    page.click('[data-correct-lesson]',timeout=5000)
    assert page.input_value('#lessonText')=='کوه عشق'
    assert page.evaluate('document.documentElement.scrollWidth<=360')
    page.click('#newChat')
    page.click('#starters [data-start*="داستان"]')
    page.click('#send')
    page.wait_for_selector('#exchanges p:has-text("روی سیم‌های گیتار")',timeout=6500)
    page.click('#exchanges [data-quick-answer]:has-text("شادترش کن")',timeout=4500)
    page.wait_for_selector('#exchanges p:has-text("زدیم زیر خنده")',timeout=4500)
    page.click('#exchanges [data-quick-answer]:has-text("تبدیلش به ترانه")',timeout=4500)
    page.wait_for_selector('#exchanges p:has-text("گیتارمو بغل کردم")',timeout=4500)
    assert page.evaluate('document.documentElement.scrollWidth<=360')
    page.click('#newChat')
    page.click('#starters [data-start^="استدلال"]')
    page.click('#send')
    assert 'بله' in page.inner_text('#exchanges')
    assert 'صدا شفاف' in lesson_message('فرض موقت: صدا شفاف نیست')
    assert lesson_message('نتیجه اصلی').startswith('بله')
    assert 'تناقض' in lesson_message('اضافه کن: صدا شفاف نیست')
    assert lesson_message('برگرد به قبل').startswith('بله')
    assert page.evaluate('document.documentElement.scrollWidth<=360')
    page.click('#newChat')
    lesson_message('متن: رضا یک دفتر خرید. زهرا سه کتاب خرید.')
    assert lesson_message('زهرا چی خرید؟').startswith('سه کتاب')
    assert lesson_message('مسئله: همه پرندگان بال دارند. سار پرنده است. آیا سار بال دارد؟').startswith('بله')
    page.click('#newChat')
    assert '۱۵۰ ثانیه' in lesson_message('مدت کل: دو دقیقه و نیم')
    assert 'tree' in lesson_message('درخت به انگلیسی')
    assert '۹۰۰ ثانیه' in lesson_message('یه کلیپ عمودی از جنگل به مدت یک ربع بساز')
    page.click('#newChat')
    page.click('#starters [data-start^="بودجه"]')
    page.click('#send')
    assert '۸۵۰٬۰۰۰' in page.inner_text('#exchanges')
    assert '۶۵۰٬۰۰۰' in lesson_message('اگه ضبط ۱ میلیون تومان بشه چی؟')
    assert '۸۵۰٬۰۰۰' in lesson_message('ریز هزینه‌ها')
    assert 'کم میاری' in lesson_message('اضافه کن: دو بلیت هر کدوم ۵۰۰ هزار تومان')
    assert '۸۵۰٬۰۰۰' in lesson_message('برگرد به بودجه قبلی')
    assert page.evaluate('document.documentElement.scrollWidth<=360')
    print('Budget mobile edits, quantities and undo passed')
    page.click('#newChat')
    lesson_message('متن: اجرای رشت جمعه برگزار شد. اجرای ساری شنبه برگزار شد.')
    assert lesson_message('اجرای رشت چه روزی بود؟').startswith('جمعه')
    assert lesson_message('اون یکی چی؟').startswith('شنبه')
    assert lesson_message('نه، منظورم رشت بود').startswith('جمعه')
    page.click('#newChat')
    lesson_message('متن: کنسرت جمعه برگزار شد. کنسرت ساعت ۱۸ شروع شد. کنسرت در رشت برگزار شد. جشن شنبه در ساری برگزار شد.')
    schedule=lesson_message('کنسرت چه روزی، ساعت چند و کجا برگزار شد؟')
    assert all(v in schedule for v in ['روز — جمعه','ساعت — ۱۸','محل — رشت']),schedule
    alt=lesson_message('اون یکی چی؟')
    assert 'ساری' in alt and '۱۸' not in alt and 'پیدا نکردم' in alt,alt
    print('Multi-part reader transfer passed')
    print('Reader topic transfer and correction passed')
    print('Five-skill transfer mobile checks passed')
    print('Conditional inference mobile chain, hypothetical and undo passed')
    print('Persian transformer browser draft, emotional revision and format switch passed')
    print('Companion mobile voice feedback, writing, recall, audio and landscape passed')
    import os
    if os.getenv('GITHUB_ACTIONS')=='true' and os.getenv('GITHUB_REF')=='refs/heads/main':
        from public_home import check_home
        check_home(browser)  # Verify the lightweight entry, member form and mobile navigation.
    browser.close()
