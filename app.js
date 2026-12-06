'use strict';
(() => {
  // Public client configuration only. Never put a secret/service_role key here.
  const config = Object.freeze({url:'https://ouqojodxcipwfmdywmsb.supabase.co', publishableKey:"sb_publishable_Ne_99-zqSB9ln1k3XRfbvA_WyxZPhKK", enableAccounts:false});
  const $ = id => document.getElementById(id);
  const el = (tag, text, cls) => {const node=document.createElement(tag); if(text!==undefined) node.textContent=text; if(cls) node.className=cls; return node;};
  let db=null, user=null, profile=null, offset=0, generation=0, busy=false;
  let staffRole=null, assurance=null, pendingFactor=null, mustVerify=false;
  const pageSize=20;
  const dateFormat=new Intl.DateTimeFormat('fa-IR-u-ca-persian',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Tehran'});
  function tick(){ $('clock').textContent=new Intl.DateTimeFormat('fa-IR',{timeZone:'Asia/Tehran',timeStyle:'medium'}).format(new Date()); $('jDate').textContent=dateFormat.format(new Date()); }
  tick(); setInterval(tick,1000);
  function menu(open){$('drawer').classList.toggle('open',open);$('overlay').classList.toggle('show',open);$('menuBtn').setAttribute('aria-expanded',String(open));$('drawer').setAttribute('aria-hidden',String(!open));}
  $('menuBtn').addEventListener('click',()=>menu(!$('drawer').classList.contains('open')));
  $('closeBtn').addEventListener('click',()=>menu(false)); $('overlay').addEventListener('click',()=>menu(false));
  document.addEventListener('keydown',e=>{if(e.key==='Escape')menu(false);});
  $('drawer').querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>menu(false)));
  function notice(t){$('status').textContent=t;}
  function result(r){if(r.error) throw r.error;return r.data;}
  function button(label, fn){const b=el('button',label,'btn btn-ghost');b.type='button';b.addEventListener('click',()=>run(fn,b));return b;}
  async function run(fn, btn){if(btn)btn.disabled=true;try{await fn();}catch(e){notice(e && e.code==='23505'?'این مورد قبلاً ثبت شده.':e && e.code==='P0001'?'تعداد عملیات زیاد است؛ یک دقیقه دیگر تلاش کنید.':'عملیات انجام نشد. اتصال، دسترسی و اطلاعات واردشده را بررسی کنید.');}finally{if(btn)btn.disabled=false;}}
  function requireMember(){if(!db||!user||!profile||mustVerify){notice('ابتدا وارد حساب شوید و نام نمایشی خود را ثبت کنید.');return false;}return true;}
  function accountView(){ $('authPanel').hidden=!!user; $('profilePanel').hidden=!user||mustVerify; $('composePanel').hidden=!profile||mustVerify; $('securityPanel').hidden=!user; $('moderationPanel').hidden=!staffRole||assurance!=='aal2'; $('signOut').hidden=!user; $('accountName').textContent=profile?profile.display_name:''; $('displayName').value=profile?profile.display_name:''; $('bio').value=profile?profile.bio:''; }
  async function loadProfile(){profile=user?result(await db.from('profiles').select('id,display_name,bio').eq('id',user.id).maybeSingle()):null;accountView();}
  async function refresh(){offset=0;$('feed').replaceChildren();await loadFeed();}
  async function loginOrSignup(signup){
    if(!db||!config.enableAccounts)return notice('ورود و ثبت‌نام تا تکمیل آزمون‌های امنیتی غیرفعال است.');
    const email=$('email').value.trim(),password=$('password').value;
    if(!email||password.length<12)return notice('ایمیل و رمز عبور حداقل ۱۲ کاراکتری وارد کنید.');
    try{
      if(signup){
        const r=result(await db.auth.signUp({email,password,options:{emailRedirectTo:location.origin+location.pathname}}));
        if(r.session)await db.auth.signOut({scope:'local'});
        notice('اگر ثبت‌نام پذیرفته شده باشد، پیام تأیید ایمیل را بررسی کنید و سپس وارد شوید.');
      }else{
        result(await db.auth.signInWithPassword({email,password}));
        user=result(await db.auth.getUser()).user;
        await refreshSecurity();if(!mustVerify)await loadProfile();await refresh();notice(mustVerify?'برای ادامه رمز دومرحله‌ای را وارد کنید.':'ورود انجام شد.');
      }
    }finally{$('password').value='';}
  }
  $('loginForm').addEventListener('submit',e=>{e.preventDefault();run(()=>loginOrSignup(false),$('loginBtn'));});
  $('signupBtn').addEventListener('click',()=>run(()=>loginOrSignup(true),$('signupBtn')));
  $('signOut').addEventListener('click',()=>run(async()=>{
    if(!db)return;result(await db.auth.signOut({scope:'local'}));user=null;profile=null;clearSecurity();accountView();await refresh();notice('خارج شدید.');
  },$('signOut')));
  $('profileForm').addEventListener('submit',e=>{e.preventDefault();run(async()=>{
    if(!db||!user||mustVerify)return;
    const values={display_name:$('displayName').value.trim(),bio:$('bio').value.trim()};
    if(values.display_name.length<2)return notice('نام نمایشی باید حداقل دو حرف باشد.');
    result(await (profile?db.from('profiles').update(values).eq('id',user.id):db.from('profiles').insert(values)));
    await loadProfile();await refresh();notice('پروفایل ذخیره شد.');
  },$('saveProfile'));});
  $('postForm').addEventListener('submit',e=>{e.preventDefault();run(async()=>{
    if(!requireMember())return;
    const body=$('postBody').value.trim();if(!body)return;
    result(await db.from('posts').insert({body}));$('postBody').value='';await refresh();notice('مطلب عمومی منتشر شد.');
  },$('publishBtn'));});
  $('searchForm').addEventListener('submit',e=>{e.preventDefault();run(refresh,$('searchBtn'));});
  $('moreBtn').addEventListener('click',()=>run(loadFeed,$('moreBtn')));
  async function loadFeed(){
    if(!db)return;
    const g=++generation, start=offset, search=$('search').value.trim();
    let q=db.from('posts').select('id,body,created_at,author_id,profiles(display_name),likes(count),comments(count)').order('created_at',{ascending:false}).order('id',{ascending:false}).range(start,start+pageSize-1);
    if(search)q=q.ilike('body','%'+search.replace(/[%_]/g,'')+'%');
    const posts=result(await q)||[];
    const ids=posts.map(p=>p.id);
    let liked=new Set(),followed=new Set();
    if(user&&ids.length){
      const own=result(await db.from('likes').select('post_id').eq('user_id',user.id).in('post_id',ids))||[];
      liked=new Set(own.map(p=>p.post_id));
      const follows=result(await db.from('follows').select('followed_id').eq('follower_id',user.id).in('followed_id',[...new Set(posts.map(p=>p.author_id))]))||[];
      followed=new Set(follows.map(p=>p.followed_id));
    }
    if(g!==generation)return;
    posts.forEach(p=>$('feed').append(postCard(p,liked.has(p.id),followed.has(p.author_id))));
    offset=start+posts.length;$('moreBtn').hidden=posts.length<pageSize;
    $('emptyFeed').hidden=offset!==0;
  }
  function postCard(p,liked,following){
    const card=el('article',undefined,'post');
    const head=el('header',undefined,'post-head');
    const who=el('div',undefined,'who');
    who.append(el('b',p.profiles?.display_name||'کاربر'),el('small',dateFormat.format(new Date(p.created_at))));
    head.append(who);card.append(head,el('div',p.body,'post-text'));
    const controls=el('div',undefined,'row-btns');
    controls.append(button((liked?'♥':'♡')+' '+(p.likes?.[0]?.count??0),async()=>{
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
      controls.append(button('حذف',async()=>{if(!confirm('مطلب و نظرهای آن حذف شوند؟'))return;result(await db.from('posts').delete().eq('id',p.id).eq('author_id',user.id));await refresh();}));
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
    staffRole=null;assurance=null;pendingFactor=null;mustVerify=false;
    $('mfaSecret').textContent='';$('mfaSetup').hidden=true;$('mfaCode').value='';$('mfaFactor').replaceChildren();$('mfaForm').hidden=true;$('newPassword').value='';
    $('reportList').replaceChildren();$('auditList').replaceChildren();
  }
  async function refreshSecurity(){
    if(!user)return;
    const assuranceInfo=result(await db.auth.mfa.getAuthenticatorAssuranceLevel());
    assurance=assuranceInfo.currentLevel;
    mustVerify=assuranceInfo.nextLevel==='aal2'&&assurance!=='aal2';
    if(mustVerify)profile=null;
    const roles=result(await db.from('staff_roles').select('role').eq('user_id',user.id).maybeSingle());
    staffRole=roles?.role||null;
    const factors=result(await db.auth.mfa.listFactors());
    $('mfaFactor').replaceChildren();
    for(const factor of factors.totp||[]){
      const option=el('option',factor.friendly_name||'رمزساز');option.value=factor.id;$('mfaFactor').append(option);
    }
    if(pendingFactor){const option=el('option','رمزساز جدید');option.value=pendingFactor;$('mfaFactor').append(option);$('mfaFactor').value=pendingFactor;}
    $('mfaForm').hidden=!$('mfaFactor').options.length;
    $('mfaEnroll').disabled=mustVerify||!!pendingFactor;
    $('passwordChange').disabled=mustVerify;
    $('mfaStatus').textContent=assurance==='aal2'?'تأیید دومرحله‌ای این نشست فعال است.':mustVerify?'برای ادامه، رمزساز موجود را تأیید کنید.':'این نشست فقط با رمز عبور تأیید شده است.';
    $('staffStatus').textContent=staffRole==='admin'?'مدیر — دسترسی به سوابق مدیریتی':staffRole==='moderator'?'ناظر — سوابق اقدامات خود':'';
    if(assurance!=='aal2'){$('reportList').replaceChildren();$('auditList').replaceChildren();}
    accountView();
  }
  $('mfaReload').addEventListener('click',()=>run(refreshSecurity,$('mfaReload')));
  $('mfaEnroll').addEventListener('click',()=>run(async()=>{
    if(!user||mustVerify||pendingFactor)return;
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
      await refreshSecurity();if(!mustVerify)await loadProfile();await refresh();notice('تأیید دومرحله‌ای انجام شد.');
    }finally{$('mfaCode').value='';}
  },$('mfaVerify'));});
  $('passwordChangeForm').addEventListener('submit',e=>{e.preventDefault();run(async()=>{
    if(!user||mustVerify)return;const password=$('newPassword').value;
    if(password.length<12)return;
    try{result(await db.auth.updateUser({password}));result(await db.auth.signOut({scope:'global'}));user=null;profile=null;clearSecurity();accountView();await refresh();notice('رمز تغییر کرد. دوباره وارد شوید.');}finally{$('newPassword').value='';}
  },$('passwordChange'));});
  async function loadModeration(){
    await refreshSecurity();if(!staffRole||assurance!=='aal2')return;
    const reports=result(await db.from('reports').select('id,post_id,reason,status,created_at,posts(body)').eq('status','open').order('created_at',{ascending:true}).limit(50))||[];
    const audit=result(await db.from('moderation_audit').select('id,action,target_id,previous_status,new_status,created_at').order('created_at',{ascending:false}).limit(50))||[];
    $('reportList').replaceChildren();$('auditList').replaceChildren();
    for(const report of reports){
      const row=el('article',undefined,'comment');row.append(el('b','دلیل گزارش'),el('p',report.reason),el('p',report.posts?.body||'مطلب در دسترس نیست'));
      for(const [label,status] of [['بررسی شد','reviewed'],['رد گزارش','dismissed']]){
        row.append(button(label,async()=>{if(!confirm('وضعیت گزارش تغییر کند؟'))return;result(await db.from('reports').update({status}).eq('id',report.id).eq('status','open'));await loadModeration();}));
      }
      row.append(button('حذف مطلب متخلف',async()=>{if(!confirm('مطلب حذف شود؟ این اقدام در سوابق ثبت می‌شود.'))return;result(await db.from('posts').delete().eq('id',report.post_id));await loadModeration();await refresh();}));
      $('reportList').append(row);
    }
    if(!reports.length)$('reportList').append(el('p','گزارش باز وجود ندارد.'));
    for(const a of audit){const row=el('div',undefined,'comment');row.append(el('b',({'post_delete':'حذف مطلب','comment_delete':'حذف نظر','report_status':'تغییر وضعیت گزارش'})[a.action]||a.action),el('p',dateFormat.format(new Date(a.created_at))),el('p',a.target_id));if(a.new_status)row.append(el('p',a.previous_status+' ← '+a.new_status));$('auditList').append(row);}
    if(!audit.length)$('auditList').append(el('p','سابقه‌ای ثبت نشده است.'));
  }
  $('reloadReports').addEventListener('click',()=>run(loadModeration,$('reloadReports')));

  async function boot(){
    accountView();
    if(!config.enableAccounts){$('loginBtn').disabled=true;$('signupBtn').disabled=true;}
    if(location.hash.includes('access_token=')||location.hash.includes('refresh_token='))history.replaceState(null,'',location.pathname+location.search);
    if(!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(config.url)||!config.publishableKey.startsWith('sb_publishable_')){
      $('loginBtn').disabled=true;$('signupBtn').disabled=true;$('searchBtn').disabled=true;$('emptyFeed').hidden=true;
      notice('پیش‌نمایش توسعه: تا اتصال پایگاه داده مستقل، ورود و انتشار غیرفعال است.');return;
    }
    // Preview only: production must self-host an integrity-verified SDK bundle.
    const {createClient}=await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/+esm');
    db=createClient(config.url,config.publishableKey,{auth:{persistSession:false,autoRefreshToken:true,detectSessionInUrl:false}});
    db.auth.onAuthStateChange((event)=>{if(event==='SIGNED_OUT'&&user){user=null;profile=null;accountView();setTimeout(()=>run(refresh),0);}});
    await refresh();
    if(!config.enableAccounts){$('loginBtn').disabled=true;$('signupBtn').disabled=true;notice('پیش‌نمایش متصل به دیتابیس؛ ورود و انتشار تا تکمیل تنظیمات امنیتی غیرفعال است.');}else notice('مطالب عمومی را مشاهده می‌کنید.');
  }
  boot().catch(()=>notice('اتصال به سرور برقرار نشد.'));
})();
