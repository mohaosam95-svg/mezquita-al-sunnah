(() => {
"use strict";
const $=id=>document.getElementById(id), db=()=>window.mezquitaSupabase;
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const date=v=>v?new Date(v).toLocaleString():"—";
let members=[];
function metric(label,value){const d=document.createElement("div");d.className="metric";d.innerHTML="<b>"+esc(value)+"</b><span>"+esc(label)+"</span>";return d}
async function start(){
 const status=$("status"),client=db(); if(!client){status.textContent="No se pudo iniciar la conexión.";return}
 try{
  const {data:{user},error}=await client.auth.getUser();if(error||!user)throw Error("Inicia sesión con tu cuenta autorizada.");
  const {data:profile,error:pe}=await client.from("profiles").select("role").eq("id",user.id).maybeSingle();if(pe)throw pe;
  if(profile?.role!=="superadmin" && user.app_metadata?.role!=="superadmin"){ $("denied").style.display="block";status.remove();return}
  $("dashboard").hidden=false;status.textContent="Acceso autorizado.";
  const [p,v,a,d,n]=await Promise.all([
   client.from("profiles").select("id,first_name,last_name,display_name,role,created_at").order("created_at",{ascending:false}).limit(1000),
   client.from("visits").select("id,user_id,visited_at,source").order("visited_at",{ascending:false}).limit(5000),
   client.from("admin_logs").select("id,actor_id,action,target_type,created_at,details").order("created_at",{ascending:false}).limit(500),
   client.from("push_devices").select("id,user_id,enabled,last_seen_at,platform").limit(2000),
   client.from("admin_notifications").select("id,title,scheduled_at,repeat_rule,active,last_sent_at,last_error,created_at").order("created_at",{ascending:false}).limit(100)
  ]);
  for(const x of [p,v,a,d,n])if(x.error)throw x.error;
  members=p.data||[];const visits=v.data||[], logs=a.data||[], devices=d.data||[], notices=n.data||[];
  $("metrics").replaceChildren(metric("Miembros",members.length),metric("Visitas registradas",visits.length),metric("Acciones auditadas",logs.length),metric("Dispositivos push activos",devices.filter(x=>x.enabled).length),metric("Notificaciones programadas",notices.length));
  $("notifications").innerHTML=notices.length?notices.map(x=>'<div class="row"><b>'+esc(x.title)+'</b><div class="muted">Programada: '+date(x.scheduled_at)+' · '+esc(x.repeat_rule)+' · '+(x.active?"Activa":"Pausada")+'</div><div class="muted">'+(x.last_error?"Error: "+esc(x.last_error):x.last_sent_at?"Último intento de envío: "+date(x.last_sent_at):"Pendiente")+'</div><div class="muted">Entrega por dispositivo: aún no registrada</div></div>').join(""):"Todavía no hay notificaciones.";
  const byUser=new Map();visits.forEach(x=>byUser.set(x.user_id,(byUser.get(x.user_id)||0)+1));
  const logByUser=new Map();logs.forEach(x=>{if(x.actor_id)logByUser.set(x.actor_id,(logByUser.get(x.actor_id)||0)+1)});
  const deviceByUser=new Map();devices.forEach(x=>deviceByUser.set(x.user_id,(deviceByUser.get(x.user_id)||0)+(x.enabled?1:0)));
  function renderMembers(filter=""){const q=filter.toLowerCase();$("members").innerHTML=members.filter(m=>([m.first_name,m.last_name,m.display_name,m.role].join(" ").toLowerCase()).includes(q)).map(m=>'<div class="row"><b>'+esc([m.first_name,m.last_name].filter(Boolean).join(" ")||m.display_name||"Miembro")+'</b><div class="muted">Alta: '+date(m.created_at)+' · Rol: '+esc(m.role||"member")+'</div><div class="muted">Visitas: '+(byUser.get(m.id)||0)+' · Acciones auditadas: '+(logByUser.get(m.id)||0)+' · Dispositivos activos: '+(deviceByUser.get(m.id)||0)+'</div><div class="muted">Última visita registrada: '+date(visits.find(x=>x.user_id===m.id)?.visited_at)+'</div></div>').join("")||"No hay coincidencias."}
  renderMembers();$("member-filter").addEventListener("input",e=>renderMembers(e.target.value));
  $("activity").innerHTML=logs.map(x=>'<div class="row"><b>'+esc(x.action)+'</b><div class="muted">'+date(x.created_at)+' · '+esc(x.target_type||"")+'</div></div>').join("")||"No hay actividad auditada.";
 }catch(e){status.textContent="No se pudo cargar el panel: "+e.message}
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",()=>setTimeout(start,400));else setTimeout(start,400);
})();