/* MIZAN 官网访问统计埋点（同源、匿名、最小数据）
 * 数据写入自有 Supabase user_activity 表，以 env=mizan-site 与 DZPJ 数据隔离。
 * 只采集：页面浏览、来源、语言、按钮点击；不采集任何个人身份信息。
 */
(function(){
  var KEY = "sb_publishable_72-nfp11uFWf5kv6_qKViA_jp_OZA5S";
  var BASE = "https://sqxeyzzoxwytecqktaqs.supabase.co/rest/v1/user_activity";
  var ENV = "mizan-site";

  function lang(){
    try{
      var l = localStorage.getItem('mizan_lang');
      if(l) return l;
    }catch(e){}
    return (document.documentElement.lang || 'zh').slice(0,5);
  }
  // 来源参数：网址带 ?src=xxx 时优先采用，白名单归一，避免脏数据进看板
  function campaignSrc(){
    try{
      var v = new URLSearchParams(location.search).get('src');
      if(!v) return '';
      v = v.toLowerCase().replace(/[^a-z0-9_-]/g,'').slice(0,20);
      var map = {tw:'x', twitter:'x', tco:'x', t:'x', wa:'whatsapp', whatsapp:'whatsapp',
                 tg:'telegram', telegram:'telegram', ig:'instagram', instagram:'instagram',
                 google:'google', gg:'google', ss:'sidrastart', sidrastart:'sidrastart',
                 chain:'sidrachain', sidrachain:'sidrachain'};
      return map[v] || v || '';
    }catch(e){ return ''; }
  }
  function send(event, detail, page){
    try{
      var ref = document.referrer || '';
      var src = campaignSrc();
      if(!src){
        src = 'direct';
        if(/t\.co|x\.com|twitter/i.test(ref)) src = 'x';
        else if(/whatsapp|wa\.me/i.test(ref)) src = 'whatsapp';
        else if(/google\./i.test(ref)) src = 'google';
        else if(/sidrastart/i.test(ref)) src = 'sidrastart';
        else if(/sidrachain/i.test(ref)) src = 'sidrachain';
        else if(ref && !/sidramizan\.com/.test(ref)) src = 'other';
      }
      var body = {
        username: 'anon',
        event: String(event).slice(0,60),
        detail: String(detail||'').slice(0,120),
        page: String(page||'home').slice(0,60),
        lang: lang(),
        env: ENV,
        client: src,
        created_at: new Date().toISOString()
      };
      var xhr = new XMLHttpRequest();
      xhr.open('POST', BASE, true);
      xhr.setRequestHeader('apikey', KEY);
      xhr.setRequestHeader('Authorization', 'Bearer ' + KEY);
      xhr.setRequestHeader('Content-Type', 'application/json');
      xhr.setRequestHeader('Prefer', 'return=minimal');
      xhr.send(JSON.stringify(body));
    }catch(e){}
  }

  // 页面浏览（每次加载一次）
  try{ sessionStorage.setItem('mizan_pv','1'); }catch(e){}
  var _cs = campaignSrc();
  send('page_view', _cs ? 'src=' + _cs : (document.referrer ? 'referral' : 'direct'), 'home');

  // 语言切换
  document.addEventListener('click', function(e){
    var b = e.target.closest && e.target.closest('button[data-lang]');
    if(b) send('lang_switch', b.getAttribute('data-lang'), 'nav');
  }, true);

  // 按钮点击：认领岗位 / 邀请链接 / 页脚链接 / 二维码
  document.addEventListener('click', function(e){
    var a = e.target.closest && e.target.closest('a');
    if(!a) return;
    var href = a.getAttribute('href') || '';
    var ev = null, det = '';
    if(/sidrastart\.com\/project/.test(href)){ ev='click_sidrastart'; det=(a.classList && a.classList.contains('hero-src-link')) ? 'verify_source' : 'claim_role'; }
    else if(/sidrachain\.com\/u\//.test(href)){ ev='click_invite'; det='join_chain'; }
    else if(/chat\.whatsapp\.com/.test(href)){ ev='click_whatsapp'; det='group_invite'; }
    else if(/^#/.test(href)){ ev='click_anchor'; det=href; }
    var pos = 'join';
    if(a.classList && a.classList.contains('navcta')) pos = 'nav';
    else if(a.closest && a.closest('.hero')) pos = 'hero';
    if(ev) send(ev, det, pos);
  }, true);

  // 二维码曝光：滚到 WhatsApp 区块时记一次（只记一次）
  var qrDone = false;
  function onScroll(){
    if(qrDone) return;
    var box = document.getElementById('waQrBox');
    if(!box) return;
    var r = box.getBoundingClientRect();
    if(r.top < window.innerHeight && r.bottom > 0){
      qrDone = true;
      send('view_whatsapp_qr', 'qr_visible', 'join');
      window.removeEventListener('scroll', onScroll);
    }
  }
  window.addEventListener('scroll', onScroll, {passive:true});
  setTimeout(onScroll, 1200);

  // 宣传片首次点播记一次
  var vDone = false;
  var v = document.getElementById('mizanVideo');
  if(v) v.addEventListener('play', function(){
    if(vDone) return;
    vDone = true;
    send('play_video', 'ar_55s', 'video');
  });
})();
