(() => {
"use strict";
const $=id=>document.getElementById(id),db=()=>window.mezquitaSupabase;
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const date=v=>v?new Date(v).toLocaleString("es-ES"):"—";
const dayKey=v=>{if(!v)return "";const d=new Date(v);return Number.isNaN(d.getTime())?"":new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Madrid"}).format(d)};
const state={user:null,root:false,members:[],visits:[],logs:[],access:[],devices:[],notices:[],deliveries:[],prayers:[],quran:[],quranSessions:[],tasbih:[],adhkar:[],errors:[],panelAccess:[],serviceHealth:[],filtered:null};
function metric(label,value){const d=document.createElement("div");d.className="metric";d.innerHTML="<b>"+esc(value)+"</b><span>"+esc(label)+"</span>";return d}
function memberName(m){return [m.first_name,m.last_name].filter(Boolean).join(" ")||m.display_name||"Miembro"}
function count(rows){return rows.length}
function between(value,from,to){const k=dayKey(value);return (!from||k>=from)&&(!to||k<=to)}
function filtered(rows,field,from,to){return rows.filter(x=>between(x[field],from,to))}
function drawChart(id,labels,values){
 const canvas=$(id);if(!canvas)return;const ctx=canvas.getContext("2d"),w=canvas.clientWidth||300,h=170,dpr=window.devicePixelRatio||1;
 canvas.width=w*dpr;canvas.height=h*dpr;ctx.scale(dpr,dpr);ctx.clearRect(0,0,w,h);
 const max=Math.max(1,...values),left=28,bottom=28,top=12,usable=w-left-8,bar=Math.max(4,usable/Math.max(1,values.length)*.56),step=usable/Math.max(1,values.length);
 ctx.font="10px system-ui";ctx.fillStyle="#617267";ctx.strokeStyle="#e3eae4";ctx.lineWidth=1;
 for(let i=0;i<4;i++){const y=top+(h-top-bottom)*i/3;ctx.beginPath();ctx.moveTo(left,y);ctx.lineTo(w-5,y);ctx.stroke()}
 values.forEach((v,i)=>{const bh=(h-top-bottom)*v/max,x=left+i*step+(step-bar)/2,y=h-bottom-bh;ctx.fillStyle="#0a4d2c";ctx.fillRect(x,y,bar,bh);ctx.fillStyle="#53665a";ctx.textAlign="center";ctx.fillText(String(v),x+bar/2,Math.max(10,y-3));if(labels.length<=12)ctx.fillText(labels[i],x+bar/2,h-9)});
}
function groupCounts(rows,field,mode){
 const map=new Map();rows.forEach(x=>{const key=dayKey(x[field]);if(!key)return;let label=key;if(mode==="week"){const d=new Date(key+"T12:00:00");d.setDate(d.getDate()-((d.getDay()+6)%7));label=dayKey(d)}else if(mode==="month")label=key.slice(0,7);map.set(label,(map.get(label)||0)+1)});
 const entries=[...map.entries()].sort((a,b)=>a[0].localeCompare(b[0])).slice(-12);return {labels:entries.map(x=>mode==="day"?x[0].slice(5):x[0]),values:entries.map(x=>x[1])};
}

function formatBytes(value){const n=Math.max(0,Number(value)||0);if(n===0)return "0 B";const units=["B","KB","MB","GB","TB"];const i=Math.min(units.length-1,Math.floor(Math.log(n)/Math.log(1024)));return (n/Math.pow(1024,i)).toLocaleString("es-ES",{maximumFractionDigits:2})+" "+units[i]}
function renderStorageDashboard(){
 const usage=state.storageUsage||{},connections=state.storageConnections||[],files=state.storageFiles||[];
 const providers=["google_drive_1","google_drive_2","google_drive_3","google_drive_4"];
 const drives=providers.map((provider,index)=>({provider,index:index+1,connection:connections.find(x=>x.provider===provider)}));
 const bytes=c=>{const n=Number(c);return Number.isFinite(n)&&n>=0?n:0};
 const known=(c,key)=>c&&c[key]!==null&&c[key]!==undefined&&Number.isFinite(Number(c[key]));
 const card=(id,connection,index)=>{
  const el=$(id);if(!el)return;
  if(!connection||connection.status!=="connected"){
   el.innerHTML='<b>Estado:</b> '+esc(connection?.status==="error"?"Error de conexión":connection?.status==="expired"?"Autorización caducada":"No conectado")+'<div class="muted">Cuota y espacio disponible: pendientes de autorización.</div><div class="muted">Última consulta: '+date(connection?.last_sync_at)+'</div>'+(connection?.last_error?'<div class="muted">Error: '+esc(connection.last_error)+'</div>':"");
   return;
  }
  const total=known(connection,"total_bytes")?bytes(connection.total_bytes):NaN,used=known(connection,"used_bytes")?bytes(connection.used_bytes):NaN,free=known(connection,"remaining_bytes")?bytes(connection.remaining_bytes):(Number.isFinite(total)&&Number.isFinite(used)?Math.max(0,total-used):NaN);
  const pct=Number.isFinite(total)&&total>0&&Number.isFinite(used)?Math.min(100,used/total*100):null;
  const assigned=files.filter(f=>f.assigned_provider===connection.provider).length;
  el.innerHTML='<b>Estado:</b> Conectado<div class="muted">Cuenta: '+esc(connection.connected_account||"Cuenta autorizada")+'</div><div class="muted">Capacidad: '+(Number.isFinite(total)?formatBytes(total):"No disponible")+'</div><div class="muted">Ocupado: '+(Number.isFinite(used)?formatBytes(used):"No disponible")+'</div><div class="muted">Libre: '+(Number.isFinite(free)?formatBytes(free):"No disponible")+'</div><div class="muted">Uso: '+(pct===null?"No disponible":pct.toFixed(1)+"%")+'</div><div class="muted">Archivos asignados aquí: '+assigned+'</div><div class="muted">Cuota: '+esc(connection.quota_state||"Sin información")+'</div><div class="muted">Última consulta: '+date(connection.last_sync_at)+'</div>';
 };
 const supa=$("storage-supabase-data");
 if(supa)supa.innerHTML='<div class="muted">Base de datos ocupada: <b>'+formatBytes(usage.database_bytes)+'</b></div><div class="muted">Archivos Storage ocupados: <b>'+formatBytes(usage.storage_bytes)+'</b></div><div class="muted">Objetos almacenados: <b>'+Number(usage.storage_object_count||0).toLocaleString("es-ES")+'</b></div><div class="muted">Medido: '+date(usage.measured_at)+'</div><div class="muted">Límite del plan: consultar cuota contratada en Supabase.</div>';
 drives.forEach(d=>card("storage-google-drive-"+d.index+"-data",d.connection,d.index));
 const connected=drives.filter(d=>d.connection&&d.connection.status==="connected");
 const quotaKnown=connected.filter(d=>known(d.connection,"total_bytes")&&known(d.connection,"used_bytes"));
 const totalCapacity=quotaKnown.reduce((n,d)=>n+bytes(d.connection.total_bytes),0);
 const totalUsed=quotaKnown.reduce((n,d)=>n+bytes(d.connection.used_bytes),0);
 const totalFree=quotaKnown.reduce((n,d)=>n+(known(d.connection,"remaining_bytes")?bytes(d.connection.remaining_bytes):Math.max(0,bytes(d.connection.total_bytes)-bytes(d.connection.used_bytes))),0);
 const assigned=files.filter(f=>f.assigned_provider).length;
 const unassigned=files.filter(f=>!f.assigned_provider&&f.google_status!=="uploaded").length;
 const failed=files.filter(f=>f.google_status==="failed").length;
 const pending=files.filter(f=>f.google_status==="pending").length;
 $("storage-overview").replaceChildren(
  metric("Capacidad conjunta conocida",quotaKnown.length?formatBytes(totalCapacity):"Sin datos"),
  metric("Ocupado en las cuentas",quotaKnown.length?formatBytes(totalUsed):"Sin datos"),
  metric("Espacio libre conjunto",quotaKnown.length?formatBytes(totalFree):"Sin datos"),
  metric("Cuentas conectadas",connected.length+" / 4"),
  metric("Archivos repartidos",assigned),
  metric("Pendientes de asignar",unassigned),
  metric("Pendientes / errores",pending+" / "+failed)
 );
 $("storage-sync-summary").textContent="Almacenamiento lógico conjunto: "+(quotaKnown.length?formatBytes(totalFree)+" libres sumando "+quotaKnown.length+" cuentas con cuota conocida":"esperando cuotas reales")+". Cada archivo se asigna a una sola cuenta, priorizando espacio disponible suficiente y evitando cuentas llenas. "+assigned+" archivos ya tienen cuenta asignada; "+unassigned+" pendientes de asignación; "+pending+" pendientes y "+failed+" con error. La asignación automática se activará al conectar el servicio de subida.";
 const buckets=Array.isArray(usage.buckets)?usage.buckets:[];
 $("storage-buckets").innerHTML=buckets.map(b=>'<div>'+esc(b.bucket_name)+': '+formatBytes(b.bytes)+' · '+Number(b.object_count||0)+' archivos</div>').join("")||"No hay buckets con archivos.";
 $("storage-files").innerHTML=files.slice(0,30).map(f=>'<div class="muted">'+esc(f.file_name)+' · '+formatBytes(f.size_bytes)+' · '+esc(f.assigned_provider||"Sin asignar")+' · '+esc(f.google_status||"pendiente")+' · '+date(f.last_synced_at||f.updated_at)+'</div>').join("")||"Todavía no hay archivos asignados.";
 const alerts=[];
 if(connected.length<4)alerts.push("Faltan conectar "+(4-connected.length)+" cuentas de Google Drive.");
 if(unassigned)alerts.push(unassigned+" archivos están pendientes de asignación a una cuenta.");
 if(pending)alerts.push(pending+" operaciones de almacenamiento están pendientes.");
 if(failed)alerts.push(failed+" operaciones de almacenamiento han fallado.");
 for(const d of drives){const c=d.connection;if(c&&c.status==="connected"&&known(c,"remaining_bytes")&&bytes(c.remaining_bytes)===0)alerts.push("Google Drive "+d.index+" está lleno: no se le deben asignar archivos nuevos.");}
 $("storage-alerts").innerHTML=alerts.map(x=>'<div>⚠ '+esc(x)+'</div>').join("")||"No hay alertas registradas.";
}
function render(){
 const from=$("date-from").value,to=$("date-to").value;
 renderStorageDashboard();
 const v=filtered(state.visits,"visited_at",from,to),p=filtered(state.prayers,"recorded_at",from,to).filter(x=>x.completed!==false);
 const q=filtered(state.quranSessions,"recorded_at",from,to),t=filtered(state.tasbih,"created_at",from,to),a=filtered(state.adhkar,"updated_at",from,to);
 const deliveries=filtered(state.deliveries,"scheduled_for",from,to);
 $("metrics").replaceChildren(metric("Miembros totales",state.members.length),metric("Asistencias registradas",p.length),metric("Visitas registradas",v.length),metric("Sesiones de Corán",q.length),metric("Repeticiones de tasbih",t.reduce((n,x)=>n+Math.max(0,Number(x.delta)||0),0)),metric("Registros de adhkar",a.length),metric("Notificaciones procesadas",deliveries.length));
 $("usage-metrics").replaceChildren(metric("Rezos completados",p.length),metric("Sesiones de lectura del Corán",q.length),metric("Aleyas leídas",q.reduce((n,x)=>n+Math.max(0,Number(x.ayah_count)||0),0)),metric("Acciones de tasbih",t.length),metric("Repeticiones de tasbih",t.reduce((n,x)=>n+Math.max(0,Number(x.delta)||0),0)),metric("Adhkar actualizados",a.length));
 const daily=groupCounts(p,"recorded_at","day"),weekly=groupCounts(p,"recorded_at","week"),monthly=groupCounts(p,"recorded_at","month");
 const memberTrend=groupCounts(filtered(state.members,"created_at",from,to),"created_at","month");drawChart("chart-members",memberTrend.labels,memberTrend.values);
 drawChart("chart-daily",daily.labels,daily.values);drawChart("chart-weekly",weekly.labels,weekly.values);drawChart("chart-monthly",monthly.labels,monthly.values);
 const byNotice=new Map();deliveries.forEach(x=>{const k=x.notification_id||"manual";const arr=byNotice.get(k)||[];arr.push(x);byNotice.set(k,arr)});
 $("notifications").innerHTML=state.notices.map(n=>{const rows=byNotice.get(n.id)||[];const tally=s=>rows.filter(x=>x.status===s).length;return '<div class="row"><b>'+esc(n.title)+'</b><div class="muted">Programada: '+date(n.scheduled_at)+' · '+esc(n.repeat_rule||"Una vez")+' · '+(n.active?"Activa":"Pausada")+'</div><div class="muted">Aceptadas por Push: '+tally("sent")+' · Fallidos/sin dispositivo: '+(tally("failed")+tally("no_device"))+' · Omitidas: '+tally("skipped")+' · Pendientes: '+tally("pending")+'</div><div class="muted">'+(n.last_error?"Último error: "+esc(n.last_error):n.last_sent_at?"Último procesamiento: "+date(n.last_sent_at):"Pendiente de procesar")+'</div><div class="muted">Aceptado por el servicio Push no confirma recepción ni lectura en el móvil.</div></div>'}).join("")||"No hay notificaciones programadas.";
 const visitBy=new Map(),accessBy=new Map(),auditBy=new Map(),deviceBy=new Map();
 state.visits.forEach(x=>visitBy.set(x.user_id,(visitBy.get(x.user_id)||0)+1));
 state.access.forEach(x=>accessBy.set(x.user_id,(accessBy.get(x.user_id)||0)+1));
 state.logs.forEach(x=>auditBy.set(x.actor_id,(auditBy.get(x.actor_id)||0)+1));
 state.devices.forEach(x=>deviceBy.set(x.user_id,(deviceBy.get(x.user_id)||0)+(x.enabled?1:0)));
 const activeIds=new Set(state.panelAccess.map(x=>x.user_id)),query=($("member-filter").value||"").toLowerCase();
 $("members").innerHTML=state.members.filter(m=>([m.first_name,m.last_name,m.display_name,m.role].join(" ").toLowerCase()).includes(query)).map(m=>{
  const history=state.access.filter(x=>x.user_id===m.id),last=history[0],isSelf=m.id===state.user.id,granted=activeIds.has(m.id);
  const grant=state.root&&!isSelf?'<button data-panel-access="'+esc(m.id)+'" data-enabled="'+(granted?"1":"0")+'">'+(granted?"Retirar acceso":"Dar acceso al panel")+'</button>':"";
  const memberPrayers=state.prayers.filter(x=>x.user_id===m.id&&between(x.recorded_at,from,to)&&x.completed!==false).length;
  const memberQuran=state.quranSessions.filter(x=>x.user_id===m.id&&between(x.recorded_at,from,to)).reduce((n,x)=>n+(Number(x.ayah_count)||0),0);
  const memberTasbih=state.tasbih.filter(x=>x.user_id===m.id&&between(x.created_at,from,to)).reduce((n,x)=>n+(Number(x.delta)||0),0);
  return '<div class="row"><b>'+esc(memberName(m))+'</b><div class="muted">Alta: '+date(m.created_at)+' · Rol: '+esc(m.role||"member")+'</div><div class="muted">Visitas: '+(visitBy.get(m.id)||0)+' · Accesos registrados: '+(accessBy.get(m.id)||0)+' · Acciones admin: '+(auditBy.get(m.id)||0)+' · Dispositivos activos: '+(deviceBy.get(m.id)||0)+'</div><div class="muted">En el periodo: rezos '+memberPrayers+' · aleyas '+memberQuran+' · tasbih '+memberTasbih+'</div><div class="muted">Último acceso registrado: '+date(last?.created_at)+'</div><details><summary>Historial de accesos ('+history.length+')</summary>'+(history.map(x=>'<div class="muted">'+esc(x.event_type)+' · '+esc(x.page_path)+' · '+date(x.created_at)+'</div>').join("")||"Sin accesos registrados")+'</details>'+grant+'</div>';
 }).join("")||"No hay coincidencias.";
 $("access-history").innerHTML=state.access.slice(0,150).map(x=>{const m=state.members.find(y=>y.id===x.user_id);return '<div class="row"><b>'+esc(m?memberName(m):"Miembro")+'</b><div class="muted">'+esc(x.event_type)+' · '+esc(x.page_path)+' · '+date(x.created_at)+'</div></div>'}).join("")||"Todavía no hay accesos registrados.";
 $("activity").innerHTML=state.logs.filter(x=>between(x.created_at,from,to)).slice(0,150).map(x=>'<div class="row"><b>'+esc(x.action)+'</b><div class="muted">'+date(x.created_at)+' · '+esc(x.target_type||"")+'</div></div>').join("")||"No hay actividad auditada en este periodo.";
 $("prayer-notifications").innerHTML=state.prayerDeliveries.filter(x=>between(x.scheduled_at,from,to)).slice(0,100).map(x=>'<div class="row"><b>'+esc(x.prayer_name)+' · '+esc(x.alert_type)+'</b><div class="muted">'+date(x.scheduled_at)+' · '+esc(x.status)+' · '+(x.sent_at?"Aceptado: "+date(x.sent_at):esc(x.error||"Sin confirmación"))+'</div></div>').join("")||"No hay recordatorios en este periodo.";
 const errs=state.errors.filter(x=>between(x.created_at,from,to));
 const stale=state.devices.filter(x=>x.enabled&&(!x.last_seen_at||Date.now()-new Date(x.last_seen_at).getTime()>45*86400000)).length;
 const serviceAlerts=state.serviceHealth.map(s=>{const stale=!s.last_run_at||Date.now()-new Date(s.last_run_at).getTime()>3*60*1000;const bad=!s.is_active||stale||s.last_status!=="succeeded";return '<div class="row">'+(bad?"⚠ ":"✓ ")+esc(s.job_name)+' · '+(s.is_active?"Activo":"DESACTIVADO")+' · Última ejecución: '+date(s.last_run_at)+' · Estado: '+esc(s.last_status||"Sin ejecuciones")+(s.last_message?" · "+esc(s.last_message):"")+"</div>" }).join("");
 $("alerts").innerHTML=serviceAlerts+(errs.length?errs.slice(0,50).map(x=>'<div class="row"><b>⚠ '+esc(x.event_type)+'</b><div>'+esc(x.message)+'</div><div class="muted">'+date(x.created_at)+' · '+esc(x.source_file||"")+'</div></div>').join(""):'<div class="row">No hay errores de navegador registrados en el periodo.</div>')+'<div class="row">'+(stale?'⚠ ':'✓ ')+'Dispositivos push activos sin actividad reciente (más de 45 días): '+stale+'</div><div class="muted">El estado de las tareas automáticas se comprueba mediante sus últimas ejecuciones de cron; también se muestran errores reportados por la aplicación y dispositivos sin actividad.</div>';
}
async function start(){
 const status=$("status"),client=db();if(!client){status.textContent="No se pudo iniciar la conexión.";return}
 try{
  const {data:{user},error}=await client.auth.getUser();if(error||!user)throw Error("Inicia sesión con tu cuenta autorizada.");
  state.user=user;
  const {data:profile,error:pe}=await client.from("profiles").select("role").eq("id",user.id).maybeSingle();if(pe)throw pe;
  state.root=profile?.role==="superadmin"||user.app_metadata?.role==="superadmin";
  if(!state.root){const {data:access,error:ae}=await client.from("admin_panel_access").select("user_id,enabled").eq("user_id",user.id).eq("enabled",true).maybeSingle();if(ae)throw ae;if(!access){$("denied").style.display="block";status.remove();return}}
  $("dashboard").hidden=false;status.textContent="Acceso autorizado.";
  const requests=[
   ["members",client.from("profiles").select("id,first_name,last_name,display_name,role,created_at").order("created_at",{ascending:false}).limit(1500)],
   ["visits",client.from("visits").select("id,user_id,visited_at,source").order("visited_at",{ascending:false}).limit(10000)],
   ["logs",client.from("admin_logs").select("id,actor_id,action,target_type,created_at,details").order("created_at",{ascending:false}).limit(2000)],
   ["devices",client.from("push_devices").select("id,user_id,enabled,last_seen_at,platform").limit(5000)],
   ["notices",client.from("admin_notifications").select("id,title,scheduled_at,repeat_rule,active,last_sent_at,last_error,created_at").order("created_at",{ascending:false}).limit(500)],
   ["deliveries",client.from("admin_notification_deliveries").select("id,notification_id,user_id,title,status,scheduled_for,sent_at,error").order("scheduled_for",{ascending:false}).limit(20000)],
   ["prayerDeliveries",client.from("prayer_reminder_deliveries").select("id,user_id,prayer_date,prayer_name,alert_type,scheduled_at,status,sent_at,error").order("scheduled_at",{ascending:false}).limit(10000)],
   ["access",client.from("member_access_logs").select("id,user_id,event_type,page_path,created_at").order("created_at",{ascending:false}).limit(10000)],
   ["prayers",client.from("prayer_records").select("id,user_id,prayer_date,prayer_name,completed,recorded_at").order("recorded_at",{ascending:false}).limit(20000)],
   ["quran",client.from("quran_ayah_reads").select("id,user_id,ayah_number,surah_number,first_read_at").order("first_read_at",{ascending:false}).limit(30000)],
   ["quranSessions",client.from("quran_reading_sessions").select("id,user_id,ayah_count,recorded_at").order("recorded_at",{ascending:false}).limit(20000)],
   ["tasbih",client.from("tasbih_actions").select("event_id,user_id,activity_date,delta,dhikr,created_at").order("created_at",{ascending:false}).limit(30000)],
   ["adhkar",client.from("adhkar_progress").select("user_id,category_id,item_id,count,completed,updated_at,progress_date").order("updated_at",{ascending:false}).limit(20000)],
   ["errors",client.from("client_error_reports").select("id,user_id,created_at,event_type,message,source_file,line_number").order("created_at",{ascending:false}).limit(1000)],
   ["panelAccess",client.from("admin_panel_access").select("user_id,enabled,created_at").eq("enabled",true)],
   ["storageConnections",client.from("external_storage_connections").select("provider,status,connected_account,tenant_id,site_id,site_url,drive_id,total_bytes,used_bytes,remaining_bytes,quota_state,last_sync_at,last_error,connected_at,updated_at")],
   ["storageFiles",client.from("storage_mirror_files").select("id,file_name,mime_type,size_bytes,google_status,assigned_provider,google_file_id,last_error,last_synced_at,updated_at,created_at").order("created_at",{ascending:false}).limit(1000)]
  ];
  const results=await Promise.all(requests.map(x=>x[1]));
  const storage=await client.rpc("get_private_stats_storage_usage");if(storage.error)throw new Error("storageUsage: "+storage.error.message);state.storageUsage=storage.data||{};
  const health=await client.rpc("get_private_stats_service_health");if(health.error){console.warn("Estado de servicios:",health.error.message);state.serviceHealth=[]}else state.serviceHealth=health.data||[];
  for(let i=0;i<results.length;i++){if(results[i].error)throw new Error(requests[i][0]+": "+results[i].error.message);state[requests[i][0]]=results[i].data||[]}
  $("member-filter").addEventListener("input",render);
  $("apply-filter").onclick=render;
  $("export-pdf").onclick=()=>window.print();
  $("members").addEventListener("click",async e=>{
   const b=e.target.closest("[data-panel-access]");if(!b||!state.root)return;
   const id=b.dataset.panelAccess,enabled=b.dataset.enabled==="1";b.disabled=true;
   try{
    if(enabled){const {error}=await client.from("admin_panel_access").delete().eq("user_id",id);if(error)throw error;state.panelAccess=state.panelAccess.filter(x=>x.user_id!==id)}
    else{if(state.panelAccess.filter(x=>x.user_id!==state.user.id).length>=2)throw Error("Ya hay dos cuentas adicionales autorizadas. Retira una antes de añadir otra.");const {error}=await client.from("admin_panel_access").upsert({user_id:id,enabled:true,added_by:state.user.id});if(error)throw error;state.panelAccess.push({user_id:id,enabled:true})}
    render();
   }catch(err){alert(err.message||"No se pudo actualizar el acceso.");b.disabled=false}
  });
  const now=new Date(),startDate=new Date(now);startDate.setDate(now.getDate()-29);
  $("date-from").value=dayKey(startDate);$("date-to").value=dayKey(now);
  render();window.addEventListener("resize",()=>render());
 }catch(e){status.textContent="No se pudo cargar el panel: "+e.message}
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",()=>setTimeout(start,400));else setTimeout(start,400);
})();