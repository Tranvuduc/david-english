/* Cookie consent dùng chung mọi trang (Phase 1 mục 8) — trước đây
   chép inline vào từng trang. GA4 chỉ tải sau khi khách đồng ý. */
(function(){
  var KEY='de-consent';
  var banner=document.getElementById('cookie-banner');
  function loadGA(){
    if(document.querySelector('script[src*="googletagmanager.com/gtag/js"]')){return;}
    var s=document.createElement('script');
    s.async=true;
    s.src='https://www.googletagmanager.com/gtag/js?id=G-6WKB00FR9G';
    document.head.appendChild(s);
    gtag('js', new Date());
    gtag('config', 'G-6WKB00FR9G');
  }
  function eraseGaCookies(){
    document.cookie.split(';').forEach(function(c){
      var name=c.split('=')[0].trim();
      if(name.indexOf('_ga')===0){
        document.cookie=name+'=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/';
      }
    });
  }
  function showBanner(){banner.hidden=false;}
  function hideBanner(){banner.hidden=true;}
  function accept(){
    try{localStorage.setItem(KEY,'granted');}catch(e){}
    gtag('consent','update',{'analytics_storage':'granted'});
    loadGA();
    hideBanner();
  }
  function decline(){
    try{localStorage.setItem(KEY,'denied');}catch(e){}
    gtag('consent','update',{'analytics_storage':'denied'});
    eraseGaCookies();
    hideBanner();
  }
  document.getElementById('cookie-accept').addEventListener('click',accept);
  document.getElementById('cookie-decline').addEventListener('click',decline);
  var settings=document.getElementById('cookie-settings');
  if(settings){settings.addEventListener('click',function(e){e.preventDefault();showBanner();});}
  var stored=null;
  try{stored=localStorage.getItem(KEY);}catch(e){}
  if(stored==='granted'){
    gtag('consent','update',{'analytics_storage':'granted'});
    loadGA();
  }else if(stored==='denied'){
    /* Da tu choi: khong tai gtag.js, khong hien lai banner. */
  }else{
    showBanner();
  }
})();
