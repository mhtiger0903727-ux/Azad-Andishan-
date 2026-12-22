'use strict';
(() => {
  // Public client configuration only. Never put a secret/service_role key here.
  const config = Object.freeze({url:'https://ouqojodxcipwfmdywmsb.supabase.co', publishableKey:"sb_publishable_Ne_99-zqSB9ln1k3XRfbvA_WyxZPhKK", enableAccounts:true,captchaSiteKey:'', enableMedia:false, enableDeletion:false, enablePush:false, vapidPublic:''});
  const $ = id => document.getElementById(id);
  const adminMode=new URLSearchParams(location.search).get('admin')==='1';
  const publicAccounts=config.enableAccounts&&!adminMode;
  const loginAllowed=publicAccounts||adminMode;
  // Only fully verified ordinary member sign-ins may be retained across restarts.
  const memberAuthKey='azad-member-auth-v2';
  const volatileAuth=new Map();
  let retainMemberAuth=false;
  try{retainMemberAuth=publicAccounts&&!!localStorage.getItem(memberAuthKey);}catch{}
  const memberAuthStorage={
    getItem(key){if(retainMemberAuth){try{return localStorage.getItem(key);}catch{}}return volatileAuth.get(key)??null;},
    setItem(key,value){volatileAuth.set(key,value);if(retainMemberAuth){try{localStorage.setItem(key,value);}catch{}}},
    removeItem(key){volatileAuth.delete(key);try{localStorage.removeItem(key);}catch{}if(key===memberAuthKey)retainMemberAuth=false;}
  };
  function beginTemporaryMemberAuth(){if(!publicAccounts)return;retainMemberAuth=false;volatileAuth.clear();try{localStorage.removeItem(memberAuthKey);}catch{}}
  function rememberVerifiedMember(){
    if(!publicAccounts||!user||mustVerify||recoveryPending||['admin','moderator'].includes(staffRole))return;
    if(retainMemberAuth)return;
    const value=volatileAuth.get(memberAuthKey);if(!value)return;
    try{localStorage.setItem(memberAuthKey,value);retainMemberAuth=true;}catch{}
  }
  if(adminMode){document.body.classList.remove('public-mode');document.body.classList.add('admin-mode');$('accountTitle').textContent='ورود مدیریت';$('accountIntro').textContent='ورود فقط برای مدیر یا ناظر مجاز؛ دسترسی طبق تنظیمات امنیتی حساب بررسی می‌شود.';$('accountHelp').textContent='ایمیل و رمز حساب مدیریتی را وارد کنید.';$('adminReturn').hidden=false;$('signupBtn').hidden=true;$('resetRequest').hidden=true;$('loginBtn').textContent='ورود مدیریت';document.title='مدیریت | آزاد اندیشان';}
  if('scrollRestoration' in history)history.scrollRestoration='manual';
  function updateView(navigate=false){
    if(adminMode)return;
    let hash=location.hash.slice(1);
    if(!hash&&uuidOk(new URLSearchParams(location.search).get('post'))){hash='feedTitle';history.replaceState(null,'',location.pathname+location.search+'#feedTitle');}
    // Only completed public pages are released. Re-enable member routes individually after testing.
    const retired=new Set(['memberTools','notificationPanel','filesSection','clubSection','supportSection','myStories']);if(!publicAccounts)retired.add('account');
    if(retired.has(hash)){hash=hash==='myStories'?'storySection':'home';history.replaceState(null,'',location.pathname+location.search+'#'+hash);}
    const views={account:'account',feedTitle:'feed',feedSection:'feed',weeklySection:'weekly',installSection:'install',about:'about',newsSection:'news',musicSection:'music',storySection:'stories'};
    document.body.classList.add('public-mode');
    document.body.dataset.view=views[hash]||'home';
    $('messagesUnavailable').hidden=true;
    // Load only the requested page, without waiting for unrelated public queries.
    if(navigate&&$('storyViewer').open)$('storyViewer').close();

    if(hash!=='musicSection'){
      if($('musicDetailDialog').open)$('musicDetailDialog').close();
      if($('musicPlaylistDialog').open)$('musicPlaylistDialog').close();
      if($('musicQueueDialog').open&&!musicCurrent)$('musicQueueDialog').close();
    }
    const ownStories=false,storyMember=false;
    $('storyHeading').textContent=ownStories?'استوری من':'استوری‌ها';
    $('storyPublicTab').setAttribute('aria-current',ownStories?'false':'page');
    $('myStories').setAttribute('aria-current',ownStories?'page':'false');
    $('storyGuestHelp').hidden=true;
    $('storyForm').hidden=!ownStories||!storyMember;
    $('storyRefresh').hidden=ownStories&&!storyMember;
    if(navigate){
      if(db&&!bootBusy){$('status').classList.add('status-quiet');loadPublicRoute();}
      else if(publicRouteNeedsDb())void boot();
      else showStaticPublicPage();
    }
    if(ownStories&&!storyMember)$('storyList').replaceChildren();
    if(navigate&&hash==='filesSection'&&db&&profile)run(loadMyFiles);
    if(navigate&&hash==='clubSection'&&db)run(loadClub);
    if(navigate&&hash==='supportSection'&&db&&profile)run(()=>loadSupport(false));
    if(navigate&&hash==='notificationPanel'&&db&&profile)run(loadNotifications);
    if(navigate)requestAnimationFrame(()=>window.scrollTo({top:0,behavior:'instant'}));
  }
  function publicReadError(view){
    if(document.body.dataset.view!==view||adminMode)return;
    notice('اطلاعات این بخش از سرور نرسید. اتصال رو بررسی کن و دوباره بزن.');
    $('connectionRetry').hidden=false;
  }
  function loadPublicRoute(){
    if(!db||adminMode)return;
    const view=document.body.dataset.view;
    $('connectionRetry').hidden=true;
    if(!['feed','news','weekly','stories','music'].includes(view))return;
    if(view==='feed'){
      void refresh().catch(()=>{publicReadError('feed');$('emptyFeed').hidden=false;$('emptyFeed').textContent='بارگذاری مطالب انجام نشد. از جستجو دوباره تلاش کنید.';});
    }else if(view==='music')void loadMusic();
    else if(view==='news')void loadNews().catch(()=>{publicReadError('news');$('newsList').replaceChildren(el('p','بارگذاری اخبار انجام نشد. دوباره این صفحه را باز کنید.','muted'));});
    else if(view==='stories')void loadStories().catch(()=>{publicReadError('stories');$('storyList').replaceChildren(el('p','بارگذاری استوری انجام نشد. به‌روزرسانی را بزنید.','muted'));});
    else if(view==='weekly')void loadWeekly().catch(()=>{publicReadError('weekly');$('weeklyList').replaceChildren(el('p','بارگذاری ایده‌های برتر انجام نشد. دوباره تلاش کنید.','muted'));});
  }
  window.addEventListener('hashchange',()=>updateView(true));
  window.addEventListener('pageshow',e=>{if(e.persisted&&!adminMode)updateView(true);});
  function authButtons(){for(const id of ['signupBtn','resetRequest','confirmEmailBtn','resendEmailBtn','recoverBtn'])$(id).disabled=authBusy||!publicAccounts||!db;$('loginBtn').disabled=authBusy||!loginAllowed||!db;}
  const el = (tag, text, cls) => {const node=document.createElement(tag); if(text!==undefined) node.textContent=text; if(cls) node.className=cls; return node;};
  let db=null, user=null, profile=null, offset=0, generation=0, busy=false;
  let staffRole=null, staffPasswordOnly=false, staffIsOwner=false, assurance=null, pendingFactor=null, mustVerify=false, recoveryPending=false, authBusy=false;
  let savedOnly=false, activePeer=null, activeGroup=null;
  const uuidOk=v=>/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v||'');
  let sharedPost=new URLSearchParams(location.search).get('post');if(!uuidOk(sharedPost))sharedPost=null;
  const catNames={general:'عمومی',science:'علمی',culture:'فرهنگی',society:'اجتماعی',philosophy:'فلسفی',art:'هنری',technology:'فناوری'};
  const kindNames={post:'مطلب',idea:'ایده',debate:'مناظره',poll:'نظرسنجی'};
  const pageSize=20;
  // BEGIN PERSIAN DATE CORE (also exercised by source tests)
  const jalaliMin=1200,jalaliMax=1600,dayMs=86400000;
  const jalaliPartsUTC=new Intl.DateTimeFormat('en-US-u-ca-persian-nu-latn',{timeZone:'UTC',year:'numeric',month:'numeric',day:'numeric'});
  const jalaliPartsTehran=new Intl.DateTimeFormat('en-US-u-ca-persian-nu-latn',{timeZone:'Asia/Tehran',year:'numeric',month:'numeric',day:'numeric'});
  const jalaliMonths=['فروردین','اردیبهشت','خرداد','تیر','مرداد','شهریور','مهر','آبان','آذر','دی','بهمن','اسفند'];
  function jalaliParts(date,formatter=jalaliPartsUTC){const p=formatter.formatToParts(date),get=k=>Number(p.find(x=>x.type===k).value);return {y:get('year'),m:get('month'),d:get('day')};}
  function jalaliKey(p){return p.y*10000+p.m*100+p.d;}
  function jalaliISO(y,m,d){
    if(!Number.isInteger(y)||y<jalaliMin-1||y>jalaliMax+1||!Number.isInteger(m)||m<1||m>12||!Number.isInteger(d)||d<1||d>31)return null;
    const target=jalaliKey({y,m,d});let lo=Math.floor(Date.UTC(y+621,0,1)/dayMs),hi=Math.floor(Date.UTC(y+623,0,1)/dayMs);
    while(lo<=hi){const mid=Math.floor((lo+hi)/2),date=new Date(mid*dayMs),key=jalaliKey(jalaliParts(date));if(key===target)return date.toISOString().slice(0,10);if(key<target)lo=mid+1;else hi=mid-1;}return null;
  }
  function jalaliDigits(s){return String(s).replace(/[۰-۹]/g,c=>String(c.charCodeAt(0)-1776)).replace(/[٠-٩]/g,c=>String(c.charCodeAt(0)-1632));}
  function jalaliText(p){return [String(p.y).padStart(4,'0'),String(p.m).padStart(2,'0'),String(p.d).padStart(2,'0')].join('/').replace(/[0-9]/g,c=>'۰۱۲۳۴۵۶۷۸۹'[Number(c)]);}
  function parseJalali(raw){const text=jalaliDigits(raw).trim().replace(/[.٫⁄／]/g,'/');const match=/^(\d{4})[/-](\d{1,2})[/-](\d{1,2})$/.exec(text)||/^(\d{4})(\d{2})(\d{2})$/.exec(text);if(!match)return null;const p={y:Number(match[1]),m:Number(match[2]),d:Number(match[3])};if(p.y<jalaliMin||p.y>jalaliMax)return null;const iso=jalaliISO(p.y,p.m,p.d);return iso?{...p,iso}:null;}
  function isoToJalaliText(iso){if(!/^\d{4}-\d{2}-\d{2}$/.test(iso||''))return '';const date=new Date(iso+'T00:00:00Z');if(!Number.isFinite(date.getTime())||date.toISOString().slice(0,10)!==iso)return '';return jalaliText(jalaliParts(date));}
  function jalaliMonthLength(y,m){const start=jalaliISO(y,m,1),next=jalaliISO(m===12?y+1:y,m===12?1:m+1,1);return Math.round((Date.parse(next)-Date.parse(start))/dayMs);}
  // END PERSIAN DATE CORE
  const jalaliDateOnly=new Intl.DateTimeFormat('fa-IR-u-ca-persian',{dateStyle:'long',timeZone:'UTC'});
  const todayJalali=()=>jalaliParts(new Date(),jalaliPartsTehran);
  function readJalaliField(input){const raw=input.value.trim(),p=parseJalali(raw);input.setCustomValidity(!raw?(input.required?'تاریخ شمسی را انتخاب کنید.':''):p?'':'تاریخ شمسی معتبر بین سال‌های ۱۲۰۰ تا ۱۶۰۰ وارد کنید.');if(p)input.value=jalaliText(p);return p?.iso||null;}
  function setJalaliField(input,p){input.value=p?jalaliText(p):'';input.setCustomValidity('');}
  const jalaliDialog=$('jalaliDialog'),jalaliHome=jalaliDialog.parentNode;let jalaliTarget=null,jalaliYear=1405,jalaliMonth=1;
  function closeJalali(){jalaliDialog.hidden=true;for(const b of document.querySelectorAll('[data-jalali-target]'))b.setAttribute('aria-expanded','false');jalaliHome.append(jalaliDialog);jalaliTarget=null;}
  for(let y=jalaliMax;y>=jalaliMin;y--){const o=document.createElement('option');o.value=String(y);o.textContent=y.toLocaleString('fa-IR',{useGrouping:false});$('jalaliYear').append(o);}
  jalaliMonths.forEach((name,i)=>{const o=document.createElement('option');o.value=String(i+1);o.textContent=name;$('jalaliMonth').append(o);});
  function renderJalali(){
    $('jalaliYear').value=String(jalaliYear);$('jalaliMonth').value=String(jalaliMonth);$('jalaliPrev').disabled=jalaliYear===jalaliMin&&jalaliMonth===1;$('jalaliNext').disabled=jalaliYear===jalaliMax&&jalaliMonth===12;
    const selected=parseJalali(jalaliTarget?.value||''),today=todayJalali(),first=jalaliISO(jalaliYear,jalaliMonth,1),offset=(new Date(first+'T00:00:00Z').getUTCDay()+1)%7,root=$('jalaliDays');root.replaceChildren();
    for(let i=0;i<offset;i++){const blank=document.createElement('span');blank.setAttribute('aria-hidden','true');root.append(blank);}
    for(let d=1;d<=jalaliMonthLength(jalaliYear,jalaliMonth);d++){const p={y:jalaliYear,m:jalaliMonth,d},b=document.createElement('button');b.type='button';b.textContent=d.toLocaleString('fa-IR');b.setAttribute('aria-label',d.toLocaleString('fa-IR')+' '+jalaliMonths[p.m-1]+' '+p.y.toLocaleString('fa-IR',{useGrouping:false}));b.setAttribute('aria-pressed',String(!!selected&&jalaliKey(selected)===jalaliKey(p)));b.dataset.today=String(jalaliKey(today)===jalaliKey(p));b.addEventListener('click',()=>{if(jalaliTarget)setJalaliField(jalaliTarget,p);closeJalali();});root.append(b);}
  }
  function openJalali(input){if(!input)return;if(jalaliTarget===input&&!jalaliDialog.hidden)return;closeJalali();jalaliTarget=input;const p=parseJalali(input.value)||todayJalali();jalaliYear=Math.min(jalaliMax,Math.max(jalaliMin,p.y));jalaliMonth=p.m;$('jalaliClear').hidden=input.required;input.closest('.jalali-field').after(jalaliDialog);renderJalali();jalaliDialog.hidden=false;for(const b of document.querySelectorAll('[data-jalali-target]'))b.setAttribute('aria-expanded',String(b.dataset.jalaliTarget===input.id));}
  function stepJalali(delta){let m=jalaliMonth+delta,y=jalaliYear;if(m===0){m=12;y--;}if(m===13){m=1;y++;}if(y<jalaliMin||y>jalaliMax)return;jalaliYear=y;jalaliMonth=m;renderJalali();}
  for(const input of document.querySelectorAll('[data-jalali-date]')){
    input.addEventListener('input',()=>{
      input.setCustomValidity('');
      const raw=jalaliDigits(input.value).replace(/[.٫⁄／]/g,'/');
      // Numeric keyboards may omit slash; accept a compact date and insert separators.
      if(/^\d{5,8}$/.test(raw))input.value=raw.slice(0,4)+'/'+raw.slice(4,6)+(raw.length>6?'/'+raw.slice(6):'');
      else if(/^\d{4}\/\d{3,4}$/.test(raw))input.value=raw.slice(0,7)+'/'+raw.slice(7);
      const p=parseJalali(input.value);if(p&&jalaliTarget===input&&!jalaliDialog.hidden){jalaliYear=p.y;jalaliMonth=p.m;renderJalali();}
    });
    input.addEventListener('click',()=>openJalali(input));
    input.addEventListener('blur',()=>readJalaliField(input));
    input.form?.addEventListener('reset',()=>{input.setCustomValidity('');if(jalaliTarget===input)closeJalali();});
  }
  for(const b of document.querySelectorAll('[data-jalali-target]'))b.addEventListener('click',()=>{const input=$(b.dataset.jalaliTarget);if(jalaliTarget===input&&!jalaliDialog.hidden)closeJalali();else openJalali(input);});
  $('jalaliYear').addEventListener('change',()=>{jalaliYear=Number($('jalaliYear').value);renderJalali();});$('jalaliMonth').addEventListener('change',()=>{jalaliMonth=Number($('jalaliMonth').value);renderJalali();});
  $('jalaliPrev').addEventListener('click',()=>stepJalali(-1));$('jalaliNext').addEventListener('click',()=>stepJalali(1));$('jalaliClose').addEventListener('click',()=>closeJalali());$('jalaliToday').addEventListener('click',()=>{if(jalaliTarget)setJalaliField(jalaliTarget,todayJalali());closeJalali();});$('jalaliClear').addEventListener('click',()=>{if(jalaliTarget&&!jalaliTarget.required)setJalaliField(jalaliTarget,null);closeJalali();});jalaliDialog.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();closeJalali();}});

  const dateFormat=new Intl.DateTimeFormat('fa-IR-u-ca-persian',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Tehran'});
  const clockFormat=new Intl.DateTimeFormat('fa-IR',{timeZone:'Asia/Tehran',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
  const persianHeaderDate=new Intl.DateTimeFormat('fa-IR-u-ca-persian',{timeZone:'Asia/Tehran',weekday:'long',year:'numeric',month:'long',day:'numeric'});
  const gregorianHeaderDate=new Intl.DateTimeFormat('fa-IR-u-ca-gregory',{timeZone:'Asia/Tehran',year:'numeric',month:'long',day:'numeric'});
  const calendarStartedAt=performance.now();
  const calendarSwitchMs=5000;
  // Only one calendar occupies the date line. Elapsed time avoids timer drift.
  document.getElementById('gDate')?.remove();
  function tick(){const now=new Date();$('clock').textContent=clockFormat.format(now);const gregorian=Math.floor((performance.now()-calendarStartedAt)/calendarSwitchMs)%2===1;const date=$('jDate');date.dataset.calendar=gregorian?'gregorian':'persian';date.textContent=gregorian?'میلادی: '+gregorianHeaderDate.format(now):'شمسی: '+persianHeaderDate.format(now);date.setAttribute('aria-label',gregorian?'تاریخ میلادی':'تاریخ شمسی');}
  tick(); setInterval(()=>{if(document.visibilityState==='visible')tick();},1000);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')tick();});
  $('drawer').inert=true;
  function menu(open){$('drawer').classList.toggle('open',open);$('overlay').classList.toggle('show',open);$('menuBtn').setAttribute('aria-expanded',String(open));$('drawer').setAttribute('aria-hidden',String(!open));$('drawer').inert=!open;if(open)$('closeBtn').focus();else $('menuBtn').focus();}
  // Leave native navigation available until the entire application has initialized.
  $('menuBtn').addEventListener('click',e=>{
    if($('slowStartup'))return;
    e.preventDefault();menu(!$('drawer').classList.contains('open'))
  });
  $('homeExplore').addEventListener('click',e=>{
    if($('slowStartup'))return;
    e.preventDefault();menu(true)
  });
  for(const id of ['menuBtn','homeExplore'])$(id).addEventListener('keydown',e=>{
    if(e.key===' '){e.preventDefault();$(id).click()}
  });
  $('closeBtn').addEventListener('click',()=>menu(false)); $('overlay').addEventListener('click',()=>menu(false));
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('drawer').classList.contains('open'))menu(false);});
  $('drawer').querySelectorAll('a').forEach(a=>a.addEventListener('click',e=>{menu(false);const href=a.getAttribute('href');if(!adminMode&&href?.startsWith('#')&&href===location.hash){e.preventDefault();updateView(true);}}));
  if(adminMode){document.querySelector('.brand-home').href='./#home';for(const a of $('drawer').querySelectorAll('a[href^="#"]')){const hash=a.getAttribute('href');if(hash!=='#account')a.href='./'+hash;}}
  function notice(t){$('status').classList.remove('status-quiet');$('status').textContent=t;const local=$('accountFeedback');if(authBusy||recoveryPending||$('account').contains(document.activeElement)){local.textContent=t;local.hidden=false;}}
  function result(r){if(r.error) throw r.error;return r.data;}
  function button(label, fn){const b=el('button',label,'btn btn-ghost');b.type='button';b.addEventListener('click',()=>run(fn,b));return b;}
  async function run(fn, btn){if(btn)btn.disabled=true;try{await fn();}catch(e){notice(e && e.code==='23505'?'این مورد قبلاً ثبت شده.':e && e.code==='P0001'?'تعداد عملیات زیاد است؛ یک دقیقه دیگر تلاش کنید.':'عملیات انجام نشد. اتصال، دسترسی و اطلاعات واردشده را بررسی کنید.');}finally{if(btn)btn.disabled=false;}}

  // Personal preferences are allowlisted; no user-supplied CSS, URLs or markup.
  const appearanceDefaults=Object.freeze({theme:'neon',layout:'classic',text_size:'normal'});
  const appearanceChoices={theme:['neon','light','forest','violet','ocean','sand','system'],layout:['classic','compact','magazine','soft'],text_size:['normal','large','larger']};
  const appearanceMedia=window.matchMedia('(prefers-color-scheme: dark)');
  const appearanceDialog=$('appearanceDialog');
  let appearanceScope='guest',appearanceRevision=0,appearanceSaving=false,appearanceDraftChanged=false,appearancePending=false;
  function cleanAppearance(value){const out={};for(const k of Object.keys(appearanceDefaults))out[k]=appearanceChoices[k].includes(value?.[k])?value[k]:appearanceDefaults[k];return out;}
  const appearanceKey=scope=>'azad.appearance.v1.'+scope;
  function readAppearance(scope){try{const raw=localStorage.getItem(appearanceKey(scope));return raw?cleanAppearance(JSON.parse(raw)):null;}catch{return null;}}
  function storeAppearance(scope,value){try{localStorage.setItem(appearanceKey(scope),JSON.stringify(value));return true;}catch{return false;}}
  function readAppearancePending(scope){try{return localStorage.getItem(appearanceKey(scope)+'.pending')==='1';}catch{return false;}}
  function setAppearancePending(scope,pending){try{if(pending)localStorage.setItem(appearanceKey(scope)+'.pending','1');else localStorage.removeItem(appearanceKey(scope)+'.pending');}catch{}}
  async function appearanceRequest(query,single=false){const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),8000);try{const request=query.abortSignal(controller.signal);return await(single?request.maybeSingle():request);}finally{clearTimeout(timer);}}
  let appearanceSaved=readAppearance('guest')||{...appearanceDefaults},appearanceDraft={...appearanceSaved};
  function renderAppearance(){const root=document.documentElement,p=appearanceDialog.open?appearanceDraft:appearanceSaved;root.dataset.theme=p.theme==='system'?(appearanceMedia.matches?'neon':'light'):p.theme;root.dataset.layout=p.layout;root.dataset.textSize=p.text_size;for(const [attr,key] of [['theme','theme'],['layout','layout'],['size','text_size']])for(const b of appearanceDialog.querySelectorAll('[data-'+attr+'-option]'))b.setAttribute('aria-pressed',String(b.getAttribute('data-'+attr+'-option')===p[key]));}
  function closeAppearance(){if(appearanceSaving)return;appearanceDialog.close();}
  function openAppearance(){if(appearanceDialog.open)return;menu(false);appearanceDraft={...appearanceSaved};appearanceDraftChanged=false;$('appearanceStatus').textContent=appearancePending?'آخرین انتخاب روی این دستگاه ذخیره شده؛ برای همگام‌سازی دوباره ذخیره را بزن.':'تغییرات را امتحان کن؛ برای نگه‌داشتن آن‌ها ذخیره را بزن.';appearanceDialog.showModal();renderAppearance();}
  function eligibleAppearanceUser(){return user?.id&&!mustVerify&&!recoveryPending&&(!adminMode||staffAccess())?user.id:null;}
  async function refreshAppearanceScope(){const uid=eligibleAppearanceUser(),scope=uid?'account.'+uid:'guest';if(scope===appearanceScope)return;appearanceScope=scope;appearanceRevision++;appearanceSaving=false;$('appearanceSave').disabled=false;if(appearanceDialog.open)appearanceDialog.close();appearanceSaved=readAppearance(scope)||readAppearance('guest')||{...appearanceDefaults};appearancePending=!!uid&&readAppearancePending(scope);appearanceDraft={...appearanceSaved};appearanceDraftChanged=false;renderAppearance();if(!uid||!db||appearancePending)return;const rev=appearanceRevision;try{const r=result(await appearanceRequest(db.from('appearance_preferences').select('theme,layout,text_size').eq('user_id',uid),true));if(appearanceScope!==scope||appearanceRevision!==rev)return;if(r){appearanceSaved=cleanAppearance(r);storeAppearance(scope,appearanceSaved);if(!appearanceDialog.open||!appearanceDraftChanged)appearanceDraft={...appearanceSaved};renderAppearance();}}catch{}}
  $('appearanceOpen').addEventListener('click',openAppearance);
  $('appearanceClose').addEventListener('click',closeAppearance);
  appearanceDialog.addEventListener('cancel',e=>{if(appearanceSaving)e.preventDefault();});
  appearanceDialog.addEventListener('close',()=>{appearanceDraft={...appearanceSaved};renderAppearance();$('menuBtn').focus();});
  for(const [attr,key] of [['theme','theme'],['layout','layout'],['size','text_size']])for(const b of appearanceDialog.querySelectorAll('[data-'+attr+'-option]'))b.addEventListener('click',()=>{if(appearanceSaving)return;appearanceDraftChanged=true;appearanceDraft=cleanAppearance({...appearanceDraft,[key]:b.getAttribute('data-'+attr+'-option')});renderAppearance();});
  $('appearanceReset').addEventListener('click',()=>{if(appearanceSaving)return;appearanceDraftChanged=true;appearanceDraft={...appearanceDefaults};renderAppearance();});
  $('appearanceSave').addEventListener('click',async()=>{if(appearanceSaving)return;const scope=appearanceScope,uid=eligibleAppearanceUser(),value=cleanAppearance(appearanceDraft),rev=++appearanceRevision;appearanceSaved=value;const local=storeAppearance(scope,value);if(!uid){appearanceDialog.close();if(!local)notice('ظاهر تغییر کرد؛ ذخیره مرورگر در دسترس نبود.');return;}appearanceSaving=true;appearancePending=true;if(local)setAppearancePending(scope,true);$('appearanceSave').disabled=true;$('appearanceStatus').textContent='در حال ذخیره تنظیمات حساب…';let remote=false;try{result(await appearanceRequest(db.from('appearance_preferences').upsert({user_id:uid,...value},{onConflict:'user_id'})));remote=true;if(appearanceScope===scope&&appearanceRevision===rev)setAppearancePending(scope,false);}catch{}finally{if(appearanceScope!==scope||appearanceRevision!==rev)return;appearanceSaving=false;appearancePending=!remote;$('appearanceSave').disabled=false;appearanceDialog.close();if(!remote)notice(local?'ظاهر در این دستگاه ذخیره شد؛ همگام‌سازی حساب انجام نشد.':'ظاهر تغییر کرد؛ ذخیره دائمی انجام نشد.');}});
  appearanceMedia.addEventListener?.('change',renderAppearance);
  renderAppearance();

  function requireMember(){if(!publicAccounts||!db||!user||!profile||mustVerify||recoveryPending){notice('ابتدا وارد حساب شوید و نام نمایشی خود را ثبت کنید.');return false;}return true;}
  function staffAccess(){return adminMode&&!!user&&!mustVerify&&!recoveryPending&&['admin','moderator'].includes(staffRole)&&(assurance==='aal2'||(assurance==='aal1'&&staffRole==='admin'&&staffPasswordOnly));}

  // Internal admin pages retain the existing in-memory authenticated session.
  const adminPageButtons=[...document.querySelectorAll('[data-admin-target]')];
  const adminPages=[...document.querySelectorAll('[data-admin-page]')];
  let activeAdminPage='dashboard',adminRouteRevision=0;
  function adminPageAllowed(page){if(!staffAccess())return false;if(page==='dashboard')return true;const b=adminPageButtons.find(x=>x.dataset.adminTarget===page);if(!b)return false;return b.dataset.adminRole==='staff'||(staffRole==='admin'&&(b.dataset.adminRole==='admin'||(b.dataset.adminRole==='owner'&&staffIsOwner)));}
  function renderAdminPage(){
    const allowed=staffAccess();
    document.body.classList.toggle('admin-authenticated',adminMode&&allowed);
    if(!adminPageAllowed(activeAdminPage))activeAdminPage='dashboard';
    document.body.dataset.adminView=activeAdminPage;
    for(const b of adminPageButtons)b.hidden=!adminPageAllowed(b.dataset.adminTarget);
    for(const page of adminPages)page.hidden=!allowed||page.dataset.adminPage!==activeAdminPage||!adminPageAllowed(page.dataset.adminPage);
    $('adminDashboard').hidden=!allowed||activeAdminPage!=='dashboard';
    $('adminPageNav').hidden=!allowed||activeAdminPage==='dashboard';
    $('adminSessionBar').hidden=!allowed;
    $('adminPageLabel').textContent=adminPageButtons.find(b=>b.dataset.adminTarget===activeAdminPage)?.querySelector('strong')?.textContent||'';
    $('adminExtras').hidden=!allowed||staffRole!=='admin';
    $('ownerTools').hidden=!allowed||!staffIsOwner;
    if(adminMode&&allowed&&activeAdminPage==='security')$('passwordSettings').open=true;
    // Keep MFA controls available to staff; password-only owners need not enroll.
    if(adminMode&&allowed&&activeAdminPage==='security'&&!staffPasswordOnly)$('securityPanel').hidden=false;
  }
  function requestedAdminPage(){const hash=location.hash.slice(1);return hash.startsWith('admin-')?hash.slice(6):'dashboard';}
  function writeAdminRoute(page,replace=false){if(!adminMode)return;const hash=page==='dashboard'?'#account':'#admin-'+page;if(location.hash!==hash)history[replace?'replaceState':'pushState'](null,'',location.pathname+location.search+hash);}
  async function loadAdminPage(page){if(!adminPageAllowed(page))return;const loaders={music:loadMusicAdmin,profile:loadStaffProfile,stories:loadAdminStories,notifications:loadStaffNotifications,invites:loadStaffInvites,settings:loadSiteSettings,staff:loadStaffDirectory,support:()=>loadSupport(true),members:loadMemberCases,files:loadPublicFiles,news:loadAdminNews,health:loadSiteHealth,analytics:async()=>{await Promise.all([run(loadAdminExtras),run(loadDashboard)]);},deletions:loadAdminExtras,reports:loadReportQueue,audit:loadAuditQueue};if(loaders[page])await run(loaders[page]);}
  async function navigateAdmin(page,{historyMode='push',load=true}={}){
    if(!jalaliDialog.hidden)closeJalali();
    maskPasswords();
    if(!staffAccess())return;
    if(!adminPageAllowed(page))page='dashboard';
    activeAdminPage=page;const rev=++adminRouteRevision;renderAdminPage();
    if(historyMode!=='none')writeAdminRoute(page,historyMode==='replace');
    requestAnimationFrame(()=>{if(rev===adminRouteRevision){window.scrollTo({top:0,behavior:'instant'});if(page==='security')$('newPassword').focus({preventScroll:true});else if(page!=='dashboard')$('adminBack').focus({preventScroll:true});}});
    if(load)await loadAdminPage(page);
  }
  for(const b of adminPageButtons)b.addEventListener('click',()=>void navigateAdmin(b.dataset.adminTarget));
  $('adminBack').addEventListener('click',()=>void navigateAdmin('dashboard'));
  $('adminLogout').addEventListener('click',()=>$('signOut').click());
  function syncAdminRoute(){if(adminMode&&staffAccess())void navigateAdmin(requestedAdminPage(),{historyMode:'replace'});}
  window.addEventListener('popstate',syncAdminRoute);
  window.addEventListener('hashchange',syncAdminRoute);

  function accountView(){ $('memberAccountLink').hidden=!publicAccounts;$('memberAccountLink').textContent=user?'حساب شخصی':'ورود / ثبت‌نام';void refreshAppearanceScope(); $('ownerTools').hidden=!staffAccess()||!staffIsOwner;for(const opt of $('staffInviteRole').options)opt.disabled=opt.value!=='member'&&!staffIsOwner;if(!staffIsOwner)$('staffInviteRole').value='member'; $('supportMemberTools').hidden=!publicAccounts||!profile||mustVerify||recoveryPending;$('supportAccess').hidden=!$('supportMemberTools').hidden; $('clubPersonal').hidden=!publicAccounts||!profile||mustVerify||recoveryPending; $('memberCase').hidden=true;$('memberCase').textContent='';if(profile&&!mustVerify&&!recoveryPending)run(loadOwnCase); $('avatarControls').hidden=!config.enableMedia||!profile||mustVerify||recoveryPending;const av=$('profileAvatar');av.hidden=true;av.removeAttribute('src');if(profile?.avatar_media_id&&!mustVerify&&!recoveryPending)attachAvatar(av,profile.avatar_media_id,true); $('fileMemberTools').hidden=!publicAccounts||!profile||mustVerify||recoveryPending;$('fileAccessHelp').hidden=!$('fileMemberTools').hidden; $('storyForm').hidden=!publicAccounts||!profile||mustVerify||recoveryPending; $('memberTools').hidden=!profile||mustVerify||recoveryPending; $('recoveryNotice').hidden=!recoveryPending; $('passwordSettings').hidden=!user||mustVerify;$('passwordChangeForm').hidden=mustVerify;if(recoveryPending)$('passwordSettings').open=true; $('savedBtn').hidden=!profile||mustVerify; $('adminExtras').hidden=staffRole!=='admin'||!staffAccess(); $('authPanel').hidden=!!user; $('profilePanel').hidden=!publicAccounts||!user||mustVerify||recoveryPending; $('composePanel').hidden=!profile||mustVerify||recoveryPending; $('securityPanel').hidden=!user||(adminMode&&staffPasswordOnly&&staffAccess()); $('moderationPanel').hidden=!staffAccess(); $('signOut').hidden=!user; $('accountName').textContent=profile?profile.display_name:'تکمیل پروفایل';$('memberSummary').textContent=profile?'پنل شخصی شما':'نام نمایشی خود را برای فعال شدن پنل ثبت کنید.'; $('displayName').value=profile?profile.display_name:''; $('bio').value=profile?profile.bio:''; updateBioCount();updateView();renderAdminPage(); }
  async function loadProfile(){profile=publicAccounts&&user&&!recoveryPending&&!mustVerify?result(await db.from('profiles').select('id,display_name,bio,avatar_media_id').eq('id',user.id).maybeSingle()):null;accountView();if(profile&&!mustVerify)await loadMemberSettings();}
  async function refresh(){generation++;offset=0;$('moreBtn').hidden=true;$('emptyFeed').hidden=true;$('feed').replaceChildren();await loadFeed();}
  const validEmail=()=>{const v=$('email').value.trim();return $('email').validity.valid&&v?v:'';};
  const validNewPassword=p=>p.length>=12&&p.length<=128;
  const normalizeOtp=v=>v.trim().replace(/[۰-۹]/g,c=>String(c.charCodeAt(0)-1776)).replace(/[٠-٩]/g,c=>String(c.charCodeAt(0)-1632));
  const validOtp=v=>/^\d{6}$/.test(v);
  let captchaToken='',captchaWidgetId=null,captchaLoading=false;
  function setupCaptcha(){
    if(!config.captchaSiteKey||captchaLoading||captchaWidgetId!==null)return;
    $('captchaWrap').hidden=false;captchaLoading=true;
    const script=el('script');script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';script.async=true;
    script.onload=()=>{try{window.turnstile.ready(()=>{captchaWidgetId=window.turnstile.render('#captchaWidget',{sitekey:config.captchaSiteKey,theme:'dark',callback:token=>{captchaToken=token;$('captchaHelp').textContent='';},'expired-callback':()=>{captchaToken='';},'error-callback':()=>{captchaToken='';$('captchaHelp').textContent='محافظت ضدربات در دسترس نیست؛ دوباره تلاش کنید.';}});});}catch{ $('captchaHelp').textContent='محافظت ضدربات بارگذاری نشد.';}};
    script.onerror=()=>{$('captchaHelp').textContent='محافظت ضدربات بارگذاری نشد؛ صفحه را تازه‌سازی کنید.';};
    document.head.append(script);
  }
  function captchaOptions(){if(!config.captchaSiteKey)return {};if(!captchaToken)throw Error('captcha required');return {captchaToken};}
  function resetCaptcha(){captchaToken='';if(captchaWidgetId!==null)try{window.turnstile.reset(captchaWidgetId);}catch{}}

  for(const id of ['confirmEmailCode','recoveryCode','mfaCode','passwordNonce'])$(id).addEventListener('input',()=>{$(id).value=normalizeOtp($(id).value);});
  const updateBioCount=()=>{$('bioCount').textContent=$('bio').value.length.toLocaleString('fa-IR')+' / ۵۰۰ نویسه';};
  $('bio').addEventListener('input',updateBioCount);
  async function authOperation(fn){
    if(!db||!loginAllowed||authBusy)return;authBusy=true;
    for(const id of ['loginBtn','signupBtn','resetRequest','confirmEmailBtn','resendEmailBtn','recoverBtn'])$(id).disabled=true;
    try{await fn();}catch(e){notice(e?.status===429?'درخواست‌های زیادی ارسال شد؛ کمی بعد تلاش کنید.':'احراز هویت انجام نشد. اطلاعات، کد و اتصال را بررسی کنید.');}
    finally{resetCaptcha();authBusy=false;authButtons();}
  }
  async function checkedUser(){
    const u=result(await db.auth.getUser()).user;
    if(!u||!u.email_confirmed_at||u.is_anonymous){await db.auth.signOut({scope:'local'});throw Error('confirmed email required');}
    return u;
  }
  // Visibility is temporary and independent per field; never store the password.
  const passwordToggles=[...document.querySelectorAll('[data-password-toggle]')];
  function setPasswordVisibility(toggle,visible){
    const input=$(toggle.dataset.passwordToggle);if(!input)return;
    const label=input.autocomplete==='new-password'?'رمز جدید':'رمز عبور';
    input.type=visible?'text':'password';
    toggle.setAttribute('aria-pressed',String(visible));
    toggle.setAttribute('aria-label',(visible?'پنهان کردن ':'نمایش ')+label);
    toggle.title=(visible?'پنهان کردن ':'نمایش ')+label;
  }
  function maskPasswords(){for(const toggle of passwordToggles)setPasswordVisibility(toggle,false);}
  for(const toggle of passwordToggles){
    const input=$(toggle.dataset.passwordToggle);if(!input)continue;
    setPasswordVisibility(toggle,false);toggle.hidden=false;
    toggle.addEventListener('click',()=>setPasswordVisibility(toggle,input.type==='password'));
    input.form?.addEventListener('submit',()=>setPasswordVisibility(toggle,false),true);
    input.form?.addEventListener('reset',()=>setPasswordVisibility(toggle,false));
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden)maskPasswords();});
  window.addEventListener('pagehide',maskPasswords);
  window.addEventListener('hashchange',maskPasswords);
  window.addEventListener('popstate',maskPasswords);

  async function loginOrSignup(signup){
    maskPasswords();
    if(signup&&!publicAccounts)return;
    const email=validEmail(),password=$('password').value;
    if(!email||!password||(signup&&!validNewPassword(password)))return notice('ایمیل معتبر و رمز مناسب وارد کنید؛ رمز جدید ۱۲ تا ۱۲۸ کاراکتر است.');
    beginTemporaryMemberAuth();
    try{
      if(signup){
        $('recoveryForm').hidden=true;$('recoveryCode').value='';
        const r=result(await db.auth.signUp({email,password,options:captchaOptions()}));
        if(r.session){await db.auth.signOut({scope:'local'});notice('ثبت‌نام فعلاً قابل تکمیل نیست؛ تنظیمات تأیید ایمیل باید بررسی شود.');return;}
        $('confirmEmailForm').hidden=false;$('resendEmailBtn').hidden=false;
        notice('اگر ثبت‌نام پذیرفته شده باشد، کد تأیید ایمیل ارسال می‌شود.');
      }else{
        result(await db.auth.signInWithPassword({email,password,options:captchaOptions()}));
        try{user=await checkedUser();await refreshSecurity();if(!mustVerify)await loadProfile();rememberVerifiedMember();if(adminMode){notice(staffAccess()?'ورود مدیریت انجام شد.':mustVerify?'رمز دومرحله‌ای را وارد کنید.':'ابتدا رمزساز را راه‌اندازی و تأیید کنید.');if(staffAccess())await navigateAdmin(requestedAdminPage(),{historyMode:'replace'});}else{await refresh();notice(mustVerify?'برای ادامه رمز دومرحله‌ای را وارد کنید.':'ورود انجام شد.');}}
        catch(e){await db.auth.signOut({scope:'local'});user=null;profile=null;clearSecurity();accountView();throw e;}
      }
    }finally{$('password').value='';maskPasswords();}
  }
  $('loginForm').addEventListener('submit',e=>{e.preventDefault();authOperation(()=>loginOrSignup(false));});
  $('signupBtn').addEventListener('click',()=>authOperation(()=>loginOrSignup(true)));
  $('confirmEmailForm').addEventListener('submit',e=>{e.preventDefault();authOperation(async()=>{
    if(!publicAccounts)return;const email=validEmail(),token=$('confirmEmailCode').value.trim();if(!email||!validOtp(token))return notice('ایمیل و کد شش‌رقمی وارد کنید.');
    try{result(await db.auth.verifyOtp({email,token,type:'email'}));await checkedUser();result(await db.auth.signOut({scope:'local'}));$('confirmEmailForm').hidden=true;$('resendEmailBtn').hidden=true;notice('ایمیل تأیید شد. با رمز عبور وارد شوید.');}finally{$('confirmEmailCode').value='';}
  });});
  $('resendEmailBtn').addEventListener('click',()=>authOperation(async()=>{if(!publicAccounts)return;const email=validEmail();if(!email)return notice('ایمیل معتبر وارد کنید.');result(await db.auth.resend({type:'signup',email,options:captchaOptions()}));notice('در صورت امکان، کد جدید ارسال شد.');}));
  $('signOut').addEventListener('click',()=>run(async()=>{
    if(!db)return;await revokeLocalPush();result(await db.auth.signOut({scope:'local'}));user=null;profile=null;clearSecurity();accountView();if(!adminMode)await refresh();notice('خارج شدید.');
  },$('signOut')));
  $('profileForm').addEventListener('submit',e=>{e.preventDefault();run(async()=>{
    if(!publicAccounts||!db||!user||mustVerify||recoveryPending)return;
    const values={display_name:$('displayName').value.trim(),bio:$('bio').value.trim()};
    if(values.display_name.length<2)return notice('نام نمایشی باید حداقل دو حرف باشد.');
    result(await (profile?db.from('profiles').update(values).eq('id',user.id):db.from('profiles').insert(values)));
    await loadProfile();await refresh();notice('پروفایل ذخیره شد.');
  },$('saveProfile'));});
  $('postForm').addEventListener('submit',e=>{e.preventDefault();run(async()=>{
    if(!requireMember())return;
    const body=$('postBody').value.trim();if(!body)return;
    const files=Array.from($('mediaFiles').files||[]);if(files.length&&(!config.enableMedia||files.length>4||files.some(f=>f.size<1||f.size>20*1024*1024||!mediaTypes.has(f.type))))return notice('تعداد، نوع یا حجم فایل‌ها مجاز نیست.');if(files.length&&!confirm('پیوست‌ها پس از اسکن به صورت عمومی منتشر شوند؟'))return;
    let postId=null;
    const kind=$('postKind').value,category=$('postCategory').value,tags=[...new Set($('postTags').value.split(/[,،]/).map(t=>t.trim().replace(/^#/,'').slice(0,30)).filter(Boolean))].slice(0,5);
    if(kind==='poll'){
      const options=$('pollOptions').value.split('\n').map(o=>o.trim()).filter(Boolean);
      if(options.length<2||options.length>4||options.some(o=>o.length>100)||new Set(options.map(o=>o.toLowerCase())).size!==options.length)return notice('۲ تا ۴ گزینه متفاوت، هرکدام حداکثر ۱۰۰ نویسه وارد کنید.');
      postId=result(await db.rpc('create_idea_poll',{p_body:body,p_category:category,p_tags:tags,p_options:options}));
    }else postId=result(await db.from('posts').insert({body,kind,category,tags}).select('id').single()).id;
    let failed=0;for(const file of files){try{await uploadMedia(postId,file);}catch{failed++;}}$('mediaFiles').value='';
    $('postBody').value='';$('postTags').value='';$('pollOptions').value='';savedOnly=false;sharedPost=null;await refresh();notice(failed?'متن منتشر شد؛ '+failed+' پیوست بارگذاری نشد.':'مطلب عمومی منتشر شد.');
  },$('publishBtn'));});
  $('searchForm').addEventListener('submit',e=>{e.preventDefault();run(async()=>{sharedPost=null;savedOnly=false;await refresh();},$('searchBtn'));});
  $('moreBtn').addEventListener('click',()=>run(loadFeed,$('moreBtn')));
  async function loadFeed(){
    if(!db)return;
    const g=++generation, start=offset, search=$('search').value.trim();
    const feed=$('feed');feed.setAttribute('aria-busy','true');
    try{
    let q=db.from('posts').select('id,body,created_at,author_id,kind,category,tags,profiles!posts_author_id_fkey(display_name,avatar_media_id),likes!likes_post_id_fkey(count),comments!comments_post_id_fkey(count),polls!polls_post_id_fkey(options,counts,closes_at),post_media!post_media_post_id_fkey(object_path,mime_type,bytes,scan_status)').order('created_at',{ascending:false}).order('id',{ascending:false}).range(start,start+pageSize-1);
    if(search)q=q.ilike('body','%'+search.replace(/[%_]/g,'')+'%');
    const category=$('feedCategory').value,kind=$('feedKind').value,tag=$('feedTag').value.trim().replace(/^#/,'');
    if(category)q=q.eq('category',category);if(kind)q=q.eq('kind',kind);if(tag)q=q.contains('tags',[tag]);if(sharedPost)q=q.eq('id',sharedPost);
    if(savedOnly&&profile){const saved=result(await db.from('bookmarks').select('post_id').order('created_at',{ascending:false}).limit(1000))||[];
      if(g!==generation)return;if(!saved.length){$('emptyFeed').hidden=false;$('moreBtn').hidden=true;return;}q=q.in('id',saved.map(x=>x.post_id));}
    const posts=result(await q)||[];
    const ids=posts.map(p=>p.id);
    let liked=new Set(),followed=new Set(),bookmarked=new Set(),voted=new Map();
    if(user&&ids.length){
      const own=result(await db.from('likes').select('post_id').eq('user_id',user.id).in('post_id',ids))||[];
      liked=new Set(own.map(p=>p.post_id));
      const follows=result(await db.from('follows').select('followed_id').eq('follower_id',user.id).in('followed_id',[...new Set(posts.map(p=>p.author_id))]))||[];
      followed=new Set(follows.map(p=>p.followed_id));
      const bookmarks=result(await db.from('bookmarks').select('post_id').in('post_id',ids))||[];bookmarked=new Set(bookmarks.map(x=>x.post_id));
      const votes=result(await db.from('poll_votes').select('post_id,choice').in('post_id',ids))||[];voted=new Map(votes.map(x=>[x.post_id,x.choice]));
    }
    if(g!==generation)return;
    posts.forEach(p=>$('feed').append(postCard(p,liked.has(p.id),followed.has(p.author_id),bookmarked.has(p.id),voted.get(p.id))));
    offset=start+posts.length;$('moreBtn').hidden=posts.length<pageSize;
    $('emptyFeed').textContent='هنوز مطلبی برای نمایش وجود ندارد.';$('emptyFeed').hidden=offset!==0;
    }finally{if(g===generation)feed.setAttribute('aria-busy','false');}
  }
  function postCard(p,liked,following,bookmarked,voted){
    const card=el('article',undefined,'post');
    const head=el('header',undefined,'post-head');
    const who=el('div',undefined,'who');
    const avatar=el('span',(p.profiles?.display_name||'کاربر').trim().slice(0,1)||'آ','avatar');avatar.setAttribute('aria-hidden','true');head.append(avatar);if(p.profiles?.avatar_media_id)attachAvatar(avatar,p.profiles.avatar_media_id,false);
    who.append(el('b',p.profiles?.display_name||'کاربر'),el('small',dateFormat.format(new Date(p.created_at))));
    head.append(who);card.append(head,el('p',(kindNames[p.kind]||'مطلب')+' • '+(catNames[p.category]||'عمومی'),'tagline'),el('div',p.body,'post-text'));
    if(p.tags?.length)card.append(el('p',p.tags.map(t=>'#'+t).join(' '),'tagline'));
    const poll=Array.isArray(p.polls)?p.polls[0]:p.polls;if(poll){const area=el('section');const closed=Date.parse(poll.closes_at)<=Date.now();area.append(el('p',closed?'رأی‌گیری پایان یافته':'پایان رأی‌گیری: '+dateFormat.format(new Date(poll.closes_at))));poll.options.forEach((option,i)=>{const label=option+' — '+(poll.counts?.[i]||0)+' رأی'+(voted===i+1?' ✓':'');if(!publicAccounts||!profile||mustVerify||recoveryPending||closed||voted){area.append(el('p',label,'muted'));return;}const b=button(label,async()=>{if(!requireMember()||voted||closed)return;result(await db.from('poll_votes').insert({post_id:p.id,choice:i+1}));await refresh();});b.disabled=!!voted||closed||!profile||mustVerify;area.append(b);});card.append(area);}
    const cleanMedia=(p.post_media||[]).filter(m=>m.scan_status==='clean');if(cleanMedia.length){const area=el('div');for(const m of cleanMedia)area.append(button('نمایش پیوست '+mediaLabel(m.mime_type),async()=>{const r=result(await db.storage.from('azad-media').createSignedUrl(m.object_path,120));const url=new URL(r.signedUrl,config.url);if(url.origin!==config.url)throw Error('invalid media origin');const target=el('div',undefined,'comment');if(m.mime_type.startsWith('image/')){const im=el('img');im.src=url.href;im.alt='پیوست عمومی';im.loading='lazy';im.style.maxWidth='100%';target.append(im);}else if(m.mime_type.startsWith('audio/')||m.mime_type.startsWith('video/')){const player=el(m.mime_type.startsWith('audio/')?'audio':'video');player.src=url.href;player.controls=true;player.preload='metadata';player.style.maxWidth='100%';target.append(player);}else{const a=el('a','باز کردن PDF');a.href=url.href;a.target='_blank';a.rel='noopener noreferrer';target.append(a);}area.append(target);}));card.append(area);}
    const controls=el('div',undefined,'row-btns');
    controls.append(button('اشتراک‌گذاری',async()=>{const link=new URL(location.origin+location.pathname);link.searchParams.set('post',p.id);try{await navigator.clipboard.writeText(link.href);notice('پیوند مطلب کپی شد.');}catch{prompt('پیوند مطلب',link.href);}}));
    if(profile&&!mustVerify)controls.append(button(bookmarked?'حذف از ذخیره‌ها':'ذخیره مطلب',async()=>{result(await(bookmarked?db.from('bookmarks').delete().eq('user_id',user.id).eq('post_id',p.id):db.from('bookmarks').insert({post_id:p.id})));await refresh();}));
    if(!publicAccounts||!profile||mustVerify||recoveryPending)controls.append(el('span','♡ '+(p.likes?.[0]?.count??0),'muted'));
    else controls.append(button((liked?'♥':'♡')+' '+(p.likes?.[0]?.count??0),async()=>{
      if(!requireMember())return;
      result(await (liked?db.from('likes').delete().eq('post_id',p.id).eq('user_id',user.id):db.from('likes').insert({post_id:p.id})));await refresh();
    }));
    const comments=el('section');comments.hidden=true;
    controls.append(button('نظرها '+(p.comments?.[0]?.count??0),async()=>{if(!comments.hidden){comments.hidden=true;return;}await loadComments(p.id,comments);comments.hidden=false;}));
    if(profile&&!mustVerify&&user.id!==p.author_id){
      controls.append(button(following?'لغو دنبال‌کردن':'دنبال‌کردن',async()=>{
        result(await (following?db.from('follows').delete().eq('follower_id',user.id).eq('followed_id',p.author_id):db.from('follows').insert({followed_id:p.author_id})));await refresh();
      }));
      controls.append(button('گزارش',async()=>{const reason=prompt('دلیل گزارش تخلف (۵ تا ۱۰۰۰ نویسه)');if(!reason||reason.trim().length<5||reason.length>1000)return;result(await db.from('reports').insert({post_id:p.id,reason:reason.trim()}));notice('گزارش خصوصی ثبت شد.');}));
    }
    if(profile&&!mustVerify&&user.id===p.author_id){
      controls.append(button('ویرایش',async()=>{const body=prompt('ویرایش متن',p.body);if(body===null||!body.trim()||body.length>10000)return;result(await db.from('posts').update({body:body.trim()}).eq('id',p.id).eq('author_id',user.id));await refresh();}));
      controls.append(button('حذف',async()=>{if(!confirm('مطلب و نظرهای آن حذف شوند؟'))return;result(await db.from('posts').delete().eq('id',p.id).eq('author_id',user.id));if(config.enableMedia){try{await mediaCall(p.id,null,'cleanup');}catch{notice('مطلب حذف شد؛ پاک‌سازی فایل نیازمند بررسی است.');}}await refresh();}));
    }
    card.append(controls,comments);return card;
  }
  async function loadComments(postId,root){
    const rows=result(await db.from('comments').select('id,body,author_id,created_at,profiles(display_name)').eq('post_id',postId).order('created_at',{ascending:false}).limit(50))||[];
    root.replaceChildren(el('p','حداکثر ۵۰ نظر آخر'));
    for(const c of rows){
      const line=el('div',undefined,'comment');line.append(el('b',c.profiles?.display_name||'کاربر'),el('p',c.body));
      if(profile&&!mustVerify&&c.author_id===user.id)line.append(button('حذف نظر',async()=>{if(!confirm('نظر حذف شود؟'))return;result(await db.from('comments').delete().eq('id',c.id).eq('author_id',user.id));await loadComments(postId,root);}));
      root.append(line);
    }
    if(profile&&!mustVerify){
      const input=el('textarea');input.maxLength=2000;input.placeholder='نظر عمومی شما';input.setAttribute('aria-label','نظر عمومی شما');
      root.append(input,button('ارسال نظر',async()=>{if(!requireMember()||!input.value.trim())return;result(await db.from('comments').insert({post_id:postId,body:input.value.trim()}));await loadComments(postId,root);}));
    }
  }

  function clearSecurity(){
    if(!jalaliDialog.hidden)closeJalali();
    if($('storyViewer').open)$('storyViewer').close();$('storyList').replaceChildren();
    pauseMusic();musicReadRevision++;musicModerationRevision++;if($('musicPlaylistDialog').open)$('musicPlaylistDialog').close();if($('musicQueueDialog').open)$('musicQueueDialog').close();musicPending=[];musicQueueHistory=[];renderPersonalQueue();musicCoverRequests.clear();resetMusicEditor();$('musicAdminList').replaceChildren();$('musicCommentAdminList').replaceChildren();$('musicStatsPanel').replaceChildren();$('musicList').replaceChildren();
    maskPasswords();
    activeAdminPage='dashboard';adminRouteRevision++;if(adminMode)writeAdminRoute('dashboard',true);$('siteHealth').replaceChildren();$('siteActivity').replaceChildren();$('deletionQueue').replaceChildren();$('suspendForm').reset();
    resetNewsEditor();$('newsAdminList').replaceChildren();$('storyAdminList').replaceChildren();$('publicFilesList').replaceChildren();$('fileList').replaceChildren();$('memberCaseList').replaceChildren();$('memberCaseDetail').replaceChildren();$('memberCaseSearch').value='';$('clubHistory').replaceChildren();$('clubChart').replaceChildren();$('clubReferralCode').textContent='';$('clubReferralInput').value='';$('clubScore').textContent='امتیاز من';clubReadRevision++;$('clubLevel').textContent='سطح عضویت';$('clubLevelProgress').value=0;$('clubLevelHint').textContent='';$('clubRanks').replaceChildren();$('pointsForm').reset();memberSupportId=null;adminSupportId=null;for(const id of ['supportList','supportMessages','supportAdminList','supportAdminMessages','staffNotifyList','dashboardStats','dashboardTrend','dashboardInsights','staffInviteList','staffEmailList','staffRoleHistory','archiveList'])$(id).replaceChildren();$('siteSettingsForm').reset();$('staffAvatar').hidden=true;$('staffAvatar').removeAttribute('src');$('staffCase').textContent='';$('staffProfileForm').reset();$('staffInviteForm').reset();$('staffRoleForm').reset();$('supportDetail').hidden=true;$('supportAdminDetail').hidden=true;$('supportNewForm').reset();$('supportReplyBody').value='';$('supportAdminBody').value='';$('storyBody').value='';
    staffRole=null;staffPasswordOnly=false;staffIsOwner=false;assurance=null;pendingFactor=null;mustVerify=false;recoveryPending=false;
    clearMemberData();
    $('mfaSecret').textContent='';$('mfaSetup').hidden=true;$('mfaCode').value='';$('mfaFactor').replaceChildren();$('mfaForm').hidden=true;$('newPassword').value='';$('passwordNonce').value='';$('confirmEmailCode').value='';$('recoveryCode').value='';$('recoveryForm').hidden=true;
    $('reportList').replaceChildren();$('auditList').replaceChildren();
  }
  async function refreshSecurity(){
    if(!user)return;
    const assuranceInfo=result(await db.auth.mfa.getAuthenticatorAssuranceLevel());
    assurance=assuranceInfo.currentLevel;
    mustVerify=assuranceInfo.nextLevel==='aal2'&&assurance!=='aal2';
    if(mustVerify)profile=null;
    const roles=mustVerify||recoveryPending?null:result(await db.from('staff_roles').select('role,password_only,is_owner').eq('user_id',user.id).maybeSingle());
    staffRole=roles?.role||null;staffPasswordOnly=roles?.role==='admin'&&roles.password_only===true;staffIsOwner=roles?.role==='admin'&&roles.is_owner===true;
    if(publicAccounts&&!mustVerify&&!recoveryPending&&['admin','moderator'].includes(staffRole)){await db.auth.signOut({scope:'local'});user=null;profile=null;clearSecurity();accountView();throw Error('staff must use admin login');}
    if(adminMode&&!mustVerify&&!['admin','moderator'].includes(staffRole)){await db.auth.signOut({scope:'local'});user=null;profile=null;clearSecurity();accountView();throw Error('staff access required');}
    const factors=result(await db.auth.mfa.listFactors());
    $('mfaFactor').replaceChildren();
    for(const factor of factors.totp||[]){
      const option=el('option',factor.friendly_name||'رمزساز');option.value=factor.id;$('mfaFactor').append(option);
    }
    if(pendingFactor){const option=el('option','رمزساز جدید');option.value=pendingFactor;$('mfaFactor').append(option);$('mfaFactor').value=pendingFactor;}
    $('mfaForm').hidden=!$('mfaFactor').options.length;
    $('mfaEnroll').disabled=mustVerify||!!pendingFactor||recoveryPending;
    $('passwordChange').disabled=mustVerify;
    $('mfaStatus').textContent=assurance==='aal2'?'تأیید دومرحله‌ای این نشست فعال است.':mustVerify?'برای ادامه، رمزساز موجود را تأیید کنید.':adminMode?'برای دسترسی به پنل مدیریت، افزودن رمزساز و تأیید آن الزامی است.':'این نشست فقط با رمز عبور تأیید شده است.';
    $('staffStatus').textContent=staffRole==='admin'?'مدیر — دسترسی به سوابق مدیریتی':staffRole==='moderator'?'ناظر — سوابق اقدامات خود':'';
    if(!staffAccess()){$('reportList').replaceChildren();$('auditList').replaceChildren();}
    accountView();
  }
  $('mfaReload').addEventListener('click',()=>run(refreshSecurity,$('mfaReload')));
  $('mfaEnroll').addEventListener('click',()=>run(async()=>{
    if(!user||mustVerify||pendingFactor||recoveryPending)return;
    const f=result(await db.auth.mfa.enroll({factorType:'totp',friendlyName:'Azad Andishan'}));
    pendingFactor=f.id;$('mfaSecret').textContent=f.totp.secret;$('mfaSetup').hidden=false;
    await refreshSecurity();notice('کلید رمزساز را ذخیره و رمز شش‌رقمی آن را وارد کنید.');
  },$('mfaEnroll')));
  $('mfaForm').addEventListener('submit',e=>{e.preventDefault();run(async()=>{
    if(!user)return;
    const factorId=$('mfaFactor').value,code=$('mfaCode').value.trim();
    if(!factorId||!/^\d{6}$/.test(code))return;
    try{
      result(await db.auth.mfa.challengeAndVerify({factorId,code}));
      pendingFactor=null;$('mfaSecret').textContent='';$('mfaSetup').hidden=true;
      await refreshSecurity();if(!mustVerify&&!recoveryPending)await loadProfile();rememberVerifiedMember();if(!recoveryPending&&!adminMode)await refresh();if(adminMode&&staffAccess())await navigateAdmin(requestedAdminPage(),{historyMode:'replace'});notice(recoveryPending?'تأیید انجام شد؛ رمز جدید را تعیین کنید.':'تأیید دومرحله‌ای انجام شد.');
    }finally{$('mfaCode').value='';}
  },$('mfaVerify'));});
  $('passwordNonceRequest').addEventListener('click',()=>run(async()=>{if(!user||mustVerify)return;result(await db.auth.reauthenticate());notice('کد تأیید تغییر رمز را در ایمیل بررسی کنید.');},$('passwordNonceRequest')));
  $('passwordChangeForm').addEventListener('submit',e=>{e.preventDefault();run(async()=>{
    if(!user||mustVerify)return;const password=$('newPassword').value;
    if(!validNewPassword(password))return notice('رمز جدید باید ۱۲ تا ۱۲۸ کاراکتر باشد.');const nonce=$('passwordNonce').value.trim();if(nonce&&!validOtp(nonce))return notice('کد تأیید باید شش‌رقمی باشد.');
    try{result(await db.auth.updateUser(nonce?{password,nonce}:{password}));const signed=await db.auth.signOut({scope:'global'});if(signed.error){await db.auth.signOut({scope:'local'});notice('رمز تغییر کرد؛ خروج سایر نشست‌ها نیازمند بررسی است.');}else notice('رمز تغییر کرد. دوباره وارد شوید.');user=null;profile=null;clearSecurity();accountView();await refresh();}finally{$('newPassword').value='';$('passwordNonce').value='';maskPasswords();}
  },$('passwordChange'));});

  let editingNews=null;
  function resetNewsEditor(){editingNews=null;$('newsForm').reset();}
  function newsCard(n){const row=el('article',undefined,'post');row.append(el('h3',n.title),el('small',dateFormat.format(new Date(n.created_at))),el('p',n.body,'news-body'));return row;}
  async function loadNews(){if(!db)return;const rows=result(await db.from('site_news').select('id,title,body,created_at').eq('published',true).order('created_at',{ascending:false}).limit(50))||[];const root=$('newsList');root.replaceChildren();for(const n of rows)root.append(newsCard(n));if(!rows.length)root.append(el('p','هنوز خبری منتشر نشده است.','muted'));}
  async function loadAdminNews(){if(!staffAccess()||staffRole!=='admin')return;const uid=user.id;const rows=result(await db.from('site_news').select('id,title,body,published,created_at').order('created_at',{ascending:false}).limit(100))||[];if(user?.id!==uid||!staffAccess()||staffRole!=='admin')return;const root=$('newsAdminList');root.replaceChildren();for(const n of rows){const row=newsCard(n);row.append(el('p',n.published?'منتشرشده':'پیش‌نویس','tagline'),button('ویرایش',async()=>{if(!staffAccess()||staffRole!=='admin')return;editingNews=n.id;$('newsTitle').value=n.title;$('newsBody').value=n.body;$('newsPublished').checked=n.published;$('newsTitle').focus();}),button('حذف خبر',async()=>{if(!staffAccess()||staffRole!=='admin'||!confirm('خبر حذف شود؟'))return;result(await db.from('site_news').delete().eq('id',n.id).select('id').single());resetNewsEditor();await loadAdminNews();notice('خبر حذف شد.');}));root.append(row);}if(!rows.length)root.append(el('p','خبری ثبت نشده است.','muted'));}
  $('newsRefresh').addEventListener('click',()=>run(loadNews,$('newsRefresh')));
  $('newsAdminRefresh').addEventListener('click',()=>run(loadAdminNews,$('newsAdminRefresh')));
  $('newsCancel').addEventListener('click',resetNewsEditor);
  $('newsForm').addEventListener('submit',e=>{e.preventDefault();run(async()=>{if(!staffAccess()||staffRole!=='admin')return;const v={title:$('newsTitle').value.trim(),body:$('newsBody').value.trim(),published:$('newsPublished').checked};if(v.title.length<3||v.title.length>160||!v.body||v.body.length>20000)return notice('عنوان و متن خبر را بررسی کنید.');result(await(editingNews?db.from('site_news').update(v).eq('id',editingNews):db.from('site_news').insert(v)).select('id').single());resetNewsEditor();await loadAdminNews();notice('خبر ذخیره شد.');},$('newsSave'));});


  function storyCard(n){const row=el('article',undefined,'post');row.append(el('h3',n.profiles?.display_name||'عضو'),el('small',dateFormat.format(new Date(n.created_at))),el('p',n.body,'news-body'));return row;}
  // Public stories are grouped by author, never by private account data.
  let storyViewerItems=[],storyViewerIndex=0;
  const seenStoryIds=new Set();
  function storyName(n){return n.profiles?.display_name||'عضو';}
  function storyInitial(n){return Array.from(storyName(n).trim())[0]||'•';}
  function storyGroups(rows){const groups=new Map();for(const n of rows){if(Date.parse(n.expires_at)<=Date.now()||n.hidden_by_staff)continue;if(!groups.has(n.author_id))groups.set(n.author_id,[]);groups.get(n.author_id).push(n);}return [...groups.values()];}
  function storySeenState(){for(const b of $('storyList').querySelectorAll('[data-story-ids]'))b.dataset.seen=String(b.dataset.storyIds.split(',').every(id=>seenStoryIds.has(id)));}
  function renderStoryViewer(){
    const n=storyViewerItems[storyViewerIndex];if(!n||Date.parse(n.expires_at)<=Date.now()){$('storyViewer').close();return;}
    seenStoryIds.add(n.id);storySeenState();
    $('storyViewerName').textContent=storyName(n);$('storyViewerAvatar').textContent=storyInitial(n);$('storyViewerDate').textContent=dateFormat.format(new Date(n.created_at));$('storyViewerBody').textContent=n.body;
    $('storyProgress').replaceChildren();for(let i=0;i<storyViewerItems.length;i++)$('storyProgress').append(el('span',undefined,i<=storyViewerIndex?'active':''));
    $('storyPrev').disabled=storyViewerIndex===0;$('storyNext').textContent=storyViewerIndex===storyViewerItems.length-1?'پایان':'بعدی';
  }
  function openStoryViewer(rows,index=0){storyViewerItems=rows.filter(n=>!n.hidden_by_staff&&Date.parse(n.expires_at)>Date.now());storyViewerIndex=index;if(!storyViewerItems.length)return;if(!$('storyViewer').open)$('storyViewer').showModal();renderStoryViewer();}
  function advanceStory(){if(storyViewerIndex+1>=storyViewerItems.length)$('storyViewer').close();else{storyViewerIndex++;renderStoryViewer();}}
  $('storyViewerClose').addEventListener('click',()=>$('storyViewer').close());$('storyNext').addEventListener('click',advanceStory);$('storyPrev').addEventListener('click',()=>{if(storyViewerIndex>0){storyViewerIndex--;renderStoryViewer();}});
  $('storyViewer').addEventListener('keydown',e=>{if(e.key==='ArrowLeft'){e.preventDefault();advanceStory();}else if(e.key==='ArrowRight'&&storyViewerIndex>0){e.preventDefault();storyViewerIndex--;renderStoryViewer();}});
  $('storyViewer').addEventListener('close',()=>{storyViewerItems=[];$('storyViewerBody').textContent='';});
  function storyRing(group){const n=group[0],b=el('button',undefined,'story-person'),ring=el('span',undefined,'story-ring'),inside=el('span',storyInitial(n),'story-ring-inner');b.type='button';b.dataset.storyIds=group.map(x=>x.id).join(',');b.setAttribute('aria-label','مشاهده استوری '+storyName(n));ring.append(inside);b.append(ring,el('span',storyName(n),'story-name'));b.addEventListener('click',()=>openStoryViewer(group));return b;}

  async function loadStories(){
    if(!db||adminMode)return;
    const hash=location.hash,own=hash==='#myStories',uid=user?.id;
    const member=!!(publicAccounts&&uid&&profile&&!mustVerify&&!recoveryPending);
    if(own&&!member){$('storyList').replaceChildren();return;}
    let q=db.from('member_stories').select('id,author_id,body,created_at,expires_at,hidden_by_staff,profiles(display_name)').order('created_at',{ascending:false}).limit(100);
    q=own?q.eq('author_id',uid):q.eq('hidden_by_staff',false).gt('expires_at',new Date().toISOString());
    const rows=result(await q)||[];
    if(user?.id!==uid||location.hash!==hash||(own&&(!profile||mustVerify||recoveryPending)))return;
    const root=$('storyList');root.replaceChildren();
    if(!own){const groups=storyGroups(rows);const rings=el('div',undefined,'story-people');rings.style.flexWrap='wrap';for(const group of groups)rings.append(storyRing(group));if(groups.length){root.append(rings);storySeenState();}else root.append(el('p','استوری فعالی وجود ندارد.','muted'));return;}
    for(const n of rows){const row=storyCard(n);
      if(own)row.append(el('p',n.hidden_by_staff?'پنهان‌شده توسط مدیریت':Date.parse(n.expires_at)<=Date.now()?'منقضی‌شده':'فعال','tagline'));
      if(member&&n.author_id===uid)row.append(button('حذف استوری',async()=>{if(!requireMember()||user.id!==uid||!confirm('استوری حذف شود؟'))return;result(await db.from('member_stories').delete().eq('id',n.id).eq('author_id',uid).select('id').single());await loadStories();}));root.append(row);}
    if(!rows.length)root.append(el('p',own?'هنوز استوری ثبت نکرده‌اید.':'استوری فعالی وجود ندارد.','muted'));
  }

  // Owner-curated music is isolated from member attachment upload paths.
  const musicFields='id,title,artist,album,genre,credits,release_date,description,lyrics,audio_path,cover_path,published,created_at,download_enabled,audio_bytes,audio_original_name,audio_low_path,audio_medium_path,mood,featured,display_order,artist_bio,album_description,video_url,seo_title,seo_description,scheduled_at,announce_release,music_download_stats(download_count)';
  const musicOwner=()=>adminMode&&staffAccess()&&staffRole==='admin'&&staffIsOwner;
  const audioBucket='azad-music-audio',coverBucket='azad-music-cover';
  const musicTypes={mp3:'audio/mpeg',m4a:'audio/mp4',ogg:'audio/ogg',jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',webp:'image/webp'};
  const musicInputs={title:'musicTitle',artist:'musicArtist',album:'musicAlbum',genre:'musicGenre',credits:'musicCredits',release_date:'musicRelease',description:'musicDescription',lyrics:'musicLyrics',mood:'musicMood',artist_bio:'musicArtistBio',album_description:'musicAlbumDescription',video_url:'musicVideoUrl',seo_title:'musicSeoTitle',seo_description:'musicSeoDescription'};
  let editingMusic=null,musicBusy=false,musicReadRevision=0;
  const musicPlayer=$('musicAudioPlayer');
  let musicCatalog=[],musicQueue=[],musicCurrent=null,musicPlayRevision=0,musicLoading=false,musicSignedAt=0,musicListMode=false;
  let musicShuffle=false,musicShuffleIds=[],musicRepeat='off',musicQuality='original';
  try{const saved=localStorage.getItem('azad-music-quality');if(['original','medium','low'].includes(saved))musicQuality=saved;}catch{}
  // A session-local, user-ordered list of upcoming tracks; never stores signed URLs.
  let musicPending=[],musicQueueHistory=[];
  function renderPersonalQueue(){
    const root=$('musicQueueList');root.replaceChildren();
    $('musicQueueCount').textContent=String(musicPending.length.toLocaleString('fa-IR'));
    $('musicQueueClear').disabled=!musicPending.length;
    $('musicQueueStart').disabled=!musicPending.length||musicLoading;
    if(!musicPending.length)root.append(el('p','صف خالی است. با دکمه افزودن به صف، آهنگ انتخاب کنید.','muted'));
    musicPending.forEach((t,i)=>{
      const row=el('div',undefined,'music-queue-row'),label=el('div'),controls=el('div',undefined,'music-queue-controls');
      label.append(el('strong',t.title),el('small',t.artist));row.append(label,controls);
      for(const [name,icon,delta] of [['بالا','↑',-1],['پایین','↓',1],['حذف','×',0]]){
        const b=el('button',icon,'music-icon-btn');b.type='button';b.setAttribute('aria-label',name+' '+t.title);
        b.disabled=delta!==0&&(i+delta<0||i+delta>=musicPending.length);
        b.addEventListener('click',()=>{if(delta===0)musicPending.splice(i,1);else [musicPending[i],musicPending[i+delta]]=[musicPending[i+delta],musicPending[i]];renderPersonalQueue();syncMusicPlayer();});
        controls.append(b);
      }
      root.append(row);
    });
  }
  function queueMusic(t,next=false){
    if(!t||adminMode)return;
    if(t.id===musicCurrent?.id){notice('این آهنگ اکنون در پخش‌کننده است.');return;}
    const i=musicPending.findIndex(x=>x.id===t.id);
    if(i>=0){if(!next){notice('آهنگ از قبل در صف است.');return;}musicPending.splice(i,1);}
    if(musicPending.length>=100){notice('صف حداکثر ۱۰۰ آهنگ دارد.');return;}
    if(next)musicPending.unshift(t);else musicPending.push(t);
    renderPersonalQueue();syncMusicPlayer();notice('آهنگ به صف اضافه شد.');
  }
  function musicQueueButton(t,next=false){
    const b=el('button',next?'پخش بعدی':'+ صف','music-card-info');b.type='button';b.dataset.queueTrack=t.id;b.setAttribute('aria-label',(next?'پخش بعدی ':'افزودن به صف ')+t.title);b.addEventListener('click',()=>queueMusic(t,next));return b;
  }
  function playPending(){
    if(musicLoading||!musicPending.length)return false;
    const t=musicPending.shift();
    if(musicCurrent&&musicCurrent.id!==t.id){musicQueueHistory.push(musicCurrent);if(musicQueueHistory.length>100)musicQueueHistory.shift();}
    if(!musicQueue.some(x=>x.id===t.id))musicQueue=[t,...musicQueue];
    renderPersonalQueue();void selectMusic(t,t.id===musicCurrent?.id,true);return true;
  }
  const guestLikes=new Map(),guestLikeBusy=new Set(),guestLikeVersions=new Map();
  let guestLikeToken=null;
  function musicVisitorToken(){
    if(guestLikeToken)return guestLikeToken;
    try{const saved=localStorage.getItem('azad-music-visitor-v1');if(saved&&/^[0-9a-f]{64}$/.test(saved))return guestLikeToken=saved;}catch{}
    guestLikeToken=Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('');
    try{localStorage.setItem('azad-music-visitor-v1',guestLikeToken);}catch{}
    return guestLikeToken;
  }
  function updateMusicLikeButton(b){
    const id=b.dataset.likeTrack,state=guestLikes.get(id),liked=state?.liked===true;
    b.textContent=(liked?'♥':'♡')+' '+(state?Number(state.like_count).toLocaleString('fa-IR'):'…');
    b.setAttribute('aria-pressed',String(liked));b.setAttribute('aria-label',(liked?'برداشتن پسند ':'پسندیدن ')+b.dataset.likeTitle);
    b.disabled=guestLikeBusy.has(id);
  }
  function refreshMusicLikes(){for(const b of $('musicSection').querySelectorAll('[data-like-track]'))updateMusicLikeButton(b);}
  function acceptMusicLike(row){if(row&&uuidOk(row.track_id)&&typeof row.liked==='boolean'&&Number.isSafeInteger(Number(row.like_count))&&Number(row.like_count)>=0)guestLikes.set(row.track_id,row);}
  async function loadMusicLikes(tracks){
    if(!tracks.length||adminMode)return;
    const ids=[...new Set(tracks.map(t=>t.id))].slice(0,100),versions=new Map(ids.map(id=>[id,guestLikeVersions.get(id)||0]));
    try{
      const rows=result(await db.rpc('music_guest_like_state',{p_tracks:ids,p_token:musicVisitorToken()}));
      if(Array.isArray(rows))for(const row of rows)if(ids.includes(row.track_id)&&!guestLikeBusy.has(row.track_id)&&(guestLikeVersions.get(row.track_id)||0)===versions.get(row.track_id))acceptMusicLike(row);
      refreshMusicLikes();
    }catch{/* Music remains playable if likes are temporarily unavailable. */}
  }
  async function toggleMusicLike(t){
    if(adminMode||guestLikeBusy.has(t.id))return;
    guestLikeBusy.add(t.id);guestLikeVersions.set(t.id,(guestLikeVersions.get(t.id)||0)+1);refreshMusicLikes();
    try{
      const token=musicVisitorToken();
      if(!guestLikes.has(t.id)){
        const rows=result(await db.rpc('music_guest_like_state',{p_tracks:[t.id],p_token:token}));if(Array.isArray(rows))for(const row of rows)acceptMusicLike(row);
      }
      const liked=!(guestLikes.get(t.id)?.liked===true);
      const row=result(await db.rpc('music_set_guest_like',{p_track:t.id,p_token:token,p_liked:liked}));
      if(!row||row.track_id!==t.id)throw Error('track unavailable');
      acceptMusicLike(row);
    }catch{notice('ثبت پسند انجام نشد؛ کمی بعد دوباره تلاش کنید.');}
    finally{guestLikeBusy.delete(t.id);refreshMusicLikes();renderMusicDiscovery();}
  }
  function musicLikeButton(t){
    const b=el('button',undefined,'music-card-info music-like-button');b.type='button';b.dataset.likeTrack=t.id;b.dataset.likeTitle=t.title;updateMusicLikeButton(b);b.addEventListener('click',()=>void toggleMusicLike(t));return b;
  }
  const musicRatings=new Map(),musicRatingBusy=new Set(),musicRatingVersions=new Map();
  function acceptMusicRating(row){
    if(row&&uuidOk(row.track_id)&&Number.isSafeInteger(Number(row.vote_count))&&Number(row.vote_count)>=0&&(row.average===null||Number(row.average)>=1&&Number(row.average)<=5)&&(row.my_stars===null||Number.isInteger(row.my_stars)&&row.my_stars>=1&&row.my_stars<=5))musicRatings.set(row.track_id,row);
  }
  function updateMusicRating(root){
    const id=root.dataset.ratingTrack,state=musicRatings.get(id),mine=state?.my_stars||0,count=Number(state?.vote_count||0);
    root.querySelector('.music-rating-summary').textContent=!state?'امتیاز: …':count?'★ '+Number(state.average).toLocaleString('fa-IR',{maximumFractionDigits:2})+' از ۵ ('+count.toLocaleString('fa-IR')+' رأی)':'هنوز امتیازی ثبت نشده';
    for(const b of root.querySelectorAll('[data-stars]')){const n=Number(b.dataset.stars);b.textContent=n<=mine?'★':'☆';b.setAttribute('aria-pressed',String(n===mine));b.disabled=musicRatingBusy.has(id);}
  }
  function refreshMusicRatings(){for(const root of $('musicSection').querySelectorAll('[data-rating-track]'))updateMusicRating(root);}
  async function loadMusicRatings(tracks){
    if(!tracks.length||adminMode)return;
    const ids=[...new Set(tracks.map(t=>t.id))].slice(0,100),versions=new Map(ids.map(id=>[id,musicRatingVersions.get(id)||0]));
    try{const rows=result(await db.rpc('music_rating_state',{p_tracks:ids,p_token:musicVisitorToken()}));if(Array.isArray(rows))for(const row of rows)if(ids.includes(row.track_id)&&!musicRatingBusy.has(row.track_id)&&(musicRatingVersions.get(row.track_id)||0)===versions.get(row.track_id))acceptMusicRating(row);refreshMusicRatings();}catch{}
  }
  async function setMusicRating(t,n){
    if(adminMode||musicRatingBusy.has(t.id))return;
    musicRatingBusy.add(t.id);musicRatingVersions.set(t.id,(musicRatingVersions.get(t.id)||0)+1);refreshMusicRatings();
    try{const row=result(await db.rpc('music_set_rating',{p_track:t.id,p_token:musicVisitorToken(),p_stars:n}));if(!row||row.track_id!==t.id)throw Error('unavailable');acceptMusicRating(row);notice('امتیاز شما ثبت شد.');}catch{notice('ثبت امتیاز انجام نشد؛ دوباره تلاش کنید.');}finally{musicRatingBusy.delete(t.id);refreshMusicRatings();renderMusicDiscovery();}
  }
  function musicRatingPanel(t,interactive=false){
    const root=el('div',undefined,'music-rating');root.dataset.ratingTrack=t.id;
    const summary=el('p',undefined,'music-rating-summary');summary.setAttribute('aria-live','polite');root.append(summary);
    if(interactive){const stars=el('div',undefined,'music-rating-stars');stars.setAttribute('role','group');stars.setAttribute('aria-label','امتیاز شما از پنج ستاره');for(let n=1;n<=5;n++){const b=el('button','☆','music-icon-btn');b.type='button';b.dataset.stars=String(n);b.setAttribute('aria-label',n.toLocaleString('fa-IR')+' ستاره');b.addEventListener('click',()=>void setMusicRating(t,n));stars.append(b);}root.append(stars);}
    updateMusicRating(root);return root;
  }
  let musicFavorites=new Set(),musicFavoritesOnly=false;
  try{const saved=JSON.parse(localStorage.getItem('azad-music-favorites-v1')||'[]');if(Array.isArray(saved))musicFavorites=new Set(saved.filter(uuidOk).slice(0,500));}catch{}
  function updateFavoriteButton(b){const saved=musicFavorites.has(b.dataset.favoriteTrack);b.textContent=saved?'★ ذخیره‌شده':'☆ ذخیره';b.setAttribute('aria-pressed',String(saved));b.setAttribute('aria-label',(saved?'حذف از علاقه‌مندی‌ها ':'ذخیره در علاقه‌مندی‌ها ')+b.dataset.favoriteTitle);}
  function syncMusicFavorites(){
    $('musicFavoritesToggle').setAttribute('aria-pressed',String(musicFavoritesOnly));
    $('musicFavoritesToggle').textContent=musicFavoritesOnly?'همه آثار':'علاقه‌مندی‌ها ('+musicCatalog.filter(t=>musicFavorites.has(t.id)).length.toLocaleString('fa-IR')+')';
    $('musicLibraryTitle').textContent=musicFavoritesOnly?'آهنگ‌های موردعلاقه':'همه آثار';
    for(const b of $('musicSection').querySelectorAll('[data-favorite-track]'))updateFavoriteButton(b);
  }
  function toggleMusicFavorite(t){
    if(musicFavorites.has(t.id))musicFavorites.delete(t.id);
    else{if(musicFavorites.size>=500){notice('حداکثر ۵۰۰ آهنگ قابل ذخیره است.');return;}musicFavorites.add(t.id);}
    try{localStorage.setItem('azad-music-favorites-v1',JSON.stringify([...musicFavorites]));}catch{notice('ذخیره دائمی در مرورگر ممکن نشد.');}
    syncMusicFavorites();if(musicFavoritesOnly)renderMusicCatalog();
  }
  function musicFavoriteButton(t){const b=el('button',undefined,'music-card-info music-favorite-button');b.type='button';b.dataset.favoriteTrack=t.id;b.dataset.favoriteTitle=t.title;updateFavoriteButton(b);b.addEventListener('click',()=>toggleMusicFavorite(t));return b;}
  $('musicFavoritesToggle').addEventListener('click',()=>{musicFavoritesOnly=!musicFavoritesOnly;$('musicSearch').value='';$('musicAlbumFilter').value='';$('musicMoodFilter').value='';renderMusicCatalog();});
  // Music 11–20: device-local playlists and discovery, independent of account/auth.
  let personalLists=[];
  try{const x=JSON.parse(localStorage.getItem('azad-music-playlists-v1')||'[]');if(Array.isArray(x))personalLists=x.filter(p=>p&&uuidOk(p.id)&&typeof p.name==='string'&&Array.isArray(p.ids)).slice(0,30).map(p=>({id:p.id,name:p.name.slice(0,60),ids:[...new Set(p.ids.filter(uuidOk))].slice(0,100)}));}catch{}
  function savePersonalLists(){try{localStorage.setItem('azad-music-playlists-v1',JSON.stringify(personalLists));}catch{notice('ذخیره دائمی پلی‌لیست ممکن نشد.');}}
  function addToPersonalList(t){const root=$('musicPlaylistList');renderPersonalLists(t);if(!$('musicPlaylistDialog').open)$('musicPlaylistDialog').showModal();}
  function renderPersonalLists(track=null){
    const root=$('musicPlaylistList');root.replaceChildren();root.dataset.track=track?.id||'';
    const available=new Map(musicCatalog.map(t=>[t.id,t]));
    for(const p of personalLists){const item=el('section',undefined,'music-extra-panel'),tracks=p.ids.map(id=>available.get(id)).filter(Boolean);item.append(el('strong',p.name),el('p',tracks.length.toLocaleString('fa-IR')+' آهنگ','muted'));
      if(track){const add=el('button',p.ids.includes(track.id)?'افزوده شده':'افزودن آهنگ','music-action');add.type='button';add.disabled=p.ids.includes(track.id)||p.ids.length>=100;add.onclick=()=>{p.ids.push(track.id);savePersonalLists();renderPersonalLists(track);};item.append(add);}
      const play=el('button','پخش پلی‌لیست','music-action');play.type='button';play.disabled=!tracks.length;play.onclick=()=>{if(musicLoading)return;musicPending=tracks.slice(1);musicQueueHistory=[];musicQueue=tracks.slice();renderPersonalQueue();$('musicPlaylistDialog').close();void selectMusic(tracks[0],true,true);};item.append(play);
      const del=el('button','حذف پلی‌لیست','music-action');del.type='button';del.onclick=()=>{if(!confirm('پلی‌لیست حذف شود؟'))return;personalLists=personalLists.filter(x=>x.id!==p.id);savePersonalLists();renderPersonalLists(track);};item.append(del);
      for(const t of tracks){const row=el('div',undefined,'music-playlist-row');row.append(el('span',t.title));const controls=el('div',undefined,'music-queue-controls');for(const [label,step] of [['↑',-1],['↓',1],['×',0]]){const b=el('button',label,'music-icon-btn');b.type='button';const i=p.ids.indexOf(t.id);b.disabled=step!==0&&(i+step<0||i+step>=p.ids.length);b.setAttribute('aria-label',(step===0?'حذف ':step<0?'بالا ':'پایین ')+t.title);b.onclick=()=>{if(step===0)p.ids.splice(i,1);else [p.ids[i],p.ids[i+step]]=[p.ids[i+step],p.ids[i]];savePersonalLists();renderPersonalLists(track);};controls.append(b);}row.append(controls);item.append(row);}root.append(item);
    }
    if(!personalLists.length)root.append(el('p','هنوز پلی‌لیستی ندارید.','muted'));
  }
  $('musicPlaylistOpen').onclick=()=>addToPersonalList(null);
  $('musicPlaylistClose').onclick=()=>$('musicPlaylistDialog').close();
  $('musicPlaylistForm').addEventListener('submit',e=>{e.preventDefault();const name=$('musicPlaylistName').value.trim();if(!name||personalLists.length>=30)return notice('نام معتبر وارد کنید؛ حداکثر ۳۰ پلی‌لیست.');const id=$('musicPlaylistList').dataset.track;personalLists.push({id:crypto.randomUUID(),name,ids:id?[id]:[]});savePersonalLists();$('musicPlaylistName').value='';renderPersonalLists(musicCatalog.find(t=>t.id===id)||null);});
  function musicExtraButton(label,action){const b=el('button',label,'music-card-info');b.type='button';b.onclick=action;return b;}
  function shortMusicUrl(t){const hex=t.id.replace(/-/g,'');const token=btoa(String.fromCharCode(...hex.match(/../g).map(x=>parseInt(x,16)))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');return 'https://azadandishan.com/music/?t='+token;}
  async function shareMusic(t){const url=shortMusicUrl(t);try{if(navigator.share){await navigator.share({title:t.title,text:t.artist,url});return;}if(navigator.clipboard){await navigator.clipboard.writeText(url);notice('لینک آهنگ کپی شد.');return;}}catch(e){if(e.name==='AbortError')return;}window.prompt('لینک مستقیم آهنگ',url);}
  function safeMusicVideo(value){try{const u=new URL(value);return u.protocol==='https:'&&['https://azadandishan.com','https://ouqojodxcipwfmdywmsb.supabase.co'].includes(u.origin)&&!u.username&&!u.password&&/\.(mp4|webm|ogg)$/i.test(u.pathname)?u.href:null;}catch{return null;}}
  function relatedMusic(t){return musicCatalog.filter(x=>x.id!==t.id).map(x=>({x,score:(x.artist===t.artist?2:0)+(t.album&&x.album===t.album?4:0)+(t.genre&&x.genre===t.genre?3:0)+(t.mood&&x.mood===t.mood?3:0)})).filter(x=>x.score).sort((a,b)=>b.score-a.score).slice(0,6).map(x=>x.x);}
  function musicMoreDetails(t){
    const block=el('section',undefined,'music-extra-panel');block.append(el('h4','بیشتر درباره اثر'));
    const artist=el('a','بیوگرافی '+t.artist,'btn btn-ghost');artist.href='./music/?artist='+encodeURIComponent(t.artist);block.append(artist);
    if(t.album){const album=el('a','آلبوم '+t.album,'btn btn-ghost');album.href='./music/?album='+encodeURIComponent(t.album);block.append(album);}
    const video=safeMusicVideo(t.video_url);if(video){const v=el('video');v.src=video;v.controls=true;v.preload='none';v.playsInline=true;v.addEventListener('play',()=>musicPlayer.pause());block.append(el('h4','موزیک‌ویدیو'),v);}
    const similar=relatedMusic(t);if(similar.length){block.append(el('h4','آهنگ‌های مشابه'));for(const x of similar)block.append(musicExtraButton(x.title,()=>openMusicDetails(x)));}
    block.append(musicExtraButton('اشتراک‌گذاری',()=>void shareMusic(t)),musicExtraButton('افزودن به پلی‌لیست',()=>{$('musicDetailDialog').close();addToPersonalList(t);}),musicExtraButton('ساخت پوستر',()=>void createMusicPoster(t)),musicExtraButton('QR Code',()=>showMusicQr(block,t)));
    return block;
  }
  let musicQrLoading=null;
  function loadMusicQr(){
    if(typeof window.QRCode==='function')return Promise.resolve();
    if(!musicQrLoading)musicQrLoading=new Promise((resolve,reject)=>{
      const script=el('script');script.src='./vendor/qrcode.min.js';script.async=true;
      const timer=setTimeout(()=>{script.remove();reject(Error('QR load timeout'));},8000);
      script.onload=()=>{clearTimeout(timer);typeof window.QRCode==='function'?resolve():reject(Error('QR library unavailable'));};
      script.onerror=()=>{clearTimeout(timer);script.remove();reject(Error('QR load failed'));};
      document.head.append(script);
    }).catch(err=>{musicQrLoading=null;throw err;});
    return musicQrLoading;
  }
  async function showMusicQr(block,t){
    let target=block.querySelector('.music-qr');if(!target){target=el('div',undefined,'music-qr');block.append(target);}
    target.replaceChildren();
    target.textContent='در حال ساخت…';
    try{await loadMusicQr();if(!target.isConnected)return;target.replaceChildren();new window.QRCode(target,{text:shortMusicUrl(t),width:180,height:180,colorDark:'#000000',colorLight:'#ffffff',correctLevel:window.QRCode.CorrectLevel.M});target.setAttribute('role','img');target.setAttribute('aria-label','QR لینک آهنگ '+t.title);}catch{target.textContent='ساخت QR انجام نشد.';}
  }
  async function createMusicPoster(t){
    const canvas=el('canvas');canvas.width=1080;canvas.height=1080;const ctx=canvas.getContext('2d');if(!ctx)return;
    const g=ctx.createLinearGradient(0,0,1080,1080);g.addColorStop(0,'#14152c');g.addColorStop(1,'#514296');ctx.fillStyle=g;ctx.fillRect(0,0,1080,1080);
    if(t.cover_path){try{const blob=result(await db.storage.from(coverBucket).download(t.cover_path));const bmp=await createImageBitmap(blob);const d=Math.min(bmp.width,bmp.height);ctx.drawImage(bmp,(bmp.width-d)/2,(bmp.height-d)/2,d,d,240,100,600,600);bmp.close();}catch{}}
    ctx.direction='rtl';ctx.textAlign='center';ctx.fillStyle='#fff';ctx.font='bold 64px sans-serif';ctx.fillText(t.title,540,805,970);ctx.font='42px sans-serif';ctx.fillText(t.artist,540,875,970);ctx.font='30px sans-serif';ctx.fillText('آزاد اندیشان',540,950,970);ctx.direction='ltr';ctx.font='22px sans-serif';ctx.fillText(shortMusicUrl(t),540,1005,980);
    canvas.toBlob(blob=>{if(!blob)return;const u=URL.createObjectURL(blob),a=el('a');a.href=u;a.download='music-'+t.id+'.png';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);},'image/png');
  }
  let announcedMusic=[],musicCountdownTimer=null,musicCountdownRefreshUntil=0,musicCountdownLastRefresh=0,musicAnnouncementRevision=0;
  function refreshMusicCountdown(){
    const root=$('musicCountdown');root.replaceChildren();
    const next=announcedMusic.filter(t=>Date.parse(t.scheduled_at)>Date.now()).sort((a,b)=>Date.parse(a.scheduled_at)-Date.parse(b.scheduled_at))[0];
    if(!next){root.hidden=true;return;}root.hidden=false;
    const seconds=Math.max(0,Math.floor((Date.parse(next.scheduled_at)-Date.now())/1000)),d=Math.floor(seconds/86400),h=Math.floor(seconds/3600)%24,m=Math.floor(seconds/60)%60,ss=seconds%60;
    root.append(el('strong','به‌زودی: '+next.title),el('p',next.artist),el('p',[d,h,m,ss].map(n=>n.toLocaleString('fa-IR',{minimumIntegerDigits:2})).join(' : ')+' (روز، ساعت، دقیقه، ثانیه)'));
  }
  function tickMusicCountdown(){
    if(location.hash!=='#musicSection'||adminMode)return;
    const now=Date.now();
    if(announcedMusic.some(t=>Date.parse(t.scheduled_at)<=now))musicCountdownRefreshUntil=Math.max(musicCountdownRefreshUntil,...announcedMusic.filter(t=>Date.parse(t.scheduled_at)<=now).map(t=>Date.parse(t.scheduled_at)+150000));
    refreshMusicCountdown();
    if(now<musicCountdownRefreshUntil&&now-musicCountdownLastRefresh>=30000){
      musicCountdownLastRefresh=now;void loadMusic({quiet:true});
    }
  }
  async function loadMusicAnnouncement(){
    const rev=++musicAnnouncementRevision;
    try{const rows=result(await db.rpc('music_upcoming_releases'));if(rev!==musicAnnouncementRevision)return;announcedMusic=Array.isArray(rows)?rows:[];refreshMusicCountdown();if(!musicCountdownTimer)musicCountdownTimer=setInterval(tickMusicCountdown,1000);}catch{}
  }
  const musicPlayCounts=new Map();let musicPlaySeconds=0,musicPlayLastTime=null,musicPlayRecorded=false,musicVisitRecorded=false,musicPlayTrackingRevision=0,musicPlayRetryAt=0;
  async function refreshMusicPlayCounts(){
    const ids=musicCatalog.map(t=>t.id).slice(0,100);if(!ids.length)return;
    try{const rows=result(await db.rpc('music_play_counts',{p_tracks:ids}));if(Array.isArray(rows))for(const r of rows)musicPlayCounts.set(r.track_id,Number(r.play_count)||0);for(const n of $('musicSection').querySelectorAll('[data-play-count]'))n.textContent=(musicPlayCounts.get(n.dataset.playCount)||0).toLocaleString('fa-IR')+' پخش ثبت‌شده';}catch{}
  }
  function musicPlayCountLabel(t){const p=el('p',(musicPlayCounts.get(t.id)||0).toLocaleString('fa-IR')+' پخش ثبت‌شده','music-play-count');p.dataset.playCount=t.id;return p;}
  function resetMusicPlayTracking(){musicPlayTrackingRevision++;musicPlaySeconds=0;musicPlayLastTime=null;musicPlayRecorded=false;musicPlayRetryAt=0;}
  for(const event of ['seeking','seeked','pause','loadstart'])musicPlayer.addEventListener(event,()=>{musicPlayLastTime=null;});
  musicPlayer.addEventListener('timeupdate',()=>{
    if(!musicCurrent||musicLoading||musicPlayer.paused||musicPlayer.seeking||musicPlayRecorded){musicPlayLastTime=null;return;}
    const now=musicPlayer.currentTime;
    if(musicPlayLastTime!==null){const delta=now-musicPlayLastTime;if(delta>0&&delta<=3)musicPlaySeconds+=delta;}musicPlayLastTime=now;
    if(musicPlaySeconds>=10&&Date.now()>=musicPlayRetryAt){musicPlayRecorded=true;const id=musicCurrent.id,rev=musicPlayTrackingRevision;void (async()=>{try{const n=result(await db.rpc('music_record_play',{p_track:id,p_token:musicVisitorToken()}));if(n!==null){musicPlayCounts.set(id,Math.max(musicPlayCounts.get(id)||0,Number(n)||0));for(const p of $('musicSection').querySelectorAll('[data-play-count]'))if(p.dataset.playCount===id)p.textContent=musicPlayCounts.get(id).toLocaleString('fa-IR')+' پخش ثبت‌شده';}}catch{if(rev===musicPlayTrackingRevision&&musicCurrent?.id===id){musicPlayRecorded=false;musicPlayRetryAt=Date.now()+15000;}}})();}
  });
  async function recordMusicVisit(){if(musicVisitRecorded)return;musicVisitRecorded=true;try{const recorded=result(await db.rpc('music_record_visit',{p_token:musicVisitorToken()}));if(recorded!==true)musicVisitRecorded=false;}catch{musicVisitRecorded=false;}}
  async function loadMusicStats(){
    if(!musicOwner())return;const root=$('musicStatsPanel'),uid=user.id;root.textContent='در حال بارگذاری…';
    try{const x=result(await db.rpc('music_admin_stats'));if(!musicOwner()||user.id!==uid)return;root.replaceChildren();
      if(!x||!Array.isArray(x.daily))throw Error('stats unavailable');
      const chart=el('section',undefined,'music-stat-chart');chart.append(el('h4','۳۰ روز گذشته؛ پخش و دانلود'));
      const max=Math.max(1,...x.daily.flatMap(d=>[Number(d.plays)||0,Number(d.downloads)||0]));
      for(const d of x.daily){const row=el('div',undefined,'music-extra-panel');row.append(el('strong',d.day));for(const [label,n] of [['پخش',Number(d.plays)||0],['دانلود',Number(d.downloads)||0]]){const line=el('div',undefined,'music-stat-row'),bar=el('div',undefined,'music-stat-bar');line.append(el('span',label+' '+n.toLocaleString('fa-IR')),bar);bar.style.width=(100*n/max)+'%';row.append(line);}chart.append(row);}
      if(!x.daily.length)chart.append(el('p','هنوز آمار جدیدی ثبت نشده است.','muted'));
      root.append(chart,el('h4','بازدید تقریبی بر اساس کشور'));for(const c of x.countries||[]){const names=new Intl.DisplayNames(['fa'],{type:'region'});let country='نامشخص';if(c.country!=='XX'){try{country=names.of(c.country)||c.country;}catch{country=c.country;}}root.append(el('p',country+' — '+Number(c.visits).toLocaleString('fa-IR')+' بازدید'));}
      root.append(el('p','کشور از سرآیند شبکه در صورت دسترس بودن ثبت می‌شود؛ کشور نامشخص جداگانه شمرده می‌شود. آمار پخش بر اساس حداقل ۱۰ ثانیه پخش و دانلود بر اساس درخواست ثبت‌شده است.','muted'));
      const ratings=el('section');ratings.append(el('h4','مدیریت امتیازها'));for(const row of x.ratings||[]){const item=el('div',undefined,'music-extra-panel');item.append(el('strong',row.title),el('p',Number(row.vote_count).toLocaleString('fa-IR')+' رأی — '+(row.average??'—')));const reset=el('button','بازنشانی امتیازهای این آهنگ','btn btn-ghost');reset.type='button';reset.onclick=async()=>{if(!musicOwner()||!confirm('تمام امتیازهای این آهنگ حذف شود؟'))return;reset.disabled=true;try{result(await db.rpc('music_admin_reset_ratings',{p_track:row.track_id}));await loadMusicStats();}catch{notice('بازنشانی انجام نشد.');reset.disabled=false;}};item.append(reset);ratings.append(item);}root.append(ratings);
    }catch{if(musicOwner()&&user.id===uid)root.textContent='آمار در دسترس نیست.';}
  }
  $('musicStatsRefresh').addEventListener('click',()=>void loadMusicStats());
  function renderMusicDiscovery(){
    const root=$('musicDiscovery');root.replaceChildren();
    const tracks=musicCatalog.filter(t=>t.featured===true).sort((a,b)=>(Number(a.display_order)||0)-(Number(b.display_order)||0));if(tracks.length){const box=el('section',undefined,'music-extra-panel');box.append(el('h4','آثار ویژه'));for(const t of tracks.slice(0,8))box.append(musicExtraButton(t.title,()=>openMusicDetails(t)));root.append(box);}
    const ranks=musicCatalog.filter(t=>Number(guestLikes.get(t.id)?.like_count||0)>0||Number(musicRatings.get(t.id)?.vote_count||0)>0).sort((a,b)=>Number(guestLikes.get(b.id)?.like_count||0)-Number(guestLikes.get(a.id)?.like_count||0)||Number(musicRatings.get(b.id)?.average||0)-Number(musicRatings.get(a.id)?.average||0)).slice(0,5);
    if(ranks.some(t=>Number(guestLikes.get(t.id)?.like_count||0)>0||Number(musicRatings.get(t.id)?.vote_count||0)>0)){const box=el('section',undefined,'music-extra-panel');box.append(el('h4','محبوب‌ترین آثار (لایک و امتیاز)'));ranks.forEach((t,i)=>box.append(musicExtraButton((i+1).toLocaleString('fa-IR')+'. '+t.title,()=>openMusicDetails(t))));root.append(box);}
  }
  function musicQualityPath(t){return (musicQuality==='low'?t.audio_low_path:musicQuality==='medium'?t.audio_medium_path:null)||t.audio_path;}
  function syncMusicQuality(){
    const select=$('musicQuality');
    for(const o of select.options)o.disabled=o.value!=='original'&&!!musicCurrent&&!(o.value==='low'?musicCurrent.audio_low_path:musicCurrent.audio_medium_path);
    select.value=musicCurrent&&musicQualityPath(musicCurrent)===musicCurrent.audio_path?'original':musicQuality;
    select.disabled=musicLoading||!musicCurrent;
  }
  function musicNavigationQueue(){
    const queue=musicRepeat==='album'&&musicCurrent?(musicCurrent.album?[musicCurrent,...musicCatalog.filter(t=>t.album===musicCurrent.album&&t.id!==musicCurrent.id)].sort((a,b)=>musicCatalog.findIndex(t=>t.id===a.id)-musicCatalog.findIndex(t=>t.id===b.id)):[musicCurrent]):musicQueue;
    if(!musicShuffle)return queue;
    const tracks=new Map(queue.map(t=>[t.id,t]));
    musicShuffleIds=musicShuffleIds.filter(id=>tracks.has(id));
    const known=new Set(musicShuffleIds),rest=[...tracks.keys()].filter(id=>!known.has(id));
    for(let i=rest.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[rest[i],rest[j]]=[rest[j],rest[i]];}
    musicShuffleIds.push(...rest);
    return musicShuffleIds.map(id=>tracks.get(id));
  }
  function toggleMusicShuffle(){
    musicShuffle=!musicShuffle;
    musicShuffleIds=musicShuffle&&musicCurrent&&musicQueue.some(t=>t.id===musicCurrent.id)?[musicCurrent.id]:[];
    syncMusicPlayer();
  }
  function musicTime(n){if(!Number.isFinite(n)||n<0)return '0:00';return Math.floor(n/60)+':'+String(Math.floor(n%60)).padStart(2,'0');}
  // Media Session is optional: unsupported actions must not break ordinary playback.
  const musicSession='mediaSession' in navigator?navigator.mediaSession:null;
  function setMusicSessionTrack(t){
    if(!musicSession)return;
    try{musicSession.metadata=t&&typeof MediaMetadata==='function'?new MediaMetadata({title:t.title,artist:t.artist||'',album:t.album||'',artwork:[{src:new URL('./icon.svg',location.href).href,type:'image/svg+xml',sizes:'any'}]}):null;}catch{}
    if(!t){try{musicSession.setPositionState();}catch{}}
  }
  function syncMusicSession(){
    if(!musicSession)return;
    try{musicSession.playbackState=!musicCurrent||musicPlayer.ended?'none':musicPlayer.paused?'paused':'playing';}catch{}
    const d=musicPlayer.duration,p=musicPlayer.currentTime;
    try{if(musicCurrent&&Number.isFinite(d)&&d>0&&Number.isFinite(p)&&musicPlayer.playbackRate>0)musicSession.setPositionState({duration:d,position:Math.max(0,Math.min(p,d)),playbackRate:musicPlayer.playbackRate});else musicSession.setPositionState();}catch{}
  }
  function musicSessionSeek(position){
    const d=musicPlayer.duration;
    if(musicCurrent&&Number.isFinite(d)&&d>0&&Number.isFinite(position))musicPlayer.currentTime=Math.max(0,Math.min(position,d));
  }
  function syncMusicPlayer(){
    syncMusicSession();syncTimedLyrics();syncMusicQuality();
    const playing=!!musicCurrent&&!musicPlayer.paused&&!musicPlayer.ended;
    $('musicHeroPlay').textContent=playing&&musicCurrent?.id===musicCatalog[0]?.id?'Ⅱ توقف موقت':'▶ شروع شنیدن';$('musicToggle').textContent=playing?'Ⅱ':'▶';$('musicToggle').setAttribute('aria-label',playing?'توقف موقت':'پخش');
    const d=musicPlayer.duration,valid=Number.isFinite(d)&&d>0;
    $('musicSeek').disabled=!valid||musicLoading;$('musicSeek').value=valid?String(Math.round(musicPlayer.currentTime/d*1000)):'0';
    $('musicElapsed').textContent=musicTime(musicPlayer.currentTime);$('musicDuration').textContent=musicTime(d);
    const order=musicNavigationQueue(),i=order.findIndex(t=>t.id===musicCurrent?.id);
    $('musicShuffle').setAttribute('aria-pressed',String(musicShuffle));
    $('musicShuffle').title=musicShuffle?'پخش تصادفی روشن':'پخش تصادفی خاموش';
    const albumWrap=musicRepeat==='album'&&order.length>1;
    const repeatLabel={off:'تکرار خاموش',one:'تکرار یک آهنگ',album:'تکرار کل آلبوم'}[musicRepeat];
    $('musicRepeat').dataset.mode=musicRepeat;$('musicRepeat').setAttribute('aria-label',repeatLabel);$('musicRepeat').setAttribute('aria-pressed',String(musicRepeat!=='off'));$('musicRepeat').title=repeatLabel;$('musicRepeatMode').textContent=musicRepeat==='one'?'۱':musicRepeat==='album'?'∞':'';
    $('musicPrev').disabled=musicLoading||(!musicQueueHistory.length&&(i<0||(!albumWrap&&i<=0)));$('musicNext').disabled=musicLoading||(!musicPending.length&&(i<0||(!albumWrap&&i>=order.length-1)));
    $('musicQueueStart').disabled=musicLoading||!musicPending.length;
    for(const b of $('musicSection').querySelectorAll('[data-play-track]')){const active=b.dataset.playTrack===musicCurrent?.id&&playing;b.textContent=b.dataset.featured==='true'?(active?'Ⅱ توقف موقت':'▶ پخش آهنگ'):(active?'Ⅱ':'▶');b.setAttribute('aria-label',(active?'توقف موقت ':'پخش ')+(b.dataset.trackTitle||'آهنگ'));}
    for(const c of $('musicList').querySelectorAll('[data-track-id]'))c.dataset.playing=String(playing&&c.dataset.trackId===musicCurrent?.id);
  }
  function pauseMusic(){if($('musicDetailDialog').open&&location.hash!=='#musicSection')$('musicDetailDialog').close();musicPlayRevision++;musicLoading=false;musicQueueHistory=[];musicPlayer.pause();musicPlayer.removeAttribute('src');musicPlayer.load();musicCurrent=null;musicSignedAt=0;setMusicSessionTrack(null);$('musicPlayer').hidden=true;$('musicPlaybackStatus').textContent='';document.body.classList.remove('music-player-active');$('musicToggle').disabled=false;syncMusicPlayer();}
  async function musicUrl(bucket,path,seconds=1800){const data=result(await db.storage.from(bucket).createSignedUrl(path,seconds));const u=new URL(data.signedUrl,config.url);if(u.origin!==config.url||!u.pathname.startsWith('/storage/v1/object/sign/'+bucket+'/'))throw Error('invalid music URL');return u.href;}
  // Reuse a signed cover URL briefly in memory, not localStorage or the offline cache.
  const musicCoverRequests=new Map();
  function musicCoverUrl(path){const old=musicCoverRequests.get(path);if(old&&old.until>Date.now())return old.promise;
    if(musicCoverRequests.size>=200)musicCoverRequests.delete(musicCoverRequests.keys().next().value);
    const entry={until:Date.now()+120000,promise:null};entry.promise=musicUrl(coverBucket,path,300).catch(err=>{if(musicCoverRequests.get(path)===entry)musicCoverRequests.delete(path);throw err;});musicCoverRequests.set(path,entry);return entry.promise;}
  async function showMusicCover(box,t){box.dataset.coverTrack=t.id;if(!t.cover_path)return;try{const url=await musicCoverUrl(t.cover_path);if(!box.isConnected||box.dataset.coverTrack!==t.id)return;const img=el('img');img.alt='کاور '+t.title;img.loading='lazy';img.src=url;box.replaceChildren(img);img.addEventListener('error',()=>{if(box.dataset.coverTrack===t.id)box.replaceChildren(el('span','♫'));},{once:true});}catch{}}

  async function selectMusic(t,force=false,restart=false,autoplay=true){
    if(adminMode||!t)return;
    if(!force&&musicCurrent?.id===t.id&&!musicLoading&&musicPlayer.src&&Date.now()-musicSignedAt<25*60000){
      if(!musicPlayer.paused){musicPlayer.pause();return;}try{await musicPlayer.play();$('musicPlaybackStatus').textContent='';}catch{$('musicPlaybackStatus').textContent='پخش شروع نشد؛ دوباره دکمه پخش را بزنید.';}return;
    }
    const rev=++musicPlayRevision,position=!restart&&musicCurrent?.id===t.id?musicPlayer.currentTime:0;if(restart||musicCurrent?.id!==t.id)resetMusicPlayTracking();
    musicPlayer.pause();musicPlayer.removeAttribute('src');musicPlayer.load();musicCurrent=t;musicLoading=true;if(musicShuffle&&!musicShuffleIds.length)musicShuffleIds=[t.id];setMusicSessionTrack(t);
    $('musicPlayer').hidden=false;document.body.classList.add('music-player-active');
    $('musicNowTitle').textContent=t.title;$('musicNowArtist').textContent=t.artist;
    const cover=el('span','♫');$('musicNowCover').replaceChildren(cover);void showMusicCover($('musicNowCover'),t);
    $('musicPlaybackStatus').textContent='در حال آماده‌سازی پخش…';$('musicToggle').disabled=true;syncMusicPlayer();
    try{
      const url=await musicUrl(audioBucket,musicQualityPath(t));
      if(rev!==musicPlayRevision||adminMode)return;
      musicPlayer.src=url;musicSignedAt=Date.now();
      if(position>0)musicPlayer.addEventListener('loadedmetadata',()=>{if(rev===musicPlayRevision&&Number.isFinite(musicPlayer.duration))musicPlayer.currentTime=Math.min(position,musicPlayer.duration);},{once:true});
      if(autoplay)await musicPlayer.play();if(rev===musicPlayRevision)$('musicPlaybackStatus').textContent='';
    }catch{if(rev===musicPlayRevision)$('musicPlaybackStatus').textContent='پخش شروع نشد. برای تلاش دوباره، دکمه پخش را بزنید.';}
    finally{if(rev===musicPlayRevision){musicLoading=false;$('musicToggle').disabled=false;syncMusicPlayer();}}
  }
  function musicStep(delta,automatic=false){
    if(musicLoading||!musicCurrent)return;
    if(automatic&&musicRepeat==='one'){void selectMusic(musicCurrent,true,true);return;}
    if(delta>0&&playPending())return;
    if(delta<0&&musicQueueHistory.length){const prior=musicQueueHistory.pop();if(!musicPending.some(t=>t.id===musicCurrent.id))musicPending.unshift(musicCurrent);renderPersonalQueue();void selectMusic(prior,prior.id===musicCurrent.id,true);return;}
    const order=musicNavigationQueue(),i=order.findIndex(t=>t.id===musicCurrent.id);
    if(i<0||!order.length)return;
    let next=order[i+delta];
    if(!next&&musicRepeat==='album')next=order[(i+delta+order.length)%order.length];
    if(next&&(next.id!==musicCurrent.id||automatic))void selectMusic(next,next.id===musicCurrent.id,automatic&&next.id===musicCurrent.id);
  }
  $('musicRepeat').addEventListener('click',()=>{musicRepeat={off:'one',one:'album',album:'off'}[musicRepeat];syncMusicPlayer();});
  $('musicShuffle').addEventListener('click',toggleMusicShuffle);
  function openPersonalQueue(){renderPersonalQueue();const dialog=$('musicQueueDialog');if(!dialog.open)dialog.showModal();}
  $('musicQueueOpen').addEventListener('click',openPersonalQueue);$('musicQueueLibrary').addEventListener('click',openPersonalQueue);
  $('musicQueueClose').addEventListener('click',()=>$('musicQueueDialog').close());
  $('musicQueueStart').addEventListener('click',()=>{if(playPending())$('musicQueueDialog').close();});
  $('musicQueueClear').addEventListener('click',()=>{musicPending=[];musicQueueHistory=[];renderPersonalQueue();syncMusicPlayer();});
  $('musicQuality').addEventListener('change',()=>{
    if(!musicCurrent||musicLoading)return;
    const before=musicQualityPath(musicCurrent),paused=musicPlayer.paused;
    musicQuality=$('musicQuality').value;
    try{localStorage.setItem('azad-music-quality',musicQuality);}catch{}
    if(before!==musicQualityPath(musicCurrent))void selectMusic(musicCurrent,true,false,!paused);else syncMusicQuality();
  });
  if(musicSession&&!adminMode){
    const handlers={
      play:()=>{if(musicCurrent&&!musicLoading&&(musicPlayer.paused||musicPlayer.ended))void selectMusic(musicCurrent);},
      pause:()=>{if(musicCurrent){if(musicLoading){musicPlayRevision++;musicLoading=false;$('musicToggle').disabled=false;$('musicPlaybackStatus').textContent='';}musicPlayer.pause();syncMusicPlayer();}},
      stop:()=>{if(musicCurrent)pauseMusic();},
      previoustrack:()=>{if(musicCurrent&&!musicLoading)musicStep(-1);},
      nexttrack:()=>{if(musicCurrent&&!musicLoading)musicStep(1);},
      seekbackward:d=>musicSessionSeek(musicPlayer.currentTime-(d.seekOffset??10)),
      seekforward:d=>musicSessionSeek(musicPlayer.currentTime+(d.seekOffset??10)),
      seekto:d=>musicSessionSeek(d.seekTime)
    };
    for(const [action,handler] of Object.entries(handlers)){try{musicSession.setActionHandler(action,handler);}catch{}}
  }
  $('musicToggle').addEventListener('click',()=>{if(musicCurrent&&!musicLoading)void selectMusic(musicCurrent);});
  $('musicPrev').addEventListener('click',()=>musicStep(-1));$('musicNext').addEventListener('click',()=>musicStep(1));$('musicPlayerClose').addEventListener('click',pauseMusic);
  $('musicSeek').addEventListener('input',()=>{if(Number.isFinite(musicPlayer.duration)&&musicPlayer.duration>0)musicPlayer.currentTime=Number($('musicSeek').value)/1000*musicPlayer.duration;});
  for(const event of ['timeupdate','durationchange','play','pause','loadedmetadata','ended','ratechange','seeked'])musicPlayer.addEventListener(event,syncMusicPlayer);
  musicPlayer.addEventListener('ended',()=>musicStep(1,true));
  musicPlayer.addEventListener('error',()=>{if(musicCurrent&&musicPlayer.src){musicSignedAt=0;$('musicPlaybackStatus').textContent='خطا در پخش؛ دوباره تلاش کنید.';syncMusicPlayer();}});
  function playSelectedMusic(t){
    if(t.id!==musicCurrent?.id){musicQueueHistory=[];musicPending=musicPending.filter(x=>x.id!==t.id);renderPersonalQueue();}
    if(!musicQueue.some(x=>x.id===t.id))musicQueue=[t,...musicQueue];
    void selectMusic(t);
  }
  function musicPlayButton(t,featured=false){const b=el('button',featured?'▶ پخش آهنگ':'▶',featured?'btn btn-primary':'music-play-button');b.type='button';b.dataset.playTrack=t.id;b.dataset.trackTitle=t.title;b.dataset.featured=String(featured);b.setAttribute('aria-label','پخش '+t.title);b.addEventListener('click',()=>{playSelectedMusic(t);});return b;}
  function browseMusic(){const target=$('musicLibraryHead');target.scrollIntoView({block:'start',behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});}
  $('musicBrowse').addEventListener('click',browseMusic);
  $('musicHeroPlay').addEventListener('click',()=>{const t=musicCatalog[0];if(t){playSelectedMusic(t);}});
  function musicFileFormat(t){return String(t.audio_path||'').split('.').pop().toUpperCase();}
  function musicDownloadCount(t){const stats=Array.isArray(t.music_download_stats)?t.music_download_stats[0]:t.music_download_stats;return Math.max(0,Number(stats?.download_count)||0);}
  function musicDownloadMeta(t){const parts=[musicFileFormat(t)];if(Number(t.audio_bytes)>0)parts.push((Number(t.audio_bytes)/1000000).toLocaleString('fa-IR',{maximumFractionDigits:2})+' مگابایت');parts.push(musicDownloadCount(t).toLocaleString('fa-IR')+' درخواست دانلود');const p=el('p',parts.join(' · '),'music-download-meta');p.dataset.downloadMeta=t.id;return p;}
  function validMusicOriginalName(name,ext){return typeof name==='string'&&name.length>0&&Array.from(name).length<=255&&!/[\\/\x00-\x1f\x7f]/.test(name)&&name.lastIndexOf('.')>0&&name.split('.').pop().toLowerCase()===ext.toLowerCase();}
  function musicDownloadName(t){const extension=musicFileFormat(t).toLowerCase();if(validMusicOriginalName(t.audio_original_name,extension))return t.audio_original_name;const clean=String(t.artist+' - '+t.title).replace(/[\\/<>:"|?*\x00-\x1f]/g,' ').replace(/\s+/g,' ').trim().slice(0,150);return (clean||'music')+'.'+extension;}
  const musicDownloadsInFlight=new Set();
  function refreshMusicDownloadCount(t,count){for(const item of [t,...musicCatalog,musicCurrent].filter(x=>x?.id===t.id))item.music_download_stats={download_count:count};for(const p of $('musicSection').querySelectorAll('[data-download-meta]'))if(p.dataset.downloadMeta===t.id)p.textContent=musicDownloadMeta(t).textContent;}
  function musicDownloadButton(t){
    if(t.download_enabled!==true||!t.published)return null;
    const b=el('button','↓ دانلود','music-download-btn');b.type='button';b.dataset.downloadTrack=t.id;b.setAttribute('aria-label','دانلود '+t.title);
    b.addEventListener('click',async()=>{
      if(adminMode||location.hash!=='#musicSection'||musicDownloadsInFlight.has(t.id))return;
      musicDownloadsInFlight.add(t.id);b.disabled=true;b.textContent='آماده‌سازی…';
      try{
        const fresh=result(await db.from('music_tracks').select('id,title,artist,audio_path,published,download_enabled,audio_original_name').eq('id',t.id).eq('published',true).maybeSingle());
        if(!fresh?.published||!fresh.download_enabled||fresh.audio_path!==t.audio_path)throw Error('download unavailable');
        const name=musicDownloadName(fresh);
        // A same-origin blob URL lets mobile browsers honor the original filename.
        // Cross-origin download attributes can be ignored in favor of a random object key.
        b.textContent='در حال دریافت…';
        const blob=result(await db.storage.from(audioBucket).download(fresh.audio_path));
        if(!(blob instanceof Blob)||!blob.size||blob.size>musicAudioLimit)throw Error('invalid audio response');
        const count=result(await db.rpc('record_music_download',{p_track:t.id}));
        if(count===null||!Number.isFinite(Number(count)))throw Error('download unavailable');
        if(location.hash!=='#musicSection')return;
        refreshMusicDownloadCount(t,Number(count));
        const objectUrl=URL.createObjectURL(blob);
        const link=el('a');link.href=objectUrl;link.download=name;link.rel='noopener noreferrer';document.body.append(link);
        try{link.click();}finally{link.remove();setTimeout(()=>URL.revokeObjectURL(objectUrl),60000);}
        notice('درخواست دانلود ارسال شد.');
      }catch{notice('دانلود در دسترس نیست یا اتصال برقرار نشد. دوباره تلاش کنید.');}
      finally{musicDownloadsInFlight.delete(t.id);b.disabled=false;b.textContent='↓ دانلود';}
    });return b;
  }
  function musicDownloadRow(t){const row=el('div',undefined,'music-download-row'),btn=musicDownloadButton(t);if(btn)row.append(btn);row.append(musicDownloadMeta(t));return row;}
  let musicLyricsTrack=null,musicLyricsRows=[],musicLyricsActive=-1;
  function syncTimedLyrics(){
    let next=-1;
    if(musicCurrent?.id===musicLyricsTrack&&!musicLoading&&musicPlayer.src){
      const time=musicPlayer.currentTime;
      for(let i=0;i<musicLyricsRows.length&&musicLyricsRows[i].time<=time;i++)next=i;
    }
    if(next===musicLyricsActive)return;
    if(musicLyricsActive>=0)musicLyricsRows[musicLyricsActive]?.node.removeAttribute('aria-current');
    musicLyricsActive=next;
    if(next>=0){
      const row=musicLyricsRows[next].node;row.setAttribute('aria-current','true');
      const panel=row.parentElement;
      if(panel?.clientHeight&&$('musicDetailDialog').open)panel.scrollTop+=row.getBoundingClientRect().top-panel.getBoundingClientRect().top-panel.clientHeight/2+row.clientHeight/2;
    }
  }
  function renderTimedLyrics(block,t){
    const parsed=parseTimedLyrics(t.lyrics);
    musicLyricsTrack=t.id;musicLyricsRows=[];musicLyricsActive=-1;
    if(!parsed.timed.length){block.append(el('p',parsed.plain,'music-lyrics'));return;}
    const panel=el('div',undefined,'music-synced-lyrics');panel.setAttribute('aria-label','متن هماهنگ ترانه');
    const hint=el('p','برای هماهنگی متن، آهنگ را پخش کنید. لمس هر مصرع هنگام پخش، زمان پخش را تغییر می‌دهد.','muted');block.append(hint,panel);
    for(const entry of parsed.timed){
      const row=el('button',entry.text||'♪','music-lyric-line');row.type='button';row.dataset.lyricTime=String(entry.time);
      row.addEventListener('click',()=>{if(musicCurrent?.id===t.id&&!musicLoading)musicSessionSeek(entry.time);});
      panel.append(row);musicLyricsRows.push({...entry,node:row});
    }
    if(parsed.plain.trim()) {const full=el('details');full.append(el('summary','متن کامل ترانه'),el('p',parsed.plain,'music-lyrics'));block.append(full);}
    syncTimedLyrics();
  }
  function musicCommentsPanel(t){
    const block=el('section',undefined,'music-comments'),list=el('div'),form=el('form'),status=el('p',undefined,'muted');
    list.setAttribute('aria-live','polite');status.setAttribute('role','status');
    const name=el('input'),body=el('textarea'),nameLabel=el('label','نام نمایشی'),bodyLabel=el('label','نظر شما'),send=el('button','ارسال نظر','btn btn-primary');
    name.type='text';name.maxLength=60;name.required=true;name.autocomplete='nickname';nameLabel.append(name);
    body.maxLength=1000;body.required=true;body.rows=3;bodyLabel.append(body);send.type='submit';
    form.append(nameLabel,bodyLabel,el('p','نظر پس از تأیید مدیر منتشر می‌شود. اطلاعات خصوصی خود را وارد نکنید.','muted'),send,status);
    block.append(el('h4','نظرات شنوندگان'),list,form);
    list.textContent='در حال بارگذاری نظرات…';
    void (async()=>{try{
      const rows=result(await db.from('music_comments').select('id,display_name,body,created_at').eq('track_id',t.id).eq('status','approved').order('created_at',{ascending:false}).limit(50))||[];
      list.replaceChildren();if(!rows.length)list.append(el('p','هنوز نظری منتشر نشده است.','muted'));
      for(const row of rows){const item=el('article',undefined,'music-comment-item');item.append(el('strong',row.display_name),el('p',row.body));list.append(item);}
    }catch{list.textContent='بارگذاری نظرات ممکن نشد.';}})();
    form.addEventListener('submit',async e=>{e.preventDefault();if(send.disabled)return;
      const n=name.value.trim(),v=body.value.trim();if(!n||!v)return;
      send.disabled=true;status.textContent='در حال ثبت…';
      try{const id=result(await db.rpc('submit_music_comment',{p_track:t.id,p_name:n,p_body:v}));if(!id)throw Error('unavailable');body.value='';status.textContent='نظر شما ثبت شد و در انتظار تأیید مدیر است.';}
      catch{status.textContent='ثبت نظر انجام نشد. کمی بعد دوباره تلاش کنید.';}
      finally{send.disabled=false;}
    });
    return block;
  }
  let musicModerationRevision=0;
  async function loadMusicCommentModeration(){
    if(!musicOwner())return;const uid=user.id,root=$('musicCommentAdminList'),filter=$('musicCommentStatusFilter').value,rev=++musicModerationRevision;root.textContent='در حال بارگذاری…';
    try{const rows=result(await db.from('music_comments').select('id,track_id,display_name,body,status,created_at,music_tracks(title)').eq('status',filter).order('created_at',{ascending:true}).limit(100))||[];
      if(!musicOwner()||user.id!==uid||rev!==musicModerationRevision)return;root.replaceChildren();
      if(!rows.length)root.append(el('p','نظری در این وضعیت وجود ندارد.','muted'));
      for(const c of rows){const item=el('article',undefined,'comment');item.append(el('strong',c.music_tracks?.title||'آهنگ'),el('p',c.display_name),el('p',c.body));
        for(const [label,next] of [['تأیید و انتشار','approved'],['رد نظر','rejected'],['بازگشت به انتظار','pending']].filter(x=>x[1]!==c.status)){const b=el('button',label,'btn btn-ghost');b.type='button';b.addEventListener('click',async()=>{if(!musicOwner()||b.disabled)return;for(const btn of item.querySelectorAll('button'))btn.disabled=true;
          try{const changed=result(await db.from('music_comments').update({status:next}).eq('id',c.id).eq('status',c.status).select('id').single());if(!changed?.id)throw Error('not updated');await loadMusicCommentModeration();notice('وضعیت نظر تغییر کرد.');}
          catch{notice('تغییر وضعیت انجام نشد.');for(const btn of item.querySelectorAll('button'))btn.disabled=false;}
        });item.append(b);}root.append(item);}
    }catch{if(musicOwner()&&user.id===uid&&rev===musicModerationRevision)root.textContent='بارگذاری نظرات انجام نشد.';}
  }
  $('musicCommentAdminRefresh').addEventListener('click',()=>void loadMusicCommentModeration());$('musicCommentStatusFilter').addEventListener('change',()=>void loadMusicCommentModeration());
  function openMusicDetails(t){
    if(!t||location.hash!=='#musicSection')return;
    const dialog=$('musicDetailDialog'),cover=$('musicDetailCover'),text=$('musicDetailText');
    cover.replaceChildren(el('span','♫'));void showMusicCover(cover,t);
    $('musicDetailTitle').textContent=t.title;$('musicDetailArtist').textContent=[t.artist,t.album,t.genre].filter(Boolean).join(' · ');
    const lyricsLink=el('a','صفحه مستقل ترانه','btn btn-ghost');lyricsLink.href='./music/?track='+encodeURIComponent(t.id);$('musicDetailAction').replaceChildren(musicPlayButton(t,true),musicDownloadRow(t),lyricsLink,musicLikeButton(t),musicFavoriteButton(t),musicQueueButton(t),musicQueueButton(t,true));text.replaceChildren();musicLyricsTrack=null;musicLyricsRows=[];musicLyricsActive=-1;
    for(const [label,value] of [['متن ترانه',t.lyrics],['درباره آهنگ',t.description],['عوامل اثر',t.credits],['تاریخ انتشار',t.release_date&&jalaliDateOnly.format(new Date(t.release_date+'T00:00:00Z'))]])if(value){const block=el('section');block.append(el('h4',label));if(label==='متن ترانه')renderTimedLyrics(block,t);else block.append(el('p',value));text.append(block);}
    if(!text.children.length)text.append(el('p','توضیحات تکمیلی این آهنگ هنوز ثبت نشده است.','muted'));
    text.append(musicRatingPanel(t,true),musicMoreDetails(t),musicCommentsPanel(t));if(!musicRatings.has(t.id))void loadMusicRatings([t]);if(!dialog.open)dialog.showModal();syncMusicPlayer();
  }
  $('musicDetailClose').addEventListener('click',()=>$('musicDetailDialog').close());
  $('musicPlayerExpand').addEventListener('click',()=>{if(!musicCurrent)return;if(location.hash==='#musicSection')openMusicDetails(musicCurrent);else{window.addEventListener('hashchange',()=>openMusicDetails(musicCurrent),{once:true});location.hash='musicSection';}});
  $('musicDetailDialog').addEventListener('close',()=>{$('musicDetailAction').replaceChildren();$('musicDetailCover').dataset.coverTrack='';$('musicDetailCover').replaceChildren();$('musicDetailText').replaceChildren();musicLyricsTrack=null;musicLyricsRows=[];musicLyricsActive=-1;});
  function renderMusicAlbums(){
    const groups=new Map();for(const t of musicCatalog){if(!t.album)continue;if(!groups.has(t.album))groups.set(t.album,[]);groups.get(t.album).push(t);}
    const rail=$('musicAlbumRail');rail.replaceChildren();$('musicAlbums').hidden=!groups.size;
    for(const [album,tracks] of groups){const b=el('button',undefined,'music-album-chip'),cover=el('div','♫','music-cover'),info=el('div');b.type='button';b.dataset.album=album;b.setAttribute('aria-pressed',String($('musicAlbumFilter').value===album));info.append(el('strong',album),el('small',tracks.length.toLocaleString('fa-IR')+' آهنگ'));b.append(cover,info);rail.append(b);void showMusicCover(cover,tracks[0]);b.addEventListener('click',()=>{$('musicAlbumFilter').value=$('musicAlbumFilter').value===album?'':album;renderMusicCatalog();browseMusic();});}
  }
  function musicCard(t){const card=el('article',undefined,'music-card'),cover=el('div','♫','music-cover'),art=el('div',undefined,'music-artwork');card.dataset.trackId=t.id;art.style.position='relative';art.append(cover,musicPlayButton(t));const info=el('div'),heading=el('h3');heading.append(publicLyricsLink(t));info.append(heading,el('p',t.artist,'music-artist'));const meta=[t.album,t.genre].filter(Boolean).join(' · ');if(meta)info.append(el('p',meta,'music-meta'));card.append(art,info);void showMusicCover(cover,t);
    const actions=el('div',undefined,'music-card-actions'),detail=el('button','ترانه و جزئیات','music-card-info');detail.type='button';detail.setAttribute('aria-label','ترانه و جزئیات '+t.title);detail.addEventListener('click',()=>openMusicDetails(t));actions.append(detail,musicLikeButton(t),musicFavoriteButton(t),musicQueueButton(t),musicExtraButton('اشتراک',()=>void shareMusic(t)),el('span',t.album?'آلبوم':'تک‌آهنگ','music-card-type'));card.append(actions,musicRatingPanel(t),musicPlayCountLabel(t),musicDownloadRow(t));return card;
  }
  function renderMusicFeatured(){const root=$('musicFeatured'),t=musicCatalog[0],hero=$('musicHeroCover');root.replaceChildren();root.hidden=!t;$('musicHeroPlay').hidden=!t;hero.replaceChildren();hero.dataset.coverTrack='';hero.hidden=!t?.cover_path;if(t?.cover_path)void showMusicCover(hero,t);if(!t)return;const cover=el('div','♫','music-cover'),info=el('div');info.append(el('span','تازه‌ترین انتشار','music-eyebrow'),el('h3',t.title),el('p',[t.artist,t.album].filter(Boolean).join(' · ')),musicPlayButton(t,true),musicLikeButton(t),musicFavoriteButton(t),musicRatingPanel(t),musicDownloadRow(t));root.append(cover,info);void showMusicCover(cover,t);}
  // BEGIN LYRICS SEARCH CORE
function parseTimedLyrics(value){
 const plain=[],timed=[];
 for(const raw of String(value||'').split(/\r?\n/)){
  const line=raw.replace(/[۰-۹]/g,c=>String(c.charCodeAt(0)-1776)).replace(/[٠-٩]/g,c=>String(c.charCodeAt(0)-1632));
  const tags=line.match(/^(?:\[\d{1,3}:[0-5]\d(?:[.:]\d{1,3})?\])+/)?.[0];
  if(!tags){plain.push(raw);continue;}
  const text=raw.slice(tags.length).trim();plain.push(text);
  for(const match of tags.matchAll(/\[(\d{1,3}):([0-5]\d)(?:[.:](\d{1,3}))?\]/g)){
   timed.push({time:Number(match[1])*60+Number(match[2])+Number('0.'+(match[3]||'0')),text});
  }
 }
 timed.sort((a,b)=>a.time-b.time);
 return {plain:plain.join('\n'),timed};
}
function normalizeLyrics(value){
 return String(value||'').normalize('NFKC').toLowerCase().replace(/[يى]/g,'ی').replace(/ك/g,'ک').replace(/[أإٱ]/g,'ا').replace(/[ًٌٍَُِّْـٰ]/g,'').replace(/[\u200c\u200d]/g,' ').replace(/[^\p{L}\p{N}]+/gu,' ').trim().replace(/\s+/g,' ');
}
function lyricScore(t,query){
 const q=normalizeLyrics(query);if(!q)return 1;
 const title=normalizeLyrics([t.title,t.artist,t.album,t.genre].filter(Boolean).join(' '));
 const lyrics=normalizeLyrics(parseTimedLyrics(t.lyrics).plain);
 const compact=s=>s.replace(/ /g,'');
 if(title.includes(q)||compact(title).includes(compact(q)))return 100;
 if(lyrics.includes(q)||compact(lyrics).includes(compact(q)))return 80;
 const words=[...new Set(q.split(' ').filter(w=>w.length>=2))];
 if(words.length<2)return 0;
 const set=new Set((title+' '+lyrics).split(' '));
 const hits=words.filter(w=>set.has(w)).length;
 return hits>=2&&hits/words.length>=.6?Math.round(hits/words.length*50):0;
}
// END LYRICS SEARCH CORE
  const requestedSong=new URLSearchParams(location.search).get('song');
  let musicLinkHandled=false;
  function publicLyricsLink(t){const a=el('a',t.title);a.href='./music/?track='+encodeURIComponent(t.id);a.setAttribute('aria-label','متن آهنگ '+t.title);return a;}
  function renderMusicCatalog(){
    const search=$('musicSearch').value.trim(),album=$('musicAlbumFilter').value,sort=$('musicSort').value,mood=$('musicMoodFilter').value;
    musicQueue=musicCatalog.filter(t=>(!musicFavoritesOnly||musicFavorites.has(t.id))&&(!album||t.album===album)&&(!mood||t.mood===mood)).map(t=>({t,score:lyricScore(t,search)})).filter(x=>x.score>0).sort((a,b)=>b.score-a.score).map(x=>x.t);
    if(sort==='old')musicQueue.reverse();else if(sort==='name')musicQueue.sort((a,b)=>a.title.localeCompare(b.title,'fa'));else if(!search)musicQueue.sort((a,b)=>(Number(a.display_order)||0)-(Number(b.display_order)||0));
    const list=$('musicList');list.replaceChildren();list.classList.toggle('is-list',musicListMode);for(const b of $('musicAlbumRail').querySelectorAll('[data-album]'))b.setAttribute('aria-pressed',String(b.dataset.album===album));
    $('musicCatalogCount').textContent=musicCatalog.length.toLocaleString('fa-IR')+' آهنگ منتشرشده';$('musicResultCount').textContent=musicQueue.length.toLocaleString('fa-IR')+' آهنگ';
    for(const t of musicQueue)list.append(musicCard(t));if(!list.children.length){const empty=el('div',undefined,'music-empty');empty.append(el('span','♫'),el('strong',musicFavoritesOnly?'آهنگ موردعلاقه‌ای پیدا نشد':search||album?'آهنگی مطابق جستجو پیدا نشد':'هنوز آهنگی منتشر نشده است'),el('p',musicFavoritesOnly?'با دکمه ذخیره روی هر آهنگ، آن را به علاقه‌مندی‌ها اضافه کنید.':search||album?'فیلتر یا عبارت جستجو را تغییر دهید.':'به محض انتشار آثار، همین‌جا می‌توانید آن‌ها را بشنوید.'));list.append(empty);}syncMusicFavorites();syncMusicPlayer();
  }
  async function loadMusic({quiet=false}={}){if(!db||adminMode)return;const rev=++musicReadRevision;if(!quiet)$('musicList').replaceChildren(el('p','در حال بارگذاری موسیقی‌ها…','muted'));
    try{const rows=result(await db.from('music_tracks').select(musicFields).eq('published',true).order('created_at',{ascending:false}).limit(100))||[];
      if(rev!==musicReadRevision||location.hash!=='#musicSection')return;
      musicCatalog=rows.filter(t=>t.published===true);const available=new Map(musicCatalog.map(t=>[t.id,t]));musicPending=musicPending.filter(t=>available.has(t.id)).map(t=>available.get(t.id));musicQueueHistory=musicQueueHistory.filter(t=>available.has(t.id)).map(t=>available.get(t.id));renderPersonalQueue();musicCoverRequests.clear();
      if(musicCurrent){
        const fresh=available.get(musicCurrent.id);
        if(!fresh)pauseMusic();else if(musicQualityPath(fresh)!==musicQualityPath(musicCurrent))void selectMusic(fresh,true,false,!musicPlayer.paused);else musicCurrent=fresh;
      }
      const filter=$('musicAlbumFilter'),previous=filter.value;filter.replaceChildren();const all=el('option','همه آلبوم‌ها');all.value='';filter.append(all);
      for(const album of [...new Set(musicCatalog.map(t=>t.album).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'fa'))){const o=el('option',album);o.value=album;filter.append(o);}filter.value=[...filter.options].some(o=>o.value===previous)?previous:'';
      renderMusicFeatured();renderMusicAlbums();renderMusicCatalog();renderMusicDiscovery();void Promise.all([loadMusicLikes(musicCatalog),loadMusicRatings(musicCatalog)]).then(renderMusicDiscovery);void refreshMusicPlayCounts();void loadMusicAnnouncement();void recordMusicVisit();
      if(!musicLinkHandled&&uuidOk(requestedSong)){
        musicLinkHandled=true;let target=musicCatalog.find(t=>t.id===requestedSong);
        if(!target){const found=result(await db.from('music_tracks').select(musicFields).eq('id',requestedSong).eq('published',true).maybeSingle());if(found?.published)target=found;}
        if(rev===musicReadRevision&&location.hash==='#musicSection'&&target){if(!musicQueue.some(t=>t.id===target.id))musicQueue.unshift(target);openMusicDetails(target);if(!guestLikes.has(target.id))void loadMusicLikes([target]);}
      }
    }catch{if(!quiet&&rev===musicReadRevision&&location.hash==='#musicSection'){publicReadError('music');$('musicList').replaceChildren(el('p','آهنگ‌ها بارگیری نشدن.','music-empty'));}}
  }
  $('musicSearchForm').addEventListener('submit',e=>{e.preventDefault();run(loadMusic,$('musicRefresh'));});
  $('musicSearch').addEventListener('input',renderMusicCatalog);$('musicAlbumFilter').addEventListener('change',renderMusicCatalog);$('musicSort').addEventListener('change',renderMusicCatalog);
  $('musicMoodFilter').addEventListener('change',renderMusicCatalog);
  $('musicViewMode').addEventListener('click',()=>{musicListMode=!musicListMode;$('musicViewMode').setAttribute('aria-pressed',String(musicListMode));$('musicViewMode').textContent=musicListMode?'نمای کاورها':'نمای فهرست';renderMusicCatalog();});
  function resetMusicEditor(){editingMusic=null;$('musicForm').reset();$('musicOriginalNameEdit').hidden=true;$('musicQualityExisting').textContent='';$('musicOriginalName').value='';$('musicOriginalName').setCustomValidity('');$('musicArtist').value='محمد حسین تقی پور';$('musicEditorTitle').textContent='افزودن آهنگ جدید';$('musicExistingAssets').textContent='';$('musicEditorStatus').textContent='';$('musicAudio').required=true;}
  function editMusic(t){if(!musicOwner()||musicBusy)return;editingMusic=t;for(const [k,id] of Object.entries(musicInputs))$(id).value=k==='release_date'?isoToJalaliText(t[k]):t[k]||'';$('musicFeaturedFlag').checked=t.featured===true;$('musicDisplayOrder').value=t.display_order||0;$('musicAnnounce').checked=t.announce_release===true;const scheduleLocal=t.scheduled_at?new Date(Date.parse(t.scheduled_at)-new Date(t.scheduled_at).getTimezoneOffset()*60000).toISOString():'';$('musicScheduledDate').value=scheduleLocal?isoToJalaliText(scheduleLocal.slice(0,10)):'';$('musicScheduledDate').setCustomValidity('');$('musicScheduledTime').value=scheduleLocal?scheduleLocal.slice(11,16):'';$('musicRelease').setCustomValidity('');$('musicAudio').value='';$('musicCover').value='';$('musicLowAudio').value='';$('musicMediumAudio').value='';$('musicRemoveLow').checked=false;$('musicRemoveMedium').checked=false;$('musicQualityExisting').textContent='نسخه کم‌حجم: '+(t.audio_low_path?'موجود':'ندارد')+' | نسخه متوسط: '+(t.audio_medium_path?'موجود':'ندارد');$('musicAudio').required=false;$('musicPublish').checked=t.published;$('musicDownloadEnabled').checked=t.download_enabled===true;$('musicOriginalNameEdit').hidden=false;$('musicOriginalName').value=t.audio_original_name||'';$('musicOriginalName').setCustomValidity('');$('musicEditorTitle').textContent='ویرایش '+t.title;$('musicExistingAssets').textContent='فایل صوتی موجود است.'+(t.cover_path?' کاور موجود است.':' کاور ثبت نشده است.')+' برای نگه‌داشتن فایل فعلی، انتخاب فایل جدید لازم نیست.';$('musicEditorStatus').textContent='';$('musicTitle').focus();}
  async function removeMusicAsset(bucket,path){if(!path)return true;try{result(await db.storage.from(bucket).remove([path]));return true;}catch{return false;}}
  async function loadMusicAdmin(){if(!musicOwner())return;void loadMusicCommentModeration();void loadMusicStats();const uid=user.id;const rows=result(await db.from('music_tracks').select(musicFields).order('created_at',{ascending:false}).limit(100))||[];if(!musicOwner()||user.id!==uid)return;const list=$('musicAdminList');list.replaceChildren();
    for(const t of rows){const row=el('article',undefined,'comment');row.append(el('b',t.title),el('p',t.artist+' · '+(t.published?'منتشرشده':t.scheduled_at?'زمان‌بندی‌شده: '+new Date(t.scheduled_at).toLocaleString('fa-IR'):'پیش‌نویس')),el('p',(t.download_enabled?'دانلود فعال':'دانلود غیرفعال')+' · '+musicDownloadCount(t).toLocaleString('fa-IR')+' درخواست دانلود','muted'),button('ویرایش',async()=>editMusic(t)),button(t.published?'لغو انتشار':'انتشار',async()=>{if(!musicOwner()||musicBusy)return;if(!t.published&&!t.cover_path)return notice('ابتدا کاور آهنگ را اضافه کنید.');if(!confirm(t.published?'آهنگ از فهرست عمومی خارج شود؟':'فایل و متن آهنگ برای عموم منتشر شود؟'))return;result(await db.from('music_tracks').update({published:!t.published,scheduled_at:null,announce_release:false}).eq('id',t.id).select('id').single());if(editingMusic?.id===t.id)resetMusicEditor();await loadMusicAdmin();notice('وضعیت انتشار تغییر کرد.');}),button('حذف آهنگ',async()=>{if(!musicOwner()||musicBusy||!confirm('آهنگ و فایل‌های آن حذف شوند؟'))return;result(await db.from('music_tracks').delete().eq('id',t.id).select('id').single());const removed=await Promise.all([removeMusicAsset(audioBucket,t.audio_path),removeMusicAsset(audioBucket,t.audio_low_path),removeMusicAsset(audioBucket,t.audio_medium_path),removeMusicAsset(coverBucket,t.cover_path)]);if(editingMusic?.id===t.id)resetMusicEditor();await loadMusicAdmin();notice(removed.every(Boolean)?'آهنگ حذف شد.':'آهنگ از فهرست حذف شد؛ پاک‌سازی فایل نیاز به بررسی دارد.');}));list.append(row);}if(!rows.length)list.append(el('p','هنوز آهنگی ثبت نشده است.','muted'));
  }
  const musicAudioLimit=50000000,musicCoverLimit=10000000;
  function checkMusicFile(file,kind){const ext=file.name.split('.').pop().toLowerCase(),allowed=kind==='audio'?['mp3','m4a','ogg']:['jpg','jpeg','png','webp'];if(!allowed.includes(ext)||file.size<1||file.size>(kind==='audio'?musicAudioLimit:musicCoverLimit)||(file.type&&file.type!==musicTypes[ext]))throw Error('invalid music file');return {ext:ext==='jpeg'?'jpg':ext,mime:musicTypes[ext]};}
  async function uploadMusicAsset(bucket,id,file,kind){const {ext,mime}=checkMusicFile(file,kind),path=id+'/'+crypto.randomUUID()+'.'+ext;result(await db.storage.from(bucket).upload(path,file,{contentType:mime,upsert:false,cacheControl:'60'}));return path;}
  $('musicAudio').addEventListener('change',()=>{const file=$('musicAudio').files[0];if(file){$('musicOriginalName').value=file.name;$('musicOriginalNameEdit').hidden=false;}else if(editingMusic){$('musicOriginalName').value=editingMusic.audio_original_name||'';}else{$('musicOriginalNameEdit').hidden=true;$('musicOriginalName').value='';}});
  $('musicCancel').addEventListener('click',()=>{if(!musicBusy)resetMusicEditor();});
  $('musicAdminRefresh').addEventListener('click',()=>run(loadMusicAdmin,$('musicAdminRefresh')));
  $('musicForm').addEventListener('submit',e=>{e.preventDefault();if(!musicOwner()||musicBusy)return;run(async()=>{
    const uid=user.id,old=editingMusic,id=old?.id||crypto.randomUUID(),audio=$('musicAudio').files[0],cover=$('musicCover').files[0],low=$('musicLowAudio').files[0],medium=$('musicMediumAudio').files[0],scheduledInput=!!($('musicScheduledDate').value.trim()||$('musicScheduledTime').value),scheduledDate=readJalaliField($('musicScheduledDate')),scheduledTime=$('musicScheduledTime').value,scheduledAt=scheduledDate&&scheduledTime?new Date(scheduledDate+'T'+scheduledTime):null,published=$('musicPublish').checked&&!scheduledInput;
    const values={};for(const [k,input] of Object.entries(musicInputs))values[k]=$(input).value.trim();values.release_date=readJalaliField($('musicRelease'));if($('musicRelease').value.trim()&&!values.release_date){$('musicRelease').reportValidity();return;}values.published=published;values.download_enabled=$('musicDownloadEnabled').checked;values.featured=$('musicFeaturedFlag').checked;values.display_order=Number($('musicDisplayOrder').value)||0;values.scheduled_at=scheduledAt&&Number.isFinite(scheduledAt.getTime())?scheduledAt.toISOString():null;values.announce_release=!!values.scheduled_at&&$('musicAnnounce').checked;if(scheduledInput&&(!values.scheduled_at||scheduledAt.getTime()<=Date.now()||(!cover&&!old?.cover_path)))return notice('زمان انتشار آینده و کاور معتبر لازم است.');if(values.video_url&&!safeMusicVideo(values.video_url))return notice('لینک مستقیم HTTPS ویدیو معتبر نیست.');
    if(!values.title||!values.artist||(!audio&&!old?.audio_path)||(published&&!cover&&!old?.cover_path))return notice('نام آهنگ، هنرمند، فایل صوتی و برای انتشار کاور لازم است.');
    const originalName=audio?audio.name:$('musicOriginalName').value;const originalExt=audio?audio.name.split('.').pop():musicFileFormat(old||{});
    if(originalName&&!validMusicOriginalName(originalName,originalExt)){notice('نام اصلی فایل باید معتبر و با پسوند فایل صوتی یکسان باشد.');return;}
    values.audio_original_name=originalName||null;
    try{if(audio)checkMusicFile(audio,'audio');if(low)checkMusicFile(low,'audio');if(medium)checkMusicFile(medium,'audio');if(cover)checkMusicFile(cover,'cover');}catch{return notice('نوع یا حجم فایل مجاز نیست. MP3/M4A/OGG تا ۵۰ و تصویر تا ۱۰ مگابایت.');}
    if(published&&!confirm('آهنگ، کاور و متن برای همه منتشر شود؟'))return;
    musicBusy=true;$('musicCancel').disabled=true;const uploaded=[];let committed=false;
    try{
      values.audio_path=old?.audio_path||null;values.cover_path=old?.cover_path||null;values.audio_low_path=audio||$('musicRemoveLow').checked?null:old?.audio_low_path||null;values.audio_medium_path=audio||$('musicRemoveMedium').checked?null:old?.audio_medium_path||null;
      if(audio){$('musicEditorStatus').textContent='در حال ارسال فایل صوتی…';values.audio_path=await uploadMusicAsset(audioBucket,id,audio,'audio');uploaded.push([audioBucket,values.audio_path]);}
      if(!musicOwner()||user.id!==uid)throw Error('session changed');
      for(const [file,key] of [[medium,'audio_medium_path'],[low,'audio_low_path']])if(file){if(!musicOwner()||user.id!==uid)throw Error('session changed');$('musicEditorStatus').textContent='در حال ارسال نسخه کیفیت دیگر…';values[key]=await uploadMusicAsset(audioBucket,id,file,'audio');uploaded.push([audioBucket,values[key]]);}
      if(cover){$('musicEditorStatus').textContent='در حال ارسال کاور…';values.cover_path=await uploadMusicAsset(coverBucket,id,cover,'cover');uploaded.push([coverBucket,values.cover_path]);}
      if(!musicOwner()||user.id!==uid)throw Error('session changed');
      $('musicEditorStatus').textContent='در حال ثبت اطلاعات آهنگ…';
      result(await(old?db.from('music_tracks').update(values).eq('id',id):db.from('music_tracks').insert({id,...values})).select('id').single());committed=true;
      if(old){if(audio)await removeMusicAsset(audioBucket,old.audio_path);for(const key of ['audio_low_path','audio_medium_path'])if(old[key]&&old[key]!==values[key])await removeMusicAsset(audioBucket,old[key]);if(cover)await removeMusicAsset(coverBucket,old.cover_path);}
      if(musicOwner()&&user.id===uid){resetMusicEditor();await loadMusicAdmin();notice(published?'آهنگ منتشر شد.':values.scheduled_at?'انتشار آهنگ زمان‌بندی شد.':'پیش‌نویس آهنگ ذخیره شد.');}
    }catch(err){if(!committed&&musicOwner()&&user.id===uid)for(const [bucket,path] of uploaded)await removeMusicAsset(bucket,path);$('musicEditorStatus').textContent=committed?'آهنگ ثبت شد؛ فهرست را تازه‌سازی کنید.':'ذخیره کامل نشد؛ اتصال و فایل‌ها را بررسی کنید.';throw err;}
    finally{musicBusy=false;$('musicCancel').disabled=false;}
  },$('musicSave'));});
  resetMusicEditor();

  async function loadAdminStories(){if(!staffAccess())return;const uid=user.id;const rows=result(await db.from('member_stories').select('id,author_id,body,created_at,expires_at,hidden_by_staff,profiles(display_name)').order('created_at',{ascending:false}).limit(100))||[];if(user?.id!==uid||!staffAccess())return;const root=$('storyAdminList');root.replaceChildren();for(const n of rows){const row=storyCard(n);row.append(el('p',n.hidden_by_staff?'پنهان‌شده':Date.parse(n.expires_at)<=Date.now()?'منقضی‌شده':'فعال','tagline'),button(n.hidden_by_staff?'رفع پنهان‌سازی':'پنهان کردن',async()=>{if(!staffAccess()||!confirm('وضعیت نمایش استوری تغییر کند؟'))return;result(await db.from('member_stories').update({hidden_by_staff:!n.hidden_by_staff}).eq('id',n.id).select('id').single());await loadAdminStories();}));root.append(row);}if(!rows.length)root.append(el('p','استوری ثبت نشده است.','muted'));}
  $('storyRefresh').addEventListener('click',()=>run(loadStories,$('storyRefresh')));
  $('storyAdminRefresh').addEventListener('click',()=>run(loadAdminStories,$('storyAdminRefresh')));
  $('storyForm').addEventListener('submit',e=>{e.preventDefault();run(async()=>{if(!requireMember())return;const body=$('storyBody').value.trim();if(!body||body.length>500)return notice('متن استوری را بررسی کنید.');result(await db.from('member_stories').insert({body}).select('id').single());$('storyBody').value='';await loadStories();notice('استوری منتشر شد.');},$('storySave'));});



  async function attachAvatar(target,id,isImage){if(!db||!uuidOk(id))return;try{const m=result(await db.from('post_media').select('object_path,mime_type').eq('id',id).eq('scan_status','clean').maybeSingle());if(!m||!m.mime_type.startsWith('image/'))return;const r=result(await db.storage.from('azad-media').createSignedUrl(m.object_path,120));const url=new URL(r.signedUrl,config.url);if(url.origin!==config.url)return;if(isImage){if(profile?.avatar_media_id!==id||mustVerify||recoveryPending)return;target.src=url.href;target.hidden=false;}else{const im=el('img');im.alt='';im.loading='lazy';im.src=url.href;target.replaceChildren(im);}}catch{}}
  $('avatarRemove').addEventListener('click',()=>run(async()=>{if(!requireMember())return;result(await db.from('profiles').update({avatar_media_id:null}).eq('id',user.id).select('id').single());await loadProfile();notice('عکس پروفایل حذف شد.');},$('avatarRemove')));

  function fileCard(m,bucket,kind){const row=el('article',undefined,'comment');row.append(el('b',mediaLabel(m.mime_type)),el('p',kind+' • '+(m.bytes/1048576).toFixed(2)+' مگابایت'),el('small',dateFormat.format(new Date(m.created_at))));row.append(button('دریافت فایل',async()=>{if(!(staffAccess()&&staffRole==='admin'&&bucket==='azad-media')&&!requireMember())return;const r=result(await db.storage.from(bucket).createSignedUrl(m.object_path,120));const url=new URL(r.signedUrl,config.url);if(url.origin!==config.url)throw Error('invalid media origin');const a=el('a','باز کردن فایل');a.href=url.href;a.target='_blank';a.rel='noopener noreferrer';row.append(a);}));return row;}
  async function loadMyFiles(){if(!requireMember())return;const uid=user.id;const [post,chat]=await Promise.all([db.from('post_media').select('id,object_path,mime_type,bytes,created_at').eq('uploader_id',uid).eq('scan_status','clean').order('created_at',{ascending:false}).limit(100),db.from('message_media').select('id,object_path,mime_type,bytes,created_at').eq('uploader_id',uid).order('created_at',{ascending:false}).limit(100)]);const posts=result(post)||[],chats=result(chat)||[];if(user?.id!==uid||!profile||mustVerify||recoveryPending)return;const root=$('fileList');root.replaceChildren();for(const m of posts){const row=fileCard(m,'azad-media','عمومی');if(m.mime_type.startsWith('image/'))row.append(button('انتخاب به عنوان عکس پروفایل',async()=>{if(!requireMember()||user.id!==uid)return;result(await db.from('profiles').update({avatar_media_id:m.id}).eq('id',uid).select('id').single());await loadProfile();notice('عکس پروفایل ذخیره شد.');}));root.append(row);}for(const m of chats)root.append(fileCard(m,'azad-chat-media','خصوصی'));if(!posts.length&&!chats.length)root.append(el('p','فایلی برای نمایش وجود ندارد.','muted'));}
  async function loadPublicFiles(){if(!staffAccess()||staffRole!=='admin')return;const uid=user.id;const rows=result(await db.from('post_media').select('id,object_path,mime_type,bytes,created_at').eq('scan_status','clean').order('created_at',{ascending:false}).limit(100))||[];if(user?.id!==uid||!staffAccess()||staffRole!=='admin')return;const root=$('publicFilesList');root.replaceChildren();for(const m of rows)root.append(fileCard(m,'azad-media','عمومی'));if(!rows.length)root.append(el('p','فایل عمومی تأییدشده‌ای وجود ندارد.','muted'));}
  $('filesRefresh').addEventListener('click',()=>run(loadMyFiles,$('filesRefresh')));
  $('publicFilesRefresh').addEventListener('click',()=>run(loadPublicFiles,$('publicFilesRefresh')));


  async function loadOwnCase(){if(!requireMember())return;const uid=user.id;const r=result(await db.from('member_records').select('case_number,created_at').eq('user_id',uid).maybeSingle());if(user?.id!==uid||!profile||mustVerify||recoveryPending||!r)return;$('memberCase').textContent='شماره پرونده: '+String(r.case_number);$('memberCase').hidden=false;}
  async function loadMemberCases(){if(!staffAccess()||staffRole!=='admin')return;const uid=user.id;const term=normalizeOtp($('memberCaseSearch').value);if(term&&!/^\d{1,15}$/.test(term))return notice('شماره پرونده معتبر وارد کنید.');let query=db.from('member_records').select('user_id,case_number,created_at,profiles(display_name,bio)').order('case_number',{ascending:false}).limit(100);if(term)query=query.eq('case_number',term);const rows=result(await query)||[];if(user?.id!==uid||!staffAccess()||staffRole!=='admin')return;const root=$('memberCaseList');root.replaceChildren();$('memberCaseDetail').replaceChildren();for(const r of rows){const row=el('article',undefined,'comment');row.append(el('b',r.profiles?.display_name||'عضو'),el('p','پرونده '+r.case_number),button('مشاهده پرونده',async()=>loadMemberCaseDetail(r)));root.append(row);}if(!rows.length)root.append(el('p','پرونده‌ای پیدا نشد.','muted'));}
  async function loadMemberCaseDetail(r){if(!staffAccess()||staffRole!=='admin')return;const uid=user.id;const [posts,comments,suspension]=await Promise.all([db.from('posts').select('id',{count:'exact',head:true}).eq('author_id',r.user_id),db.from('comments').select('id',{count:'exact',head:true}).eq('author_id',r.user_id),db.from('suspensions').select('until_at,reason').eq('user_id',r.user_id).maybeSingle()]);if(posts.error||comments.error||suspension.error)throw Error('case read failed');if(user?.id!==uid||!staffAccess()||staffRole!=='admin')return;const root=$('memberCaseDetail');root.replaceChildren(el('h3',r.profiles?.display_name||'عضو'),el('p','شماره پرونده: '+r.case_number),el('p','شناسه: '+r.user_id),el('p','عضویت: '+dateFormat.format(new Date(r.created_at))),el('p','درباره عضو: '+(r.profiles?.bio||'—')),el('p','مطالب: '+posts.count+' | نظرها: '+comments.count),el('p',suspension.data&&Date.parse(suspension.data.until_at)>Date.now()?'تعلیق فعال تا '+dateFormat.format(new Date(suspension.data.until_at)):'تعلیق فعال ندارد'));}
  $('memberCaseSearchForm').addEventListener('submit',e=>{e.preventDefault();run(loadMemberCases,$('memberCaseSearchBtn'));});


  let clubReadRevision=0;
  async function loadClub(){if(!db||!publicAccounts||adminMode||location.hash!=='#clubSection')return;const uid=user?.id,rev=++clubReadRevision;const rows=result(await db.from('club_rankings').select('score,profiles(display_name)').eq('show_rank',true).order('score',{ascending:false}).order('member_id').limit(50))||[];if(user?.id!==uid||rev!==clubReadRevision||location.hash!=='#clubSection')return;const root=$('clubRanks');root.replaceChildren();rows.forEach((r,i)=>{const line=el('div',undefined,'comment');line.append(el('b',(i+1).toLocaleString('fa-IR')+' ـ '+(r.profiles?.display_name||'عضو')),el('p',Number(r.score).toLocaleString('fa-IR')+' امتیاز'));root.append(line);});if(!rows.length)root.append(el('p','هنوز عضوی برای نمایش در رتبه‌بندی انتخاب نشده است.','muted'));
    if(!publicAccounts||!profile||mustVerify||recoveryPending)return;const [c,p,balance,ref]=await Promise.all([db.from('member_club').select('referral_code,show_rank').eq('member_id',uid).maybeSingle(),db.from('club_points').select('id,delta,reason,created_at').eq('member_id',uid).order('created_at',{ascending:false}).limit(100),db.from('club_rankings').select('score').eq('member_id',uid).maybeSingle(),db.from('member_referrals').select('created_at').eq('member_id',uid).maybeSingle()]);const club=result(c),points=result(p)||[],score=result(balance),referral=result(ref);if(user?.id!==uid||!profile||mustVerify||recoveryPending||rev!==clubReadRevision||location.hash!=='#clubSection')return;const total=Number(score?.score)||0;$('clubScore').textContent='امتیاز من: '+total.toLocaleString('fa-IR');const levels=[{name:'نوآموز',min:0},{name:'فعال',min:100},{name:'پیشرو',min:300},{name:'برتر',min:700}];const level=levels.filter(x=>total>=x.min).at(-1)||levels[0],next=levels[levels.indexOf(level)+1];$('clubLevel').textContent='سطح عضویت: '+level.name;$('clubLevelProgress').value=next?Math.max(0,Math.min(100,100*(total-level.min)/(next.min-level.min))):100;$('clubLevelHint').textContent=next?Math.max(0,next.min-total).toLocaleString('fa-IR')+' امتیاز تا سطح '+next.name:'بالاترین سطح فعلی';$('clubReferralCode').textContent=club?.referral_code||'';$('clubShowRank').checked=!!club?.show_rank;$('clubReferralForm').hidden=!!referral;$('clubHistory').replaceChildren();$('clubChart').replaceChildren();for(const x of points){const line=el('div',undefined,'comment');line.append(el('b',(x.delta>0?'+':'')+x.delta),el('p',x.reason),el('small',dateFormat.format(new Date(x.created_at))));$('clubHistory').append(line);}for(const x of points.slice(0,15).reverse()){const row=el('div',undefined,'point-row'),bar=el('div',undefined,'point-bar'+(x.delta<0?' negative':''));bar.style.width=Math.max(2,Math.abs(x.delta))+'%';row.append(el('small',dateFormat.format(new Date(x.created_at))+' · '+(x.delta>0?'+':'')+x.delta),bar);$('clubChart').append(row);}if(!points.length)$('clubHistory').append(el('p','سابقه امتیازی وجود ندارد.','muted'));
  }
  $('clubRefresh').addEventListener('click',()=>run(loadClub,$('clubRefresh')));
  $('clubSaveRank').addEventListener('click',()=>run(async()=>{if(!requireMember())return;result(await db.from('member_club').update({show_rank:$('clubShowRank').checked}).eq('member_id',user.id).select('member_id').single());await loadClub();notice('تنظیم رتبه‌بندی ذخیره شد.');},$('clubSaveRank')));
  $('clubCopyCode').addEventListener('click',()=>run(async()=>{if(!requireMember())return;const code=$('clubReferralCode').textContent;if(!uuidOk(code))return;try{await navigator.clipboard.writeText(code);notice('کد دعوت کپی شد.');}catch{prompt('کد دعوت شما',code);}},$('clubCopyCode')));
  $('clubReferralForm').addEventListener('submit',e=>{e.preventDefault();run(async()=>{if(!requireMember())return;const code=$('clubReferralInput').value.trim();if(!uuidOk(code))return notice('کد معرف معتبر وارد کنید.');result(await db.from('member_referrals').insert({referral_code:code}));$('clubReferralInput').value='';await loadClub();notice('معرف ثبت شد.');},$('clubReferralSave'));});
  $('pointsForm').addEventListener('submit',e=>{e.preventDefault();run(async()=>{if(!staffAccess()||staffRole!=='admin')return;const term=normalizeOtp($('pointsCase').value),delta=Number($('pointsDelta').value),reason=$('pointsReason').value.trim();if(!/^\d{1,15}$/.test(term)||!Number.isInteger(delta)||!delta||Math.abs(delta)>100||reason.length<3||reason.length>500)return notice('شماره پرونده، امتیاز و دلیل را بررسی کنید.');const r=result(await db.from('member_records').select('user_id').eq('case_number',term).maybeSingle());if(!r)return notice('پرونده پیدا نشد.');if(!confirm('امتیاز '+delta+' برای پرونده '+term+' ثبت شود؟'))return;result(await db.from('club_points').insert({member_id:r.user_id,delta,reason}));$('pointsForm').reset();notice('امتیاز ثبت شد؛ سوابق قبلی تغییر نکرد.');},$('pointsSave'));});


  let memberSupportId=null,adminSupportId=null;
  const supportAllowed=admin=>admin?(staffAccess()&&staffRole==='admin'):!!(publicAccounts&&profile&&user&&!mustVerify&&!recoveryPending);
  async function loadSupport(admin){if(!supportAllowed(admin))return;const uid=user.id;let q=db.from('support_threads').select('id,member_id,subject,status,updated_at,profiles(display_name)').order('updated_at',{ascending:false}).limit(100);if(!admin)q=q.eq('member_id',uid);const rows=result(await q)||[];if(user?.id!==uid||!supportAllowed(admin))return;const root=$(admin?'supportAdminList':'supportList');root.replaceChildren();for(const t of rows){const line=el('article',undefined,'comment');line.append(el('b',t.subject),el('p',(admin?(t.profiles?.display_name||'عضو')+' · ':'')+(t.status==='open'?'باز':'بسته')),el('small',dateFormat.format(new Date(t.updated_at))),button('مشاهده گفتگو',()=>openSupport(t.id,admin)));root.append(line);}if(!rows.length)root.append(el('p','پیامی ثبت نشده است.','muted'));}
  async function openSupport(id,admin){if(!supportAllowed(admin)||!uuidOk(id))return;const uid=user.id;if(admin){if(activeAdminPage!=='support')await navigateAdmin('support',{load:false});adminSupportId=id;$('supportAdminBody').value='';}else{memberSupportId=id;$('supportReplyBody').value='';}
    const t=result(await db.from('support_threads').select('id,member_id,subject,initial_body,status,created_at').eq('id',id).maybeSingle());if(!t||(!admin&&t.member_id!==uid))return;
    const rows=result(await db.from('support_messages').select('id,from_staff,body,created_at').eq('thread_id',id).order('created_at',{ascending:true}).limit(200))||[];
    if(user?.id!==uid||!supportAllowed(admin)||(admin?adminSupportId:memberSupportId)!==id)return;
    const root=$(admin?'supportAdminMessages':'supportMessages');root.replaceChildren(el('h3',t.subject),el('p',t.initial_body,'news-body'),el('small',dateFormat.format(new Date(t.created_at))));
    for(const m of rows){const row=el('article',undefined,'comment');row.append(el('b',m.from_staff?'مدیریت':'عضو'),el('p',m.body,'news-body'),el('small',dateFormat.format(new Date(m.created_at))));root.append(row);}
    $(admin?'supportAdminDetail':'supportDetail').hidden=false;$(admin?'supportAdminReplyForm':'supportReplyForm').hidden=t.status!=='open';if(admin)$('supportClose').hidden=t.status!=='open';
  }
  $('supportNewForm').addEventListener('submit',e=>{e.preventDefault();run(async()=>{if(!requireMember())return;const subject=$('supportSubject').value.trim(),initial_body=$('supportInitial').value.trim();if(subject.length<3||subject.length>120||!initial_body||initial_body.length>4000)return notice('موضوع و پیام را بررسی کنید.');const t=result(await db.from('support_threads').insert({subject,initial_body}).select('id').single());$('supportNewForm').reset();await loadSupport(false);await openSupport(t.id,false);notice('پیام برای مدیران ثبت شد.');},$('supportNew'));});
  for(const admin of [false,true]){const form=admin?'supportAdminReplyForm':'supportReplyForm',field=admin?'supportAdminBody':'supportReplyBody',btn=admin?'supportAdminReply':'supportReply';$(form).addEventListener('submit',e=>{e.preventDefault();run(async()=>{if(!supportAllowed(admin))return;const id=admin?adminSupportId:memberSupportId,body=$(field).value.trim(),uid=user.id;if(!uuidOk(id)||!body||body.length>4000)return;result(await db.from('support_messages').insert({thread_id:id,body}));if(user?.id!==uid||(admin?adminSupportId:memberSupportId)!==id)return;$(field).value='';await openSupport(id,admin);await loadSupport(admin);notice('پاسخ ثبت شد.');},$(btn));});}
  $('supportRefresh').addEventListener('click',()=>run(()=>loadSupport(false),$('supportRefresh')));
  $('supportAdminRefresh').addEventListener('click',()=>run(()=>loadSupport(true),$('supportAdminRefresh')));
  $('supportClose').addEventListener('click',()=>run(async()=>{if(!supportAllowed(true)||!uuidOk(adminSupportId)||!confirm('این گفتگو بسته شود؟'))return;const id=adminSupportId;result(await db.from('support_threads').update({status:'closed'}).eq('id',id).select('id').single());await openSupport(id,true);await loadSupport(true);notice('گفتگو بسته شد.');},$('supportClose')));
  async function loadStaffNotifications(){if(!staffAccess())return;const uid=user.id;const rows=result(await db.from('staff_notifications').select('id,kind,ref_id,is_read,created_at').order('created_at',{ascending:false}).limit(100))||[];if(user?.id!==uid||!staffAccess())return;const root=$('staffNotifyList');root.replaceChildren(el('p',rows.filter(n=>!n.is_read).length.toLocaleString('fa-IR')+' اعلان خوانده‌نشده در ۱۰۰ اعلان اخیر','tagline'));for(const n of rows){const row=el('div',undefined,'comment');row.append(el('b',(n.is_read?'خوانده‌شده · ':'جدید · ')+(n.kind==='support'?'پیام پشتیبانی':'گزارش تخلف')),el('small',dateFormat.format(new Date(n.created_at))));if(!n.is_read)row.append(button('خوانده شد',async()=>{if(!staffAccess())return;result(await db.from('staff_notifications').update({is_read:true}).eq('id',n.id));await loadStaffNotifications();}));if(n.kind==='support'&&adminPageAllowed('support'))row.append(button('مشاهده گفتگو',()=>openSupport(n.ref_id,true)));root.append(row);}if(!rows.length)root.append(el('p','اعلانی ثبت نشده است.','muted'));}
  $('staffNotifyRefresh').addEventListener('click',()=>run(loadStaffNotifications,$('staffNotifyRefresh')));


  async function loadDashboard(){if(!staffAccess()||staffRole!=='admin')return;const uid=user.id;const rows=result(await db.from('admin_daily_activity').select('day,new_members,posts,comments,support,reports,news').order('day',{ascending:false}).limit(30))||[];if(user?.id!==uid||!staffAccess()||staffRole!=='admin')return;const days=Number($('reportDays').value)===30?30:7,period=rows.slice(0,days);const fields={new_members:'اعضای جدید',posts:'مطالب',comments:'نظرها',support:'پیام پشتیبانی',reports:'گزارش تخلف',news:'اخبار ثبت‌شده'};const root=$('dashboardStats');root.replaceChildren();const totals={};for(const [key,label] of Object.entries(fields)){totals[key]=period.reduce((sum,r)=>sum+Number(r[key]||0),0);const item=el('div',undefined,'dashboard-stat');item.append(el('small',label),el('b',totals[key].toLocaleString('fa-IR')));root.append(item);}const trend=$('dashboardTrend');trend.replaceChildren(el('h3','روند انتشار مطالب'));const max=Math.max(1,...period.map(r=>Number(r.posts)));for(const r of [...period].reverse()){const row=el('div',undefined,'point-row'),bar=el('div',undefined,'point-bar');bar.style.width=Number(r.posts)/max*100+'%';row.append(el('small',r.day+' · '+Number(r.posts).toLocaleString('fa-IR')+' مطلب'),bar);trend.append(row);}const previous=rows.slice(7,14).reduce((sum,r)=>sum+Number(r.posts||0),0),current=rows.slice(0,7).reduce((sum,r)=>sum+Number(r.posts||0),0);const insights=$('dashboardInsights');insights.replaceChildren(el('h3','خلاصه تحلیلی'),el('p',current===previous?'تعداد مطالب در ۷ روز اخیر با ۷ روز قبل برابر است.':current>previous?'تعداد مطالب هفته اخیر '+(current-previous).toLocaleString('fa-IR')+' مورد بیشتر از هفته قبل بوده است.':'تعداد مطالب هفته اخیر '+(previous-current).toLocaleString('fa-IR')+' مورد کمتر از هفته قبل بوده است.'),el('p','در بازه انتخابی '+totals.support+' پیام پشتیبانی و '+totals.reports+' گزارش تخلف ثبت شده است. این گزارش بر مبنای آمار ثبت‌شده است، نه پیش‌بینی.','muted'));}
  $('dashboardRefresh').addEventListener('click',()=>run(loadDashboard,$('dashboardRefresh')));
  $('reportDays').addEventListener('change',()=>run(loadDashboard));


  async function loadStaffProfile(){if(!staffAccess())return;const uid=user.id;const [profileRes,mediaRes]=await Promise.all([db.from('staff_records').select('case_number,display_name,avatar_media_id,created_at').eq('user_id',uid).maybeSingle(),db.from('post_media').select('id,object_path,mime_type').eq('uploader_id',uid).eq('scan_status','clean').in('mime_type',['image/jpeg','image/png','image/webp']).limit(100)]);const r=result(profileRes),images=result(mediaRes)||[];if(user?.id!==uid||!staffAccess()||!r)return;$('staffCase').textContent='شماره پرونده مدیریت: '+r.case_number;$('staffDisplayName').value=r.display_name;const select=$('staffAvatarSelect');select.replaceChildren();let opt=el('option','بدون عکس');opt.value='';select.append(opt);for(const [i,m] of images.entries()){opt=el('option','تصویر تأییدشده '+(i+1));opt.value=m.id;select.append(opt);}select.value=r.avatar_media_id||'';const av=$('staffAvatar');av.hidden=true;av.removeAttribute('src');const img=images.find(x=>x.id===r.avatar_media_id);if(img){try{const signed=result(await db.storage.from('azad-media').createSignedUrl(img.object_path,120));const url=new URL(signed.signedUrl,config.url);if(user?.id===uid&&staffAccess()&&url.origin===config.url){av.src=url.href;av.hidden=false;}}catch{}}}
  $('staffProfileForm').addEventListener('submit',e=>{e.preventDefault();run(async()=>{if(!staffAccess())return;const name=$('staffDisplayName').value.trim(),avatar=$('staffAvatarSelect').value;if(name.length<2||name.length>60||(avatar&&!uuidOk(avatar)))return notice('اطلاعات پروفایل را بررسی کنید.');result(await db.from('staff_records').update({display_name:name,avatar_media_id:avatar||null}).eq('user_id',user.id).select('user_id').single());await loadStaffProfile();notice('پروفایل مدیر ذخیره شد.');},$('staffProfileSave'));});
  async function loadStaffInvites(){if(!staffAccess()||staffRole!=='admin')return;const uid=user.id;const rows=result(await db.from('staff_invite_requests').select('email,requested_role,state,created_at').order('created_at',{ascending:false}).limit(100))||[];if(user?.id!==uid||!staffAccess()||staffRole!=='admin')return;const root=$('staffInviteList');root.replaceChildren();for(const r of rows){const row=el('div',undefined,'comment');row.append(el('b',r.email),el('p',({member:'عضو',admin:'مدیر',moderator:'ناظر'})[r.requested_role]+' · '+({pending:'در انتظار ارسال',sent:'ارسال‌شده',cancelled:'لغوشده',failed:'ناموفق'})[r.state]),el('small',dateFormat.format(new Date(r.created_at))));root.append(row);}if(!rows.length)root.append(el('p','درخواستی ثبت نشده است.','muted'));}
  $('staffInviteRefresh').addEventListener('click',()=>run(loadStaffInvites,$('staffInviteRefresh')));
  $('staffInviteForm').addEventListener('submit',e=>{e.preventDefault();run(async()=>{if(!staffAccess()||staffRole!=='admin')return;const email=$('staffInviteEmail').value.trim().toLowerCase(),requested_role=$('staffInviteRole').value;if(!$('staffInviteEmail').validity.valid||!email||!['member','admin','moderator'].includes(requested_role)||(requested_role!=='member'&&!staffIsOwner))return notice('ایمیل یا نوع دعوت معتبر نیست.');result(await db.from('staff_invite_requests').insert({email,requested_role}));$('staffInviteForm').reset();await loadStaffInvites();notice('درخواست دعوت ثبت شد؛ ایمیل هنوز ارسال نشده است.');},$('staffInviteSave'));});
  async function loadStaffDirectory(){if(!staffAccess()||!staffIsOwner)return;const uid=user.id;const [directory,history]=await Promise.all([db.from('staff_email_directory').select('user_id,email,email_verified,role,is_owner,case_number,display_name').order('case_number').limit(100),db.from('staff_role_changes').select('target_id,role_before,role_after,created_at').order('created_at',{ascending:false}).limit(100)]);const rows=result(directory)||[],logs=result(history)||[];if(user?.id!==uid||!staffAccess()||!staffIsOwner)return;const root=$('staffEmailList');root.replaceChildren();const names={admin:'مدیر',moderator:'ناظر',none:'بدون دسترسی'};for(const r of rows){const row=el('div',undefined,'comment');row.append(el('b',r.display_name),el('p',(r.is_owner?'مدیر اصلی':names[r.role])+' · پرونده '+r.case_number),el('p',r.email+' · '+(r.email_verified?'تأییدشده':'تأییدنشده')),el('small',r.user_id));if(!r.is_owner)row.append(button('انتخاب حساب',async()=>{if(!staffAccess()||!staffIsOwner)return;$('staffTarget').value=r.user_id;$('staffRoleChoice').value=r.role;}));root.append(row);}const audit=$('staffRoleHistory');audit.replaceChildren();for(const r of logs){const row=el('div',undefined,'comment');row.append(el('b',(names[r.role_before]||'بدون دسترسی')+' ← '+names[r.role_after]),el('p',r.target_id),el('small',dateFormat.format(new Date(r.created_at))));audit.append(row);}if(!logs.length)audit.append(el('p','تغییر نقشی ثبت نشده است.','muted'));}
  $('staffDirectoryRefresh').addEventListener('click',()=>run(loadStaffDirectory,$('staffDirectoryRefresh')));
  $('staffRoleForm').addEventListener('submit',e=>{e.preventDefault();run(async()=>{if(!staffAccess()||!staffIsOwner)return;const target_id=$('staffTarget').value.trim(),role_after=$('staffRoleChoice').value;if(!uuidOk(target_id)||target_id===user.id||!['admin','moderator','none'].includes(role_after))return notice('شناسه و نقش را بررسی کنید.');if(!confirm('سطح دسترسی این حساب تغییر کند؟'))return;try{result(await db.from('staff_role_changes').insert({target_id,role_after}));}catch(e){if(e?.code==='42501')return notice('تغییر نقش نیازمند ورود تازه مدیر اصلی است؛ خارج شوید و دوباره وارد شوید.');throw e;}$('staffRoleForm').reset();await loadStaffDirectory();notice('تغییر نقش ثبت شد.');},$('staffRoleSave'));});


  function applySiteSettings(r){
    if(!r||typeof r.site_name!=='string'||typeof r.tagline!=='string'||typeof r.about_text!=='string')return;
    for(const id of ['brandName','siteTitle','siteFooterName'])$(id).textContent=r.site_name;
    $('siteTagline').textContent=r.tagline;$('siteAboutText').textContent=r.about_text;document.title=(adminMode?'مدیریت | ':'')+r.site_name;
    if(staffAccess()&&staffIsOwner){$('settingName').value=r.site_name;$('settingTagline').value=r.tagline;$('settingAbout').value=r.about_text;}
  }
  async function loadSiteSettings(){if(!db)return;const r=result(await db.from('site_settings').select('site_name,tagline,about_text').eq('id',1).maybeSingle());if(!r)return;applySiteSettings(r);try{sessionStorage.setItem('azad-public-site-settings',JSON.stringify(r));}catch{}}
  let staticSettingsRequested=false;
  async function loadStaticSiteSettings(){
    if(staticSettingsRequested)return;staticSettingsRequested=true;
    try{applySiteSettings(JSON.parse(sessionStorage.getItem('azad-public-site-settings')||'null'));}catch{}
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),5000);
    try{const u=new URL('/rest/v1/site_settings',config.url);u.searchParams.set('select','site_name,tagline,about_text');u.searchParams.set('id','eq.1');u.searchParams.set('limit','1');
      const response=await fetch(u,{headers:{apikey:config.publishableKey},signal:controller.signal,cache:'no-cache'});if(!response.ok)return;
      const rows=await response.json();if(Array.isArray(rows)&&rows[0]&&!db){applySiteSettings(rows[0]);try{sessionStorage.setItem('azad-public-site-settings',JSON.stringify(rows[0]));}catch{}}
    }catch{}finally{clearTimeout(timer);}
  }
  $('siteSettingsForm').addEventListener('submit',e=>{e.preventDefault();run(async()=>{if(!staffAccess()||!staffIsOwner)return;const v={site_name:$('settingName').value.trim(),tagline:$('settingTagline').value.trim(),about_text:$('settingAbout').value.trim()};if(v.site_name.length<2||v.site_name.length>40||!v.tagline||v.tagline.length>100||!v.about_text||v.about_text.length>2000)return notice('تنظیمات معتبر وارد کنید.');result(await db.from('site_settings').update(v).eq('id',1).select('id').single());await loadSiteSettings();notice('تنظیمات سایت ذخیره شد.');},$('settingsSave'));});
  function archiveToday(){return jalaliText(todayJalali());}
  async function loadArchive(){if(!staffAccess()||staffRole!=='admin')return;const uid=user.id,from=readJalaliField($('archiveFrom')),to=readJalaliField($('archiveTo')),kind=$('archiveKind').value;if(!from||!to){$('archiveForm').reportValidity();return;}if(from>to||(Date.parse(to)-Date.parse(from))/86400000>30)return notice('بازه تاریخ معتبر و حداکثر ۳۱ روز انتخاب کنید.');let q=db.from('admin_archive_entries').select('kind,ref_id,label,occurred_at,event_day').gte('event_day',from).lte('event_day',to).order('occurred_at',{ascending:false}).limit(200);if(kind)q=q.eq('kind',kind);const rows=result(await q)||[];if(user?.id!==uid||!staffAccess()||staffRole!=='admin')return;const labels={member:'عضو',news:'اخبار',story:'استوری',support:'پشتیبانی',report:'گزارش',points:'امتیاز',moderation:'مدیریت',staff_role:'نقش مدیر',settings:'تنظیمات',post:'مطلب'};const root=$('archiveList');root.replaceChildren();for(const r of rows){const row=el('div',undefined,'comment');row.append(el('b',labels[r.kind]||r.kind),el('p',r.label),el('small',dateFormat.format(new Date(r.occurred_at))));root.append(row);}if(!rows.length)root.append(el('p','سابقه‌ای در این بازه وجود ندارد.','muted'));if(rows.length===200)root.append(el('p','۲۰۰ مورد آخر؛ برای مشاهده دقیق‌تر بازه را کوتاه کنید.','muted'));}
  $('archiveFrom').value=archiveToday();$('archiveTo').value=archiveToday();
  $('archiveForm').addEventListener('submit',e=>{e.preventDefault();run(loadArchive,$('archiveSearch'));});

  async function loadReportQueue(){
    await refreshSecurity();if(!staffAccess())return;const uid=user.id,role=staffRole;
    const reports=result(await db.from('reports').select('id,post_id,reason,status,created_at,posts(body)').eq('status','open').order('created_at',{ascending:true}).limit(50))||[];
    if(user?.id!==uid||staffRole!==role||!staffAccess()||mustVerify||recoveryPending)return;
    $('reportList').replaceChildren(el('p',reports.length.toLocaleString('fa-IR')+' گزارش باز در این صفحه','tagline'));
    for(const report of reports){
      const row=el('article',undefined,'comment');row.append(el('b','دلیل گزارش'),el('p',report.reason),el('p',report.posts?.body||'مطلب در دسترس نیست'));
      for(const [label,status] of [['بررسی شد','reviewed'],['رد گزارش','dismissed']]){
        row.append(button(label,async()=>{if(!confirm('وضعیت گزارش تغییر کند؟'))return;result(await db.from('reports').update({status}).eq('id',report.id).eq('status','open'));await loadReportQueue();}));
      }
      row.append(button('حذف مطلب متخلف',async()=>{if(!confirm('مطلب حذف شود؟ این اقدام در سوابق ثبت می‌شود.'))return;result(await db.from('posts').delete().eq('id',report.post_id));await loadReportQueue();if(!adminMode)await refresh();}));
      $('reportList').append(row);
    }
    if(!reports.length)$('reportList').append(el('p','گزارش باز وجود ندارد.'));
  }
  async function loadAuditQueue(){
    await refreshSecurity();if(!staffAccess())return;const uid=user.id,role=staffRole;
    const audit=result(await db.from('moderation_audit').select('id,action,target_id,previous_status,new_status,created_at').order('created_at',{ascending:false}).limit(50))||[];
    if(user?.id!==uid||staffRole!==role||!staffAccess()||mustVerify||recoveryPending)return;
    $('auditList').replaceChildren();
    for(const a of audit){const row=el('div',undefined,'comment');row.append(el('b',({'post_delete':'حذف مطلب','comment_delete':'حذف نظر','report_status':'تغییر وضعیت گزارش','suspend':'تعلیق حساب','unsuspend':'رفع تعلیق'})[a.action]||a.action),el('p',dateFormat.format(new Date(a.created_at))),el('p',a.target_id));if(a.new_status)row.append(el('p',a.previous_status+' ← '+a.new_status));$('auditList').append(row);}
    if(!audit.length)$('auditList').append(el('p','سابقه‌ای ثبت نشده است.'));
  }
  $('reloadReports').addEventListener('click',()=>run(loadReportQueue,$('reloadReports')));
  $('reloadAudit').addEventListener('click',()=>run(loadAuditQueue,$('reloadAudit')));

  $('postKind').addEventListener('change',()=>{$('pollOptionsWrap').hidden=$('postKind').value!=='poll';});
  $('savedBtn').addEventListener('click',()=>run(async()=>{if(!requireMember())return;savedOnly=true;sharedPost=null;await refresh();},$('savedBtn')));
  $('allFeedBtn').addEventListener('click',()=>run(async()=>{savedOnly=false;sharedPost=null;$('search').value='';$('feedTag').value='';$('feedCategory').value='';$('feedKind').value='';await refresh();},$('allFeedBtn')));
  async function namesFor(ids){
    if(!ids.length)return new Map();
    const rows=result(await db.from('profiles').select('id,display_name').in('id',[...new Set(ids)]))||[];
    return new Map(rows.map(x=>[x.id,x.display_name]));
  }
  async function loadWeekly(){
    if(!db)return;
    const rows=result(await db.from('weekly_ideas').select('id,body,category,likes_count,comments_count').order('likes_count',{ascending:false}).order('comments_count',{ascending:false}).order('created_at',{ascending:false}).limit(10))||[];
    $('weeklyList').replaceChildren();for(const p of rows){const a=el('article',undefined,'comment');a.append(el('p',p.body),el('p',(catNames[p.category]||'عمومی')+' • '+p.likes_count+' پسند • '+p.comments_count+' نظر'),button('مشاهده ایده',async()=>{sharedPost=p.id;savedOnly=false;$('search').value='';$('feedCategory').value='';$('feedKind').value='';$('feedTag').value='';if(location.hash==='#feedTitle')await refresh();else location.hash='feedTitle';}));$('weeklyList').append(a);}
    if(!rows.length)$('weeklyList').append(el('p','هنوز ایده‌ای برای این هفته ثبت نشده.'));
    const stats=result(await db.from('idea_participation').select('author_id,ideas_count,received_likes,received_comments').order('received_likes',{ascending:false}).limit(10))||[];
    const names=await namesFor(stats.map(x=>x.author_id));$('participationList').replaceChildren();
    for(const x of stats)$('participationList').append(el('p',(names.get(x.author_id)||'عضو')+' — '+x.ideas_count+' ایده، '+x.received_likes+' پسند، '+x.received_comments+' نظر دریافتی'));
  }
  $('weeklyBtn').addEventListener('click',()=>run(loadWeekly,$('weeklyBtn')));
  function clearMemberData(){
    resetVoice('dm');resetVoice('group');
    activePeer=null;activeGroup=null;savedOnly=false;
    for(const id of ['blockList','notificationList','memberResults','dmList','inboxList','groupList','groupMessages','groupMemberList','siteActivity','siteHealth','deletionQueue'])$(id).replaceChildren();
    for(const id of ['dmBody','groupBody','inviteUser','memberSearch','suspendUser','suspendReason','recoveryCode'])$(id).value='';
    $('allowMessages').checked=false;$('allowInvites').checked=false;$('dmForm').hidden=true;$('groupDetail').hidden=true;$('deletionCancel').hidden=true;$('deletionRequest').disabled=false;$('eraseAccount').hidden=true;$('eraseAccount').disabled=true;
    $('dmTarget').textContent='یک عضو را برای گفت‌وگو انتخاب کنید.';$('activeGroupTitle').textContent='';
  }
  async function loadMemberSettings(){
    if(!requireMember())return;const uid=user.id;
    const prefs=result(await db.from('account_preferences').select('allow_messages,allow_group_invites').eq('user_id',uid).maybeSingle());
    const deletion=result(await db.from('account_deletion_requests').select('user_id').eq('user_id',uid).maybeSingle());
    const blocks=result(await db.from('blocks').select('blocked_id').eq('user_id',uid))||[];
    const names=await namesFor(blocks.map(x=>x.blocked_id));if(user?.id!==uid)return;
    $('allowMessages').checked=!!prefs?.allow_messages;$('allowInvites').checked=!!prefs?.allow_group_invites;
    $('deletionCancel').hidden=!deletion;$('deletionRequest').disabled=!!deletion;$('eraseAccount').hidden=!deletion;$('eraseAccount').disabled=!config.enableDeletion||assurance!=='aal2';
    $('blockList').replaceChildren();for(const x of blocks){const r=el('div',undefined,'row-btns');r.append(el('span',names.get(x.blocked_id)||'عضو'),button('رفع مسدودی',async()=>{if(!requireMember())return;result(await db.from('blocks').delete().eq('user_id',user.id).eq('blocked_id',x.blocked_id));await loadMemberSettings();}));$('blockList').append(r);}
    await loadNotifications();
  }
  $('privacyForm').addEventListener('submit',e=>{e.preventDefault();run(async()=>{if(!requireMember())return;const values={allow_messages:$('allowMessages').checked,allow_group_invites:$('allowInvites').checked};const old=result(await db.from('account_preferences').select('user_id').eq('user_id',user.id).maybeSingle());result(await(old?db.from('account_preferences').update(values).eq('user_id',user.id):db.from('account_preferences').insert(values)));notice('تنظیمات ذخیره شد.');},$('savePrivacy'));});
  $('deletionRequest').addEventListener('click',()=>run(async()=>{if(!requireMember()||!confirm('درخواست حذف حساب برای بررسی ثبت شود؟ این درخواست هنوز حساب را حذف نمی‌کند.'))return;result(await db.from('account_deletion_requests').insert({user_id:user.id}));await loadMemberSettings();notice('درخواست حذف حساب ثبت شد.');},$('deletionRequest')));
  $('deletionCancel').addEventListener('click',()=>run(async()=>{if(!requireMember())return;result(await db.from('account_deletion_requests').delete().eq('user_id',user.id));await loadMemberSettings();notice('درخواست لغو شد.');},$('deletionCancel')));
  $('eraseAccount').addEventListener('click',()=>run(async()=>{
    if(!config.enableDeletion||!requireMember()||assurance!=='aal2')return;
    if(prompt('حذف قطعی و برگشت‌ناپذیر حساب و محتوای متعلق به شما. پس از تعیین تکلیف رسانه‌ها و گروه‌ها، برای تأیید عبارت DELETE را وارد کنید.')!=='DELETE')return;
    const session=result(await db.auth.getSession()).session;if(!session)return;
    const response=await fetch(config.url+'/functions/v1/azad-account-delete',{method:'POST',headers:{Authorization:'Bearer '+session.access_token,apikey:config.publishableKey,'Content-Type':'application/json'},body:JSON.stringify({confirmation:'DELETE'}),cache:'no-store',redirect:'error'});
    const answer=await response.json();if(!response.ok||answer.deleted!==true){notice(answer.error==='recent_mfa_required'?'ابتدا رمز دومرحله‌ای را دوباره تأیید کنید.':answer.error==='remove_owned_groups_and_media_first'?'ابتدا گروه‌ها و فایل‌های متعلق به حساب را حذف کنید.':'حذف حساب انجام نشد.');return;}
    await db.auth.signOut({scope:'local'});user=null;profile=null;clearSecurity();accountView();await refresh();notice('حساب حذف شد.');
  },$('eraseAccount')));
  async function loadNotifications(){
    if(!requireMember())return;const uid=user.id;const rows=result(await db.from('notifications').select('id,kind,ref_id,created_at,is_read').order('created_at',{ascending:false}).limit(50))||[];if(user?.id!==uid||mustVerify||recoveryPending)return;
    const labels={comment:'نظر جدید',like:'پسندیدن مطلب',follow:'دنبال‌کننده جدید',message:'پیام خصوصی',group_invite:'دعوت گروه',group_message:'پیام گروهی',support_reply:'پاسخ مدیریت',points:'تغییر امتیاز'};
    $('notificationList').replaceChildren();const unread=rows.filter(n=>!n.is_read).length;$('notificationList').append(el('p',unread.toLocaleString('fa-IR')+' اعلان خوانده‌نشده در ۵۰ اعلان اخیر','tagline'));for(const n of rows){const r=el('div',undefined,'comment');r.append(el('b',(n.is_read?'خوانده‌شده · ':'جدید · ')+(labels[n.kind]||'اعلان')),el('p',dateFormat.format(new Date(n.created_at))));if(n.kind==='support_reply')r.append(button('مشاهده پیام',async()=>{if(!requireMember())return;location.hash='supportSection';await openSupport(n.ref_id,false);}));if(!n.is_read)r.append(button('خوانده شد',async()=>{if(!requireMember())return;result(await db.from('notifications').update({is_read:true}).eq('id',n.id));await loadNotifications();}));$('notificationList').append(r);}if(!rows.length)$('notificationList').append(el('p','اعلانی ثبت نشده.'));
  }
  $('notifyRefresh').addEventListener('click',()=>run(loadNotifications,$('notifyRefresh')));
  $('memberSearchForm').addEventListener('submit',e=>{e.preventDefault();run(async()=>{if(!requireMember())return;const uid=user.id,term=$('memberSearch').value.trim().replace(/[%_]/g,'');if(!term)return;
    const rows=result(await db.from('profiles').select('id,display_name').ilike('display_name','%'+term+'%').neq('id',uid).limit(20))||[];if(user?.id!==uid)return;$('memberResults').replaceChildren();
    for(const p of rows){const r=el('div',undefined,'comment');r.append(el('b',p.display_name),el('p',p.id),button('گفت‌وگو',async()=>{if(!requireMember())return;resetVoice('dm');$('dmBody').value='';$('dmList').replaceChildren();activePeer=p;$('dmTarget').textContent=p.display_name;$('dmForm').hidden=false;await loadDM();}),button('مسدود کردن',async()=>{if(!requireMember()||!confirm('دریافت و ارسال پیام خصوصی و دعوت گروه بین شما بسته شود؟'))return;result(await db.from('blocks').insert({blocked_id:p.id}));await loadMemberSettings();notice('کاربر مسدود شد.');}));$('memberResults').append(r);}
  },$('memberSearchBtn'));});
  async function loadDM(){
    if(!requireMember()||!activePeer)return;const uid=user.id,peer=activePeer.id;
    const rows=result(await db.from('direct_messages').select('id,sender_id,recipient_id,body,created_at,read_at,message_media(object_path,mime_type,bytes)').or('and(sender_id.eq.'+uid+',recipient_id.eq.'+peer+'),and(sender_id.eq.'+peer+',recipient_id.eq.'+uid+')').order('created_at',{ascending:false}).limit(50))||[];
    if(user?.id!==uid||activePeer?.id!==peer||mustVerify||recoveryPending)return;const dmRoot=$('dmList'),dmBottom=dmRoot.scrollHeight-dmRoot.scrollTop-dmRoot.clientHeight<48,dmTop=dmRoot.scrollTop;dmRoot.replaceChildren();
    for(const m of rows.reverse()){const mine=m.sender_id===uid;const r=el('div',undefined,'message-row'+(mine?' mine':''));r.append(el('p',m.body),el('small',dateFormat.format(new Date(m.created_at))+(mine?(m.read_at?' • خوانده شد':' • ارسال شد'):'')));renderChatMedia(r,m.message_media);if(mine)r.append(button('حذف پیام',async()=>{if(!requireMember()||!confirm('پیام حذف شود؟'))return;result(await db.from('direct_messages').delete().eq('id',m.id));if(config.enableMedia)try{await mediaCall(m.id,null,'cleanup','direct');}catch{}await loadDM();}));$('dmList').append(r);}
    if(!rows.length)dmRoot.append(el('p','هنوز پیامی در این گفت‌وگو ثبت نشده.','muted'));dmRoot.scrollTop=dmBottom?dmRoot.scrollHeight:dmTop;
    result(await db.from('direct_messages').update({read_at:new Date().toISOString()}).eq('recipient_id',uid).eq('sender_id',peer).is('read_at',null));
  }
  $('dmRefresh').addEventListener('click',()=>run(loadDM,$('dmRefresh')));
  $('dmForm').addEventListener('submit',e=>{e.preventDefault();run(async()=>{if(!requireMember()||!activePeer)return;await sendChat('dm','direct','direct_messages',{recipient_id:activePeer.id});await loadDM();},$('dmSend'));});
  $('inboxRefresh').addEventListener('click',()=>run(async()=>{if(!requireMember())return;const uid=user.id;const rows=result(await db.from('direct_messages').select('sender_id,recipient_id,created_at').order('created_at',{ascending:false}).limit(100))||[];
    const peers=[...new Set(rows.map(m=>m.sender_id===uid?m.recipient_id:m.sender_id))];const names=await namesFor(peers);if(user?.id!==uid)return;$('inboxList').replaceChildren();for(const id of peers)$('inboxList').append(button(names.get(id)||'عضو',async()=>{if(!requireMember())return;resetVoice('dm');$('dmBody').value='';$('dmList').replaceChildren();activePeer={id,display_name:names.get(id)||'عضو'};$('dmTarget').textContent=activePeer.display_name;$('dmForm').hidden=false;await loadDM();}));
  },$('inboxRefresh')));
  async function loadGroups(){
    if(!requireMember())return;const uid=user.id;const rows=result(await db.from('chat_groups').select('id,title,owner_id').order('created_at',{ascending:false}).limit(50))||[];
    const memberships=result(await db.from('group_members').select('group_id,accepted').eq('user_id',uid))||[];if(user?.id!==uid)return;const status=new Map(memberships.map(m=>[m.group_id,m.accepted]));
    $('groupList').replaceChildren();for(const g of rows){const r=el('div',undefined,'comment');r.append(el('b',g.title));if(g.owner_id===uid||status.get(g.id))r.append(button('ورود به گروه',async()=>{if(!requireMember())return;resetVoice('group');$('groupBody').value='';$('groupMessages').replaceChildren();$('groupDetail').hidden=true;activeGroup=g;await loadGroupChat();}));else r.append(button('پذیرش دعوت',async()=>{if(!requireMember())return;result(await db.from('group_members').update({accepted:true}).eq('group_id',g.id).eq('user_id',user.id));await loadGroups();}));
      if(g.owner_id===uid)r.append(button('حذف گروه',async()=>{if(!requireMember()||!confirm('گروه و همه پیام‌های آن برای اعضا حذف شوند؟ این اقدام برگشت‌ناپذیر است.'))return;result(await db.from('chat_groups').delete().eq('id',g.id).eq('owner_id',user.id));if(activeGroup?.id===g.id){activeGroup=null;$('groupDetail').hidden=true;$('groupMessages').replaceChildren();}await loadGroups();}));
      if(g.owner_id!==uid)r.append(button(status.get(g.id)?'خروج از گروه':'رد دعوت',async()=>{if(!requireMember()||!confirm('عضویت یا دعوت حذف شود؟'))return;result(await db.from('group_members').delete().eq('group_id',g.id).eq('user_id',user.id));if(activeGroup?.id===g.id){activeGroup=null;$('groupDetail').hidden=true;$('groupMessages').replaceChildren();}await loadGroups();}));
      $('groupList').append(r);}
  }
  $('groupRefresh').addEventListener('click',()=>run(loadGroups,$('groupRefresh')));
  $('groupCreateForm').addEventListener('submit',e=>{e.preventDefault();run(async()=>{if(!requireMember())return;const title=$('groupTitle').value.trim();if(title.length<2)return;result(await db.from('chat_groups').insert({title}));$('groupTitle').value='';await loadGroups();},$('groupCreate'));});
  async function loadGroupChat(){
    if(!requireMember()||!activeGroup)return;const uid=user.id,g=activeGroup;const owner=g.owner_id===uid;
    const membership=owner?true:result(await db.from('group_members').select('accepted').eq('group_id',g.id).eq('user_id',uid).maybeSingle())?.accepted;
    if(user?.id!==uid||activeGroup?.id!==g.id)return;
    if(!membership){$('groupDetail').hidden=true;$('groupMessages').replaceChildren();activeGroup=null;return;}
    const rows=result(await db.from('group_messages').select('id,sender_id,body,created_at,message_media(object_path,mime_type,bytes)').eq('group_id',g.id).order('created_at',{ascending:false}).limit(50))||[];
    const members=owner?(result(await db.from('group_members').select('user_id,accepted').eq('group_id',g.id))||[]):[];
    const names=await namesFor([...rows.map(x=>x.sender_id),...members.map(x=>x.user_id)]);
    if(user?.id!==uid||activeGroup?.id!==g.id||mustVerify||recoveryPending)return;$('groupDetail').hidden=false;$('activeGroupTitle').textContent=g.title;$('groupInviteForm').hidden=!owner;
    const groupRoot=$('groupMessages'),groupBottom=groupRoot.scrollHeight-groupRoot.scrollTop-groupRoot.clientHeight<48,groupTop=groupRoot.scrollTop;groupRoot.replaceChildren();$('groupMemberList').replaceChildren();
    for(const m of members){const r=el('div',undefined,'comment');r.append(el('span',(names.get(m.user_id)||'عضو')+(m.accepted?' • عضو':' • دعوت شده')),button('حذف عضویت',async()=>{if(!requireMember()||!confirm('عضویت کاربر حذف شود؟'))return;result(await db.from('group_members').delete().eq('group_id',g.id).eq('user_id',m.user_id));await loadGroupChat();}));$('groupMemberList').append(r);}
    for(const m of rows.reverse()){const r=el('div',undefined,'message-row'+(m.sender_id===uid?' mine':''));r.append(el('b',names.get(m.sender_id)||'عضو'),el('p',m.body),el('small',dateFormat.format(new Date(m.created_at))));renderChatMedia(r,m.message_media);if(m.sender_id===uid||owner)r.append(button('حذف',async()=>{if(!requireMember()||!confirm('پیام حذف شود؟'))return;result(await db.from('group_messages').delete().eq('id',m.id).eq('group_id',g.id));if(config.enableMedia&&m.sender_id===uid)try{await mediaCall(m.id,null,'cleanup','group');}catch{}await loadGroupChat();}));$('groupMessages').append(r);}
    if(!rows.length)groupRoot.append(el('p','هنوز پیامی در این گروه ثبت نشده.','muted'));groupRoot.scrollTop=groupBottom?groupRoot.scrollHeight:groupTop;
    const marker=result(await db.from('group_read_markers').select('group_id').eq('group_id',g.id).eq('user_id',uid).maybeSingle());result(await(marker?db.from('group_read_markers').update({read_at:new Date().toISOString()}).eq('group_id',g.id).eq('user_id',uid):db.from('group_read_markers').insert({group_id:g.id})));
  }
  $('groupChatRefresh').addEventListener('click',()=>run(loadGroupChat,$('groupChatRefresh')));
  $('groupInviteForm').addEventListener('submit',e=>{e.preventDefault();run(async()=>{if(!requireMember()||!activeGroup)return;const target=$('inviteUser').value.trim();if(!uuidOk(target))return notice('شناسه معتبر وارد کنید.');result(await db.from('group_members').insert({group_id:activeGroup.id,user_id:target}));$('inviteUser').value='';await loadGroupChat();},$('groupInvite'));});
  $('groupSendForm').addEventListener('submit',e=>{e.preventDefault();run(async()=>{if(!requireMember()||!activeGroup)return;await sendChat('group','group','group_messages',{group_id:activeGroup.id});await loadGroupChat();},$('groupSend'));});
  async function loadAdminExtras(){
    if(!user||staffRole!=='admin'||!staffAccess()||mustVerify||recoveryPending)return;const uid=user.id;
    await loadSiteHealth();
    if(user?.id!==uid||staffRole!=='admin'||!staffAccess()||mustVerify||recoveryPending)return;
    const stats=result(await db.from('site_activity').select('*').maybeSingle());if(user?.id!==uid||staffRole!=='admin'||!staffAccess()||mustVerify||recoveryPending)return;$('siteActivity').replaceChildren();
    if(stats)for(const [k,label] of Object.entries({profiles_count:'تعداد اعضا',posts_count:'تعداد مطالب',comments_count:'تعداد نظرها',posts_last_week:'مطالب هفته',open_reports:'گزارش باز'}))$('siteActivity').append(el('p',label+': '+stats[k]));
    if(!adminPageAllowed('deletions'))return;
    const requests=result(await db.from('account_deletion_requests').select('user_id,created_at').order('created_at').limit(50))||[];if(user?.id!==uid||staffRole!=='admin'||!staffAccess()||mustVerify||recoveryPending)return;$('deletionQueue').replaceChildren();
    if(!requests.length)$('deletionQueue').append(el('p','درخواست حذف حساب در صف نیست.','muted'));
    for(const r of requests)$('deletionQueue').append(el('p',r.user_id+' — '+dateFormat.format(new Date(r.created_at))+' — نیازمند بررسی و حذف امن سرور'));
  }
  $('suspendForm').addEventListener('submit',e=>{e.preventDefault();run(async()=>{if(staffRole!=='admin'||!staffAccess())return;const uid=$('suspendUser').value.trim(),days=Number($('suspendDays').value),reason=$('suspendReason').value.trim();if(!uuidOk(uid)||!Number.isInteger(days)||days<1||days>90||reason.length<5||uid===user.id)return notice('اطلاعات تعلیق معتبر نیست.');if(!confirm('حساب کاربر موقتاً از ارسال محتوا محروم شود؟'))return;const values={until_at:new Date(Date.now()+days*86400000).toISOString(),reason};const old=result(await db.from('suspensions').select('user_id').eq('user_id',uid).maybeSingle());result(await(old?db.from('suspensions').update(values).eq('user_id',uid):db.from('suspensions').insert({user_id:uid,...values})));await loadAuditQueue();notice('تعلیق ثبت شد.');},$('suspendBtn'));});
  $('unsuspendBtn').addEventListener('click',()=>run(async()=>{if(staffRole!=='admin'||!staffAccess())return;const uid=$('suspendUser').value.trim();if(!uuidOk(uid)||!confirm('تعلیق لغو شود؟'))return;result(await db.from('suspensions').delete().eq('user_id',uid));await loadAuditQueue();notice('تعلیق لغو شد.');},$('unsuspendBtn')));
  $('resetRequest').addEventListener('click',()=>authOperation(async()=>{if(!publicAccounts)return;const email=validEmail();if(!email)return notice('ایمیل معتبر وارد کنید.');result(await db.auth.resetPasswordForEmail(email,captchaOptions()));$('confirmEmailForm').hidden=true;$('resendEmailBtn').hidden=true;$('confirmEmailCode').value='';$('recoveryForm').hidden=false;notice('اگر حساب موجود باشد، کد بازیابی ارسال می‌شود.');}));
  $('recoveryForm').addEventListener('submit',e=>{e.preventDefault();authOperation(async()=>{
    if(!publicAccounts)return;const email=validEmail(),token=$('recoveryCode').value.trim();if(!email||!validOtp(token))return notice('ایمیل و کد شش‌رقمی وارد کنید.');
    beginTemporaryMemberAuth();
    try{
      result(await db.auth.verifyOtp({email,token,type:'recovery'}));
      try{user=await checkedUser();recoveryPending=true;profile=null;staffRole=null;await refreshSecurity();$('recoveryForm').hidden=true;notice(mustVerify?'برای بازیابی، رمزساز موجود را تأیید کنید.':'رمز جدید خود را تعیین کنید.');}
      catch(e){await db.auth.signOut({scope:'local'});user=null;profile=null;clearSecurity();accountView();throw e;}
    }finally{$('recoveryCode').value='';}
  });});
  const mediaTypes=new Set(['image/jpeg','image/png','image/webp','video/mp4','audio/mpeg','audio/mp4','audio/ogg','application/pdf']);
  function validateSelection(input,allowed){const files=Array.from(input.files||[]);if(files.length&&(!config.enableMedia||files.length>4||files.some(f=>f.size<1||f.size>20*1024*1024||!allowed.has(f.type)))){input.value='';notice('حداکثر چهار فایل مجاز، هر فایل تا ۲۰ مگابایت؛ ارسال رسانه باید فعال باشد.');return false;}return true;}
  const mediaLabel=t=>t.startsWith('image/')?'تصویر':t.startsWith('video/')?'فیلم':t.startsWith('audio/')?'صدا':'PDF';
  async function mediaCall(postId,file,action,kind='post'){
    if(!config.enableMedia||!requireMember()||!uuidOk(postId))throw Error('media gated');
    const session=result(await db.auth.getSession()).session;if(!session)throw Error('no session');
    const r=await fetch(config.url+'/functions/v1/azad-media',{method:'POST',headers:{Authorization:'Bearer '+session.access_token,apikey:config.publishableKey,'Content-Type':file?file.type:'application/json','X-Post-ID':postId,'X-Action':action,'X-Media-Kind':kind},body:file||'{}',cache:'no-store',redirect:'error'});if(!r.ok)throw Error('upload unavailable');return r.json();
  }
  async function uploadMedia(postId,file){return mediaCall(postId,file,'upload');}
  $('mediaFiles').disabled=!config.enableMedia;$('mediaFiles').addEventListener('change',()=>validateSelection($('mediaFiles'),mediaTypes));if(config.enableMedia)$('mediaHelp').textContent='پیوست‌ها عمومی‌اند؛ قبل از انتشار اسکن می‌شوند. فایل حساس ارسال نکنید.';

  const voiceState={dm:{},group:{}};
  const chatMediaTypes=new Set([...mediaTypes,'audio/webm']);
  function resetVoice(prefix){const st=voiceState[prefix];st.cancelled=true;if(st.recorder&&st.recorder.state!=='inactive')st.recorder.stop();st.stream?.getTracks().forEach(t=>t.stop());clearTimeout(st.timer);voiceState[prefix]={};$(prefix+'Files').value='';$(prefix+'Record').disabled=!config.enableMedia||!navigator.mediaDevices||!window.MediaRecorder;$(prefix+'Stop').disabled=true;$(prefix+'Discard').hidden=true;$(prefix+'AudioStatus').textContent=config.enableMedia?'آماده ارسال پیوست یا پیام صوتی.':'ارسال فایل و صدا پس از راه‌اندازی اسکن امنیتی فعال می‌شود.';}
  for(const prefix of ['dm','group']){
    $(prefix+'Files').disabled=!config.enableMedia;
    $(prefix+'Files').addEventListener('change',()=>validateSelection($(prefix+'Files'),chatMediaTypes));
    resetVoice(prefix);
    $(prefix+'Record').addEventListener('click',()=>run(async()=>{
      if(!config.enableMedia||!requireMember()||!navigator.mediaDevices||!window.MediaRecorder||voiceState[prefix].recorder?.state==='recording')return;
      resetVoice(prefix);const uid=user.id,peer=prefix==='dm'?activePeer?.id:activeGroup?.id;if(!peer)return;
      const stream=await navigator.mediaDevices.getUserMedia({audio:true});
      if(user?.id!==uid||(prefix==='dm'?activePeer?.id:activeGroup?.id)!==peer){stream.getTracks().forEach(t=>t.stop());return;}
      const type=['audio/webm','audio/ogg','audio/mp4'].find(t=>MediaRecorder.isTypeSupported(t));
      if(!type){stream.getTracks().forEach(t=>t.stop());return notice('ضبط صوتی در این مرورگر پشتیبانی نمی‌شود.');}
      const st={stream,chunks:[],bytes:0,cancelled:false,uid,peer};voiceState[prefix]=st;
      try{st.recorder=new MediaRecorder(stream,{mimeType:type});}catch(e){stream.getTracks().forEach(t=>t.stop());throw e;}
      st.recorder.ondataavailable=e=>{if(!e.data.size)return;st.bytes+=e.data.size;if(st.bytes>20*1024*1024){st.cancelled=true;if(st.recorder.state!=='inactive')st.recorder.stop();return;}st.chunks.push(e.data);};
      st.recorder.onstop=()=>{clearTimeout(st.timer);stream.getTracks().forEach(t=>t.stop());if(voiceState[prefix]!==st)return;$(prefix+'Stop').disabled=true;$(prefix+'Record').disabled=false;if(st.cancelled||!st.bytes){resetVoice(prefix);return;}st.file=new File(st.chunks,'voice.'+type.split('/')[1],{type});st.chunks=[];$(prefix+'Discard').hidden=false;$(prefix+'AudioStatus').textContent='پیام صوتی آماده است؛ با زدن ارسال، منتشر می‌شود.';};
      st.recorder.onerror=()=>resetVoice(prefix);
      st.recorder.start(500);st.timer=setTimeout(()=>{if(st.recorder.state!=='inactive')st.recorder.stop();},120000);
      $(prefix+'Record').disabled=true;$(prefix+'Stop').disabled=false;$(prefix+'AudioStatus').textContent='در حال ضبط — حداکثر دو دقیقه.';
    }).finally(()=>{$(prefix+'Record').disabled=!config.enableMedia||!navigator.mediaDevices||!window.MediaRecorder||voiceState[prefix].recorder?.state==='recording';}));
    $(prefix+'Stop').addEventListener('click',()=>{const r=voiceState[prefix].recorder;if(r&&r.state!=='inactive')r.stop();});
    $(prefix+'Discard').addEventListener('click',()=>resetVoice(prefix));
  }
  async function sendChat(prefix,kind,table,fields){
    const body=$(prefix+'Body').value.trim(),st=voiceState[prefix],files=Array.from($(prefix+'Files').files||[]);
    if(st.recorder&&st.recorder.state!=='inactive')return notice('ابتدا ضبط را متوقف کنید.');
    if(st.file){if(st.uid!==user?.id||st.peer!==Object.values(fields)[0]){resetVoice(prefix);return notice('مخاطب تغییر کرده است؛ ضبط قبلی حذف شد.');}files.push(st.file);}
    if(!body&&!files.length)return;
    if(files.length&&(!config.enableMedia||files.length>4||files.some(f=>!chatMediaTypes.has(f.type)||f.size<1||f.size>20*1024*1024)))return notice('نوع، تعداد یا حجم پیوست مجاز نیست.');
    if(files.length&&!confirm('پیوست‌ها برای اسکن امنیتی به سرویس اسکن مورد تأیید سایت ارسال و سپس در گفت‌وگو قرار می‌گیرند. ادامه می‌دهید؟'))return;
    const sender=user?.id,target=Object.values(fields)[0];
    const m=result(await db.from(table).insert({...fields,body:body||'پیوست'}).select('id').single());
    let failed=0;for(const f of files){if(user?.id!==sender||(prefix==='dm'?activePeer?.id:activeGroup?.id)!==target)break;try{await mediaCall(m.id,f,'upload',kind);}catch{failed++;}}
    if(user?.id!==sender||(prefix==='dm'?activePeer?.id:activeGroup?.id)!==target)return;
    $(prefix+'Body').value='';resetVoice(prefix);notice(failed?'پیام ثبت شد؛ '+failed+' پیوست ارسال نشد.':'پیام ارسال شد.');
  }
  function renderChatMedia(root,items){for(const m of items||[]){root.append(button('نمایش پیوست '+mediaLabel(m.mime_type),async()=>{
    if(!requireMember())return;const r=result(await db.storage.from('azad-chat-media').createSignedUrl(m.object_path,120));const url=new URL(r.signedUrl,config.url);if(url.origin!==config.url)throw Error('invalid origin');
    const target=el('div',undefined,'comment');if(m.mime_type.startsWith('image/')){const im=el('img');im.alt='پیوست پیام';im.src=url.href;im.style.maxWidth='100%';target.append(im);}else if(m.mime_type.startsWith('audio/')||m.mime_type.startsWith('video/')){const player=el(m.mime_type.startsWith('audio/')?'audio':'video');player.src=url.href;player.controls=true;player.preload='metadata';player.style.maxWidth='100%';target.append(player);}else{const a=el('a','باز کردن PDF');a.href=url.href;a.target='_blank';a.rel='noopener noreferrer';target.append(a);}root.append(target);
  }));}}
  let chatBusy=false;
  setInterval(async()=>{if(document.visibilityState!=='visible'||!profile||mustVerify||chatBusy||recoveryPending)return;chatBusy=true;try{
    if(activePeer&&!$('dmForm').hidden&&!$('dmList').querySelector('audio,video,img'))await loadDM();
    if(activeGroup&&!$('groupDetail').hidden&&!$('groupMessages').querySelector('audio,video,img'))await loadGroupChat();
  }catch(e){reportHealthError('messages',e);}finally{chatBusy=false;}},5000);


  async function revokeLocalPush(){if(!pushSupported())return;try{const registration=await navigator.serviceWorker.getRegistration(),sub=await registration?.pushManager.getSubscription();if(!sub)return;try{if(user&&!mustVerify&&!recoveryPending)await db.from('push_subscriptions').delete().eq('endpoint',sub.endpoint);}finally{await sub.unsubscribe();}}catch{notice('لغو اعلان دستگاه نیازمند بررسی است.');}}
  function pushSupported(){return 'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window;}
  function vapidBytes(v){const padded=v.replace(/-/g,'+').replace(/_/g,'/').padEnd(Math.ceil(v.length/4)*4,'=');return Uint8Array.from(atob(padded),c=>c.charCodeAt(0));}
  $('pushEnable').disabled=!config.enablePush||!pushSupported()||!config.vapidPublic;
  $('pushDisable').disabled=!pushSupported();
  $('pushEnable').addEventListener('click',()=>run(async()=>{
    if(!config.enablePush||!requireMember()||!pushSupported()||!config.vapidPublic)return;
    const permission=await Notification.requestPermission();if(permission!=='granted')return notice('اجازه اعلان صادر نشد.');
    const registration=await navigator.serviceWorker.ready;
    let sub=await registration.pushManager.getSubscription();
    if(!sub)sub=await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:vapidBytes(config.vapidPublic)});
    const data=sub.toJSON();if(!data.keys?.p256dh||!data.keys?.auth)throw Error('invalid subscription');
    try{const old=result(await db.from('push_subscriptions').select('id').eq('endpoint',sub.endpoint).maybeSingle());
      if(!old)result(await db.from('push_subscriptions').insert({endpoint:sub.endpoint,p256dh:data.keys.p256dh,auth_secret:data.keys.auth}));}
    catch(e){await sub.unsubscribe().catch(()=>{});throw e;}
    $('pushStatus').textContent='اعلان‌های عمومی این دستگاه فعال شدند؛ هیچ متن پیام خصوصی در اعلان نمایش داده نمی‌شود.';
  },$('pushEnable')));
  $('pushDisable').addEventListener('click',()=>run(async()=>{
    if(!pushSupported())return;const registration=await navigator.serviceWorker.getRegistration();
    const sub=await registration?.pushManager.getSubscription();if(sub){
      if(user&&profile&&!mustVerify&&!recoveryPending)result(await db.from('push_subscriptions').delete().eq('endpoint',sub.endpoint));
      await sub.unsubscribe();}
    $('pushStatus').textContent='اعلان این دستگاه لغو شد.';
  },$('pushDisable')));


  async function loadSiteHealth(){
    if(!user||staffRole!=='admin'||!staffAccess()||recoveryPending)return;
    const uid=user.id,start=performance.now();const row=result(await db.from('site_health').select('summary').maybeSingle());
    if(user?.id!==uid||staffRole!=='admin'||!staffAccess())return;
    const summary=row?.summary;const root=$('siteHealth');root.replaceChildren();
    if(!summary){root.append(el('p','دسترسی به مرکز سلامت تأیید نشد.'));return;}
    const items=[['اتصال پایگاه داده','برقرار'],['زمان پاسخ این درخواست',Math.round(performance.now()-start)+' میلی‌ثانیه'],['جداول دارای RLS',summary.rls_tables+' از '+summary.public_tables],['فضاهای رسانه خصوصی',summary.private_media_buckets],['اعلان‌های در صف',summary.pending_push],['خطاهای ثبت‌شده ۲۴ ساعت',summary.recent_errors],['بازیابی نسخه پشتیبان',summary.backup_verified?'تأیید شده':'هنوز تأیید نشده']];
    for(const [label,value] of items)root.append(el('p',label+': '+value));
    for(const [area,count] of Object.entries(summary.error_counts||{}))root.append(el('p',({feed:'فید',account:'حساب',messages:'پیام‌رسان',media:'رسانه',notifications:'اعلان',other:'سایر'})[area]+': '+count));
    root.append(el('small','بررسی: '+dateFormat.format(new Date(summary.checked_at))));
  }
  $('healthRefresh').addEventListener('click',()=>run(loadSiteHealth,$('healthRefresh')));
  let lastHealthEvent=0;
  function reportHealthError(area,error){
    if(!db||!user||!profile||mustVerify||recoveryPending||Date.now()-lastHealthEvent<60000)return;
    lastHealthEvent=Date.now();const errorClass=error instanceof TypeError?'network':error?.status>=500?'unavailable':'request';
    db.from('health_events').insert({area,error_class:errorClass}).then(()=>{},()=>{});
  }

  let notificationsBusy=false;
  setInterval(async()=>{if(document.visibilityState!=='visible'||!profile||mustVerify||notificationsBusy)return;notificationsBusy=true;try{await loadNotifications();}catch(e){reportHealthError('notifications',e);}finally{notificationsBusy=false;}},30000);
  let installPrompt=null;
  const standalone=()=>window.matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
  function updateInstallState(){if(standalone()){$('installApp').hidden=true;$('installHelp').textContent='برنامه روی این دستگاه نصب شده است.';}else{$('installApp').hidden=!installPrompt;$('installHelp').textContent=installPrompt?'برای نصب آزاد اندیشان روی دستگاه، دکمه زیر را بزنید.':'از راهنمای نصب زیر استفاده کنید.';}}
  updateInstallState();
  window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;updateInstallState();});
  $('installApp').addEventListener('click',()=>run(async()=>{if(!installPrompt)return;const promptEvent=installPrompt;installPrompt=null;$('installApp').hidden=true;await promptEvent.prompt();const choice=await promptEvent.userChoice;$('installHelp').textContent=choice.outcome==='accepted'?'درخواست نصب پذیرفته شد.':'از منوی مرورگر هم می‌توانید برنامه را نصب کنید.';},$('installApp')));
  window.addEventListener('appinstalled',()=>{installPrompt=null;$('installApp').hidden=true;$('installHelp').textContent='برنامه نصب شد.';});
  window.matchMedia('(display-mode: standalone)').addEventListener?.('change',updateInstallState);
  if('serviceWorker' in navigator&&window.isSecureContext)navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'}).catch(()=>{});
  // Retry safe read requests only. Writes, authentication and uploads are never replayed.
  async function reliableReadFetch(input,init={}){
    const url=new URL(typeof input==='string'||input instanceof URL?String(input):input.url,config.url);
    const method=(init.method||input?.method||'GET').toUpperCase();
    const read=['GET','HEAD'].includes(method);
    const rest=url.pathname.startsWith('/rest/v1/');
    const auth=url.pathname.startsWith('/auth/v1/');
    if(url.origin!==config.url||(!rest&&!auth))return fetch(input,init);
    const signal=init.signal||input?.signal, attempts=rest&&read?2:1;
    for(let attempt=0;attempt<attempts;attempt++){
      if(signal?.aborted)throw signal.reason||new DOMException('Aborted','AbortError');
      const ctrl=new AbortController(),abort=()=>ctrl.abort(signal.reason);signal?.addEventListener('abort',abort,{once:true});
      const timer=setTimeout(()=>ctrl.abort(),attempts===1?15000:6000);
      try{
        const response=await fetch(input,{...init,cache:'no-store',signal:ctrl.signal});
        if(attempt+1===attempts||![408,502,503,504].includes(response.status)){
          // Keep the deadline through the JSON body, including a stalled download.
          if(response.body)await response.clone().arrayBuffer();
          return response
        }
        try{await response.body?.cancel();}catch{}
      }catch(err){if(signal?.aborted||attempt+1===attempts)throw err;}
      finally{clearTimeout(timer);signal?.removeEventListener('abort',abort);}
      await new Promise(resolve=>setTimeout(resolve,350));
    }
  }
  let sdkAttempt=0,bootBusy=false;
  function publicRouteNeedsDb(){return adminMode||retainMemberAuth||!['home','install','about'].includes(document.body.dataset.view);}
  function showStaticPublicPage(){if(adminMode)return;notice('مطالب عمومی را مشاهده می‌کنید.');$('status').classList.add('status-quiet');$('connectionRetry').hidden=true;void loadStaticSiteSettings();}
  async function loadSdk(){
    const suffix=sdkAttempt++?'?retry='+sdkAttempt:'';
    let timer;try{return await Promise.race([import('./vendor/supabase-2.120.0.js'+suffix),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('SDK timeout')),5500);})]);}finally{clearTimeout(timer);}
  }
  async function boot(){
    if(bootBusy||db)return;bootBusy=true;$('connectionRetry').hidden=true;
    try{
      accountView();updateView();
      if(!publicRouteNeedsDb()){showStaticPublicPage();return;}
      if(!adminMode){notice('در حال اتصال…');$('status').classList.remove('status-quiet');}
      if(!config.enableAccounts){$('loginBtn').disabled=true;$('signupBtn').disabled=true;}
      if(location.hash.includes('access_token=')||location.hash.includes('refresh_token='))history.replaceState(null,'',location.pathname+location.search);
      if(!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(config.url)||!config.publishableKey.startsWith('sb_publishable_'))throw Error('invalid configuration');
      let sdk;try{sdk=await loadSdk();}catch{notice('در حال تلاش دوباره برای اتصال…');sdk=await loadSdk();}
      db=sdk.createClient(config.url,config.publishableKey,{global:{fetch:reliableReadFetch},auth:{persistSession:publicAccounts,storageKey:adminMode?'azad-admin-auth':memberAuthKey,...(publicAccounts?{storage:memberAuthStorage}:{}),autoRefreshToken:true,detectSessionInUrl:false}});
      db.auth.onAuthStateChange((event)=>{if(event==='SIGNED_OUT'&&user){user=null;profile=null;clearSecurity();accountView();if(!adminMode)setTimeout(loadPublicRoute,0);}});
      if(publicAccounts&&retainMemberAuth){
        const restored=result(await db.auth.getSession()).session;
        if(restored){
          user=await checkedUser();
          await refreshSecurity();
          if(!mustVerify)await loadProfile();
        }else beginTemporaryMemberAuth();
      }
      authButtons();if(loginAllowed)setupCaptcha();void loadSiteSettings().catch(()=>{});
      if(adminMode)notice('ورود مدیریت آماده است؛ دسترسی پنل مستلزم نقش مدیریتی مجاز است.');
      else{notice('مطالب عمومی را مشاهده می‌کنید.');$('status').classList.add('status-quiet');loadPublicRoute();}
    }catch{try{db?.auth.stopAutoRefresh?.();}catch{}db=null;user=null;profile=null;clearSecurity();accountView();authButtons();notice('اتصال به سرور برقرار نشد. بدون تازه‌سازی صفحه، دوباره تلاش کنید.');$('connectionRetry').hidden=false;}
    finally{bootBusy=false;}
  }
  function retryConnection(){
    if(!db){void boot();return}
    if(!adminMode&&!bootBusy){
      $('status').classList.add('status-quiet');
      loadPublicRoute()
    }
  }
  $('connectionRetry').addEventListener('click',retryConnection);
  window.addEventListener('online',()=>{if(publicRouteNeedsDb()&&(!db||!$('connectionRetry').hidden))retryConnection();});
  boot();
  document.getElementById('slowStartup')?.remove();
})();
