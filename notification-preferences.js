(() => {
  "use strict";
  if (window.__ALS_NOTIFICATION_PREFERENCES__) return;
  window.__ALS_NOTIFICATION_PREFERENCES__ = true;
  const client = () => window.mezquitaSupabase;
  const $ = id => document.getElementById(id);
  const key = "als_notification_preferences";
  const defaults = { language_mode:"app", language:"es", prayer_reminders:true, announcements:true, events:true, forum_messages:true, admin_reminders:true };
  const labels = {
    es:{title:"Idioma y tipos de notificaciones",desc:"Elige en qué idioma quieres recibir los avisos. Cada miembro puede elegir su preferencia.",mode:"Idioma de las notificaciones",app:"Usar idioma de la aplicación",device:"Usar idioma del dispositivo",custom:"Elegir idioma",language:"Idioma preferido",types:"Tipos de notificaciones",prayer:"Recordatorios de oración",announcements:"Anuncios y publicaciones",events:"Eventos y actividades",forum:"Mensajes del foro",admin:"Recordatorios de la administración",saved:"Preferencias de notificación guardadas."},
    en:{title:"Notification language and types",desc:"Choose the language in which you want to receive notifications. Each member can set their own preference.",mode:"Notification language",app:"Use app language",device:"Use device language",custom:"Choose a language",language:"Preferred language",types:"Notification types",prayer:"Prayer reminders",announcements:"Announcements and posts",events:"Events and activities",forum:"Forum messages",admin:"Administration reminders",saved:"Notification preferences saved."},
    ar:{title:"لغة الإشعارات وأنواعها",desc:"اختر اللغة التي تريد استلام الإشعارات بها. يمكن لكل عضو تحديد تفضيله.",mode:"لغة الإشعارات",app:"استخدام لغة التطبيق",device:"استخدام لغة الجهاز",custom:"اختيار لغة",language:"اللغة المفضلة",types:"أنواع الإشعارات",prayer:"تذكيرات الصلاة",announcements:"الإعلانات والمنشورات",events:"الفعاليات والأنشطة",forum:"رسائل المنتدى",admin:"تذكيرات الإدارة",saved:"تم حفظ تفضيلات الإشعارات."}
  };
  function lang(){return localStorage.getItem("alsunnah_language")||"es";}
  function deviceLang(){const l=(navigator.languages?.[0]||navigator.language||"es").toLowerCase();return l.startsWith("ar")?"ar":l.startsWith("en")?"en":"es";}
  function read(){try{return {...defaults,...JSON.parse(localStorage.getItem(key)||"{}")}}catch{return {...defaults}}}
  function row(label,id,value){return '<label class="als-pref-row"><span>'+label+'</span><input type="checkbox" id="'+id+'" '+(value?'checked':'')+'></label>'}
  function render(){
    const root=$("settings"); if(!root)return;
    $("alsNotificationPreferences")?.remove();
    const p=read(), l=labels[lang()]||labels.es, card=document.createElement("section");
    card.id="alsNotificationPreferences";card.className="card";card.style.cssText="margin:14px 0;padding:16px;border-radius:16px;background:var(--card,#fff);";
    card.innerHTML='<h3>'+l.title+'</h3><p>'+l.desc+'</p><label>'+l.mode+'<select id="alsNotifLanguageMode" class="field"><option value="app">'+l.app+'</option><option value="device">'+l.device+'</option><option value="custom">'+l.custom+'</option></select></label><div id="alsNotifCustomLanguage"><label>'+l.language+'<select id="alsNotifLanguage" class="field"><option value="es">Español</option><option value="en">English</option><option value="ar">العربية</option></select></label></div><h4>'+l.types+'</h4>'+row(l.prayer,"alsNotifPrayer",p.prayer_reminders)+row(l.announcements,"alsNotifAnnouncements",p.announcements)+row(l.events,"alsNotifEvents",p.events)+row(l.forum,"alsNotifForum",p.forum_messages)+row(l.admin,"alsNotifAdmin",p.admin_reminders)+'<p id="alsNotifSaveStatus" role="status" aria-live="polite"></p>';
    const style=document.createElement("style");style.textContent='#alsNotificationPreferences .als-pref-row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 0;border-bottom:1px solid #e5e7eb}#alsNotificationPreferences input[type=checkbox]{appearance:none;width:48px;height:28px;border-radius:20px;background:#aeb5b0;position:relative;flex:0 0 48px;cursor:pointer;transition:background .18s}#alsNotificationPreferences input[type=checkbox]:checked{background:#34c759}#alsNotificationPreferences input[type=checkbox]:before{content:"";position:absolute;width:24px;height:24px;top:2px;left:2px;border-radius:50%;background:white;box-shadow:0 1px 3px #0003;transition:transform .18s}#alsNotificationPreferences input[type=checkbox]:checked:before{transform:translateX(20px)}#alsNotificationPreferences select{display:block;width:100%;margin:7px 0 14px;padding:11px;border-radius:10px}';
    card.prepend(style);root.append(card);
    $("alsNotifLanguageMode").value=p.language_mode;$("alsNotifLanguage").value=p.language;
    function conditional(){ $("alsNotifCustomLanguage").hidden=$("alsNotifLanguageMode").value!=="custom"; }
    conditional();$("alsNotifLanguageMode").addEventListener("change",conditional);
    const ids={prayer_reminders:"alsNotifPrayer",announcements:"alsNotifAnnouncements",events:"alsNotifEvents",forum_messages:"alsNotifForum",admin_reminders:"alsNotifAdmin"};
    async function save(){
      const next={language_mode:$("alsNotifLanguageMode").value,language:$("alsNotifLanguage").value};
      Object.entries(ids).forEach(([k,id])=>next[k]=$(id).checked);
      localStorage.setItem(key,JSON.stringify(next));
      const c=client();if(c){const {data}=await c.auth.getUser();if(data?.user){const {error}=await c.from("notification_preferences").upsert({user_id:data.user.id,...next,updated_at:new Date().toISOString()},{onConflict:"user_id"});$("alsNotifSaveStatus").textContent=error?error.message:l.saved;return;}}
      $("alsNotifSaveStatus").textContent=l.saved;
    }
    card.querySelectorAll("input,select").forEach(el=>el.addEventListener("change",save));
    const c=client();if(c)c.auth.getUser().then(async({data})=>{if(!data?.user)return;const {data:remote,error}=await c.from("notification_preferences").select("language_mode,language,prayer_reminders,announcements,events,forum_messages,admin_reminders").eq("user_id",data.user.id).maybeSingle();if(error){$("alsNotifSaveStatus").textContent=error.message;return;}if(remote){const merged={...defaults,...remote};localStorage.setItem(key,JSON.stringify(merged));Object.entries(ids).forEach(([k,id])=>$(id).checked=merged[k]);$("alsNotifLanguageMode").value=merged.language_mode;$("alsNotifLanguage").value=merged.language;conditional();}else{const local=read();const {error:insertError}=await c.from("notification_preferences").upsert({user_id:data.user.id,...local,updated_at:new Date().toISOString()},{onConflict:"user_id"});if(insertError)$("alsNotifSaveStatus").textContent=insertError.message;}});
  }
  function boot(){
    render();
    const settings=$("settings");
    if(settings&&!window.__ALS_NOTIF_SETTINGS_OBSERVER__){
      window.__ALS_NOTIF_SETTINGS_OBSERVER__=new MutationObserver(()=>{if(!$("alsNotificationPreferences"))render();});
      window.__ALS_NOTIF_SETTINGS_OBSERVER__.observe(settings,{childList:true,subtree:true});
    }
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",boot,{once:true});else boot();
  $("language")?.addEventListener("change",()=>{render();});
  window.addEventListener("als:language-changed",render);
  window.ALS_getNotificationLanguage=()=>{const p=read();return p.language_mode==="device"?deviceLang():p.language_mode==="app"?lang():p.language;};
})();