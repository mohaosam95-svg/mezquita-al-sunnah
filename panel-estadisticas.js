(() => {
"use strict";
const $=id=>document.getElementById(id), db=()=>window.mezquitaSupabase;
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const date=v=>v?new Date(v).toLocaleString("es-ES"):"—";
let members=[], visits=[], logs=[], accessLogs=[], devices=[], notices=[], deliveries=[], panelAccess=[], rootAdmin=false;
function metric(label,value){const d=document.createElement("div");d.className="metric";d.innerHTML="<b>"+esc(value)+"</b><span>"+esc(label)+"</span>";return d}
function memberName(m){return [m.first_name,m.last_name].filter(Boolean).join(" ")||m.display_name||"Miembro"}
function countStatus(rows,status){return rows.filter(x=>x.status===status).length}
async function start(){
 const status=$("status"),client=db(); if(!client){status.textContent="No se pudo iniciar la conexión.";return}
 try{
  const {data:{user},error}=await client.auth.getUser();if(error||!user)throw Error("Inicia sesión con tu cuenta autorizada.");
  const {data:profile,error:pe}=await client.from("profiles").select("role").eq("id",user.id).maybeSingle();if(pe)throw pe;
  rootAdmin=profile?.role==="superadmin"||user.app_metadata?.role==="superadmin";
  if(!rootAdmin){
   const {data:access,error:ae}=await client.from("admin_panel_access").select("user_id,enabled").eq("user_id",user.id).eq("enabled",true).maybeSingle();
   if(ae)throw ae;
   if(!access){$("denied").style.display="block";status.remove();return}
  }
  $("dashboard").hidden=false;status.textContent="Acceso autorizado.";
  const [p,v,a,d,n,al,pr,pa]=await Promise.all([
   client.from("profiles").select("id,first_name,last_name,display_name,role,created_at").order("created_at",{ascending:false}).limit(1000),
   client.from("visits").select("id,user_id,visited_at,source").order("visited_at",{ascending:false}).limit(5000),
   client.from("admin_logs").select("id,actor_id,action,target_type,created_at,details").order("created_at",{ascending:false}).limit(500),
   client.from("push_devices").select("id,user_id,enabled,last_seen_at,platform").limit(2000),
   client.from("admin_notifications").select("id,title,scheduled_at,repeat_rule,active,last_sent_at,last_error,created_at").order("created_at",{ascending:false}).limit(100),
   client.from("admin_notification_deliveries").select("id,notification_id,user_id,title,status,scheduled_for,sent_at,error").order("scheduled_for",{ascending:false}).limit(10000),
   client.from("prayer_reminder_deliveries").select("id,user_id,prayer_date,prayer_name,alert_type,scheduled_at,status,sent_at,error").order("scheduled_at",{ascending:false}).limit(5000),
   client.from("admin_panel_access").select("user_id,enabled,created_at").eq("enabled",true)
  ]);
  for(const x of [p,v,a,d,n,al,pr])if(x.error)throw x.error;
  if(pa.error && rootAdmin)throw pa.error;
  members=p.data||[];visits=v.data||[];logs=a.data||[];devices=d.data||[];notices=n.data||[];deliveries=al.data||[];const prayerDeliveries=pr.data||[];panelAccess=pa.data||[];
  const accepted=countStatus(deliveries,"sent"),failed=countStatus(deliveries,"failed")+countStatus(deliveries,"no_device"),pending=countStatus(deliveries,"pending");
  $("metrics").replaceChildren(
   metric("Miembros",members.length),metric("Visitas registradas",visits.length),
   metric("Acciones auditadas",logs.length),metric("Dispositivos push activos",devices.filter(x=>x.enabled).length),
   metric("Notificaciones programadas",notices.length),metric("Envíos aceptados por Push",accepted),
   metric("Fallidos o sin dispositivo",failed),metric("Pendientes",pending)
  );
  const byNotice=new Map();
  deliveries.forEach(x=>{const key=x.notification_id||"manual";const arr=byNotice.get(key)||[];arr.push(x);byNotice.set(key,arr)});
  $("notifications").innerHTML=notices.length?notices.map(x=>{
   const rows=byNotice.get(x.id)||[];
   const sent=countStatus(rows,"sent"),bad=countStatus(rows,"failed")+countStatus(rows,"no_device"),wait=countStatus(rows,"pending"),skip=countStatus(rows,"skipped");
   return '<div class="row"><b>'+esc(x.title)+'</b><div class="muted">Programada: '+date(x.scheduled_at)+' · '+esc(x.repeat_rule||"Una vez")+' · '+(x.active?"Activa":"Pausada")+'</div><div class="muted">Aceptados por el servicio Push: '+sent+' · Fallidos/sin dispositivo: '+bad+' · Pendientes: '+wait+' · Omitidos: '+skip+'</div><div class="muted">'+(x.last_error?"Último error: "+esc(x.last_error):x.last_sent_at?"Último procesamiento: "+date(x.last_sent_at):"Pendiente de procesar")+'</div><div class="muted">“Aceptado” significa que el servicio Push aceptó el envío; el navegador no confirma que la persona lo haya visto.</div></div>'
  }).join(""):"Todavía no hay notificaciones.";
  const byUser=new Map(),logByUser=new Map(),deviceByUser=new Map(),accessByUser=new Map();
  visits.forEach(x=>byUser.set(x.user_id,(byUser.get(x.user_id)||0)+1));
  logs.forEach(x=>{if(x.actor_id)logByUser.set(x.actor_id,(logByUser.get(x.actor_id)||0)+1)});
  devices.forEach(x=>deviceByUser.set(x.user_id,(deviceByUser.get(x.user_id)||0)+(x.enabled?1:0)));
  accessLogs=await loadAccessLogs(client);
  accessLogs.forEach(x=>accessByUser.set(x.user_id,(accessByUser.get(x.user_id)||0)+1));
  function renderMembers(filter=""){
   const q=filter.toLowerCase(),activeIds=new Set(panelAccess.map(x=>x.user_id));
   $("members").innerHTML=members.filter(m=>([m.first_name,m.last_name,m.display_name,m.role].join(" ").toLowerCase()).includes(q)).map(m=>{
    const granted=activeIds.has(m.id),self=m.id===user.id;
    const controls=rootAdmin&&!self?'<button data-panel-access="'+esc(m.id)+'" data-enabled="'+(granted?"1":"0")+'" style="margin-top:7px">'+(granted?"Retirar acceso":"Dar acceso")+'</button>':"";
    const memberAccess=accessLogs.filter(x=>x.user_id===m.id);
    const history=memberAccess.map(x=>'<div class="muted">'+esc(x.event_type)+' · '+esc(x.page_path)+' · '+date(x.created_at)+'</div>').join("")||'<div class="muted">No hay accesos registrados.</div>';
    return '<div class="row"><b>'+esc(memberName(m))+'</b><div class="muted">Alta: '+date(m.created_at)+' · Rol: '+esc(m.role||"member")+'</div><div class="muted">Visitas: '+(byUser.get(m.id)||0)+' · Aperturas/inicios registrados: '+memberAccess.length+' · Acciones auditadas: '+(logByUser.get(m.id)||0)+' · Dispositivos activos: '+(deviceByUser.get(m.id)||0)+'</div><div class="muted">Última visita: '+date(visits.find(x=>x.user_id===m.id)?.visited_at)+' · Último acceso: '+date(memberAccess[0]?.created_at)+'</div><details><summary>Ver historial de accesos ('+memberAccess.length+')</summary>'+history+'</details>'+controls+'</div>'
   }).join("")||"No hay coincidencias.";
  }
  renderMembers();$("member-filter").addEventListener("input",e=>renderMembers(e.target.value));
  $("members").addEventListener("click",async e=>{
   const button=e.target.closest("[data-panel-access]");if(!button||!rootAdmin)return;
   const id=button.dataset.panelAccess,enabled=button.dataset.enabled==="1";
   button.disabled=true;
   try{
    if(enabled){const {error}=await client.from("admin_panel_access").delete().eq("user_id",id);if(error)throw error;panelAccess=panelAccess.filter(x=>x.user_id!==id)}
    else{
     const extras=panelAccess.filter(x=>x.user_id!==user.id).length;
     if(extras>=2)throw Error("Ya hay dos cuentas adicionales autorizadas. Retira una antes de añadir otra.");
     const {error}=await client.from("admin_panel_access").upsert({user_id:id,enabled:true,added_by:user.id});if(error)throw error;
     panelAccess.push({user_id:id,enabled:true});
    }
    renderMembers($("member-filter").value);
   }catch(error){alert(error.message||"No se pudo actualizar el acceso.");button.disabled=false}
  });
  $("activity").innerHTML=logs.map(x=>'<div class="row"><b>'+esc(x.action)+'</b><div class="muted">'+date(x.created_at)+' · '+esc(x.target_type||"")+'</div></div>').join("")||"No hay actividad auditada.";
  $("access-history").innerHTML=accessLogs.slice(0,100).map(x=>{
   const person=members.find(m=>m.id===x.user_id);
   return '<div class="row"><b>'+esc(person?memberName(person):"Miembro")+'</b><div class="muted">'+esc(x.event_type)+" · "+esc(x.page_path)+" · "+date(x.created_at)+'</div></div>'
  }).join("")||"Todavía no hay accesos registrados.";
  $("prayer-notifications").innerHTML=prayerDeliveries.slice(0,100).map(x=>'<div class="row"><b>'+esc(x.prayer_name)+' · '+esc(x.alert_type)+'</b><div class="muted">'+date(x.scheduled_at)+' · '+esc(x.status)+' · '+(x.sent_at?"Aceptado: "+date(x.sent_at):esc(x.error||"Sin confirmación"))+'</div></div>').join("")||"Todavía no hay recordatorios registrados.";
 }catch(e){status.textContent="No se pudo cargar el panel: "+e.message}
}
async function loadAccessLogs(client){
 const {data,error}=await client.from("member_access_logs").select("id,user_id,event_type,page_path,created_at").order("created_at",{ascending:false}).limit(5000);
 if(error)throw error;return data||[];
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",()=>setTimeout(start,400));else setTimeout(start,400);
})();