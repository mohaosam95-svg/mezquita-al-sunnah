(() => {
  "use strict";
  if (window.__ALS_PRAYER_OPTIONS_UI__) return;
  window.__ALS_PRAYER_OPTIONS_UI__ = true;
  const prayers = ["Fajr","Shuruq","Dhuhr","Asr","Maghrib","Isha"];
  const defaults = Object.fromEntries(prayers.map(name => [name,{pre_alert:name!=="Shuruq",on_time:name!=="Shuruq",after_20:name!=="Shuruq"}]));
  const $ = id => document.getElementById(id);
  const sb = () => window.mezquitaSupabase;
  let options = JSON.parse(JSON.stringify(defaults));
  let userId = null;
  let saving = false;
  function updateVisibility() {
    const box=$("als-prayer-options");if(!box)return;
    const before=$("preAlert")?.checked!==false;
    const onTime=$("onTimeAlert")?.checked!==false;
    box.hidden=false;
    box.querySelectorAll('input[data-kind="pre_alert"]').forEach(input=>{const label=input.closest("label");if(label)label.hidden=!before;});
    box.querySelectorAll('input[data-kind="on_time"]').forEach(input=>{const label=input.closest("label");if(label)label.hidden=!onTime;});
  }
  function build() {
    const host = $("enableNotifications")?.parentElement;
    if (!host || $("als-prayer-options")) return;
    const box = document.createElement("section");
    box.id = "als-prayer-options";
    box.style.cssText = "margin:14px 0;padding:13px;border:1px solid #dfe8df;border-radius:13px;background:#f8faf8";
    const title = document.createElement("h4"); title.textContent = "Avisos por oración";
    const intro = document.createElement("p"); intro.className="muted"; intro.textContent="Activa por separado el aviso diez minutos antes y el aviso al comenzar cada horario.";
    box.append(title,intro);
    prayers.forEach(name => {
      const row=document.createElement("div");
      row.style.cssText="display:grid;grid-template-columns:75px repeat(3,minmax(0,1fr));gap:8px;align-items:center;padding:8px 0;border-top:1px solid #e6ece6";
      const label=document.createElement("strong");label.textContent=name;row.append(label);
      [["pre_alert","10 min antes"],["on_time","A la hora"],["after_20","20 min después · ¿Has rezado?"]].forEach(([key,text])=>{
        const lab=document.createElement("label");lab.style.cssText="font-size:12px;font-weight:500;display:flex;gap:5px;align-items:center";
        const input=document.createElement("input");input.type="checkbox";input.dataset.prayer=name;input.dataset.kind=key;input.checked=!!options[name][key];
        input.addEventListener("change",()=>{options[name][key]=input.checked;void save();});
        lab.append(input,document.createTextNode(text));row.append(lab);
      });
      box.append(row);
    });
    const status=document.createElement("p");status.id="als-prayer-options-status";status.className="muted";status.setAttribute("aria-live","polite");box.append(status);
    host.insertBefore(box,$("enableNotifications"));
    updateVisibility();
  }
  async function load(){
    $("preAlert")?.addEventListener("change",updateVisibility);
  $("onTimeAlert")?.addEventListener("change",updateVisibility);
  const client=sb();if(!client)return;
    const {data,error}=await client.auth.getUser();if(error||!data?.user)return;
    userId=data.user.id;
    const {data:row,error:queryError}=await client.from("prayer_notification_settings").select("prayer_options").eq("user_id",userId).maybeSingle();
    if(queryError){console.warn("Prayer options:",queryError);return;}
    options={...defaults,...(row?.prayer_options||{})};
    prayers.forEach(name=>{options[name]={...defaults[name],...(options[name]||{})};});
    build();
    document.querySelectorAll("#als-prayer-options input").forEach(input=>{input.checked=!!options[input.dataset.prayer]?.[input.dataset.kind];});
    updateVisibility();
  }
  async function save(){
    if(saving||!userId)return;
    saving=true;const status=$("als-prayer-options-status");if(status)status.textContent="Guardando preferencias…";
    try{
      const {error}=await sb().from("prayer_notification_settings").upsert({user_id:userId,prayer_options:options,updated_at:new Date().toISOString()},{onConflict:"user_id"});
      if(error)throw error;
      if(status)status.textContent="Preferencias individuales guardadas en tu cuenta.";
    }catch(error){if(status)status.textContent="No se pudieron guardar: "+error.message;console.error(error);}
    finally{saving=false;}
  }
  const client=sb();
  client?.auth?.onAuthStateChange((event,session)=>{if(session&&["SIGNED_IN","INITIAL_SESSION"].includes(event))setTimeout(()=>void load(),250);});
  setTimeout(()=>void load(),1200);
  const observer=new MutationObserver(()=>{if(!$("als-prayer-options"))build();});
  observer.observe(document.body,{childList:true,subtree:true});
})();