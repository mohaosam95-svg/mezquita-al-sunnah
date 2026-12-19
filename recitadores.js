(() => {
"use strict";
if(window.__ALSUNNAH_RECITERS__)return;
window.__ALSUNNAH_RECITERS__=true;
const $=id=>document.getElementById(id),bucket="reciter-media",max=200*1024*1024,db=()=>window.mezquitaSupabase;
const css=document.createElement("style");css.textContent=`
#alsReciterArea{margin-top:18px}.alsr-panel{background:white;border:1px solid #e1e9e2;border-radius:16px;padding:14px;margin:14px 0}
.alsr-panel h3{margin:0 0 12px;color:#0a4d2c}.alsr-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:10px}
.alsr-card{border:1px solid #e4eae4;border-radius:13px;padding:12px;background:#fbfdfb}.alsr-card strong{display:block;color:#173c28}
.alsr-person{display:flex;align-items:center;gap:12px;margin-bottom:10px;min-width:0}.alsr-avatar{width:72px;height:72px;flex:none;border-radius:50%;object-fit:cover;border:2px solid #e6c875;background:#edf3ed}.alsr-avatar-fallback{display:grid;place-items:center;font-size:30px;color:#0a4d2c}
.alsr-person>div{min-width:0}.alsr-person strong{overflow-wrap:anywhere}
.alsr-card audio,.alsr-card video{width:100%;margin-top:9px}.alsr-field{display:block;width:100%;box-sizing:border-box;margin:6px 0 11px;padding:10px;border:1px solid #dce5dd;border-radius:10px;background:white;font:inherit}
.alsr-status{font-size:13px;color:#66736a;min-height:20px}.alsr-danger{border:0;border-radius:8px;padding:7px 10px;background:#f8e9e7;color:#9b342e}
.alsr-role-row{display:flex;align-items:center;gap:8px;padding:8px 0;border-top:1px solid #edf1ed}.alsr-role-row span{flex:1;min-width:0}.alsr-role-row select{max-width:145px;padding:7px;border:1px solid #dce5dd;border-radius:8px}
.alsr-btn{border:0;border-radius:9px;padding:9px 12px;background:#14532d;color:white;font-weight:650}`;
document.head.append(css);
const el=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n};
const name=p=>[p.first_name,p.last_name].filter(Boolean).join(" ")||p.display_name||"Miembro";
async function context(){
 const c=db();
 if(!c)return null;
 const {data,error}=await c.auth.getUser();
 const u=data?.user;
 if(error||!u)return null;
 const {data:profile}=await c.from("profiles").select("role").eq("id",u.id).maybeSingle();
 const role=profile?.role||u.app_metadata?.role||"member";
 const appRole=u.app_metadata?.role||"";
 return {
  c,u,role,
  admin:["admin","superadmin"].includes(profile?.role)||appRole==="superadmin",
  root:role==="superadmin"||appRole==="superadmin"
 };
}
function build(section){
 if($("alsReciterArea"))return;
 const root=el("div");root.id="alsReciterArea";
 const panel=el("div","alsr-panel");panel.append(el("h3","","🎙️ Recitadores de la comunidad"),el("p","muted","Los miembros con rol de recitador aparecen aquí automáticamente."),el("div","alsr-grid"));panel.lastChild.id="alsrList";root.append(panel);
 const up=el("div","alsr-panel");up.id="alsrUploadPanel";up.append(el("h3","","⬆️ Biblioteca de audios y vídeos"),el("p","muted","Solo los administradores pueden subir contenido para un recitador."));
 const form=document.createElement("form");form.id="alsrForm";
 const sel=el("select","alsr-field");sel.id="alsrReciter";sel.required=true;
 const title=el("input","alsr-field");title.id="alsrTitle";title.placeholder="Título del audio o vídeo";title.maxLength=160;title.required=true;
 const desc=el("textarea","alsr-field");desc.id="alsrDesc";desc.placeholder="Descripción (opcional)";desc.rows=2;
 const file=el("input","alsr-field");file.id="alsrFile";file.type="file";file.accept="audio/mpeg,audio/mp3,audio/wav,audio/ogg,audio/mp4,video/mp4,video/webm";file.required=true;
 const submit=el("button","alsr-btn","Subir a la biblioteca");submit.type="submit";
 const status=el("p","alsr-status","");status.id="alsrStatus";
 form.append(el("label","","Recitador"),sel,el("label","","Título"),title,el("label","","Descripción"),desc,el("label","","Archivo MP3 o vídeo MP4/WebM"),file,submit,status);up.append(form);root.append(up);
 const roles=el("div","alsr-panel");roles.id="alsrRolesPanel";roles.append(el("h3","","🛡️ Gestionar roles"),el("p","muted","El administrador principal puede asignar o retirar el rol de recitador."),el("div"));roles.lastChild.id="alsrRoles";root.append(roles);
 section.append(root);
}
async function refresh(){
 const section=$("reciters")||$("community");if(!section)return;
 const ctx=await context();if(!ctx)return;build(section);
 $("alsrUploadPanel").hidden=!ctx.admin;$("alsrRolesPanel").hidden=!ctx.admin;
 $("alsrForm").onsubmit=e=>upload(ctx,e);
 const {data:people,error}=await ctx.c.from("profiles").select("id,first_name,last_name,display_name,display_name_ar,avatar_url,bio").order("first_name");
 const list=$("alsrList");list.replaceChildren();
 if(error){list.append(el("p","alsr-status","No se pudieron cargar los recitadores."));console.error(error);return}
 const {data:roleRows, error:roleError}=await ctx.c.from("community_member_roles").select("user_id,role_slug").in("role_slug",["recitador","imam","teacher"]);
 if(roleError){list.append(el("p","alsr-status","No se pudieron cargar los roles de recitador."));console.error(roleError);return}
 const reciterIds=new Set((roleRows||[]).filter(r=>r.role_slug==="recitador").map(r=>r.user_id));
 const rolesByMember=new Map();
 (roleRows||[]).forEach(r=>{if(!rolesByMember.has(r.user_id))rolesByMember.set(r.user_id,new Set());rolesByMember.get(r.user_id).add(r.role_slug);});
 const reciters=(people||[]).filter(p=>reciterIds.has(p.id)).map(p=>({...p,communityRoles:[...(rolesByMember.get(p.id)||[])]}));
 const {data:media,mError}=await ctx.c.from("reciter_media").select("id,reciter_id,title,description,media_type,storage_path,mime_type").order("created_at",{ascending:false});
 if(mError)console.error(mError);
 if(!reciters.length)list.append(el("p","alsr-status","Todavía no hay recitadores."));
 reciters.forEach(p=>{
  const card=el("article","alsr-card");
  const person=el("div","alsr-person");
  let avatar;
  if(p.avatar_url){
   avatar=document.createElement("img");avatar.className="alsr-avatar";avatar.src=p.avatar_url;avatar.alt="Fotografía de "+name(p);avatar.loading="lazy";
   avatar.onerror=()=>{const fallback=el("div","alsr-avatar alsr-avatar-fallback","🕌");avatar.replaceWith(fallback)};
  }else avatar=el("div","alsr-avatar alsr-avatar-fallback","🕌");
  const identity=el("div");
  const hasImam=p.communityRoles?.includes("imam"),hasTeacher=p.communityRoles?.includes("teacher");
  identity.append(el("strong","",(hasImam||hasTeacher?"Sr. ":"")+name(p)));
  if(p.display_name_ar||hasImam||hasTeacher){const arabic=el("div","muted arabic-text",(hasImam?"الإمام ":hasTeacher?"الأستاذ ":"")+(p.display_name_ar||""));identity.append(arabic);}
  person.append(avatar,identity);card.append(person);
  if(p.bio)card.append(el("p","muted",p.bio));
  const items=(media||[]).filter(m=>m.reciter_id===p.id);
  if(!items.length)card.append(el("p","alsr-status","Aún no hay audios ni vídeos."));
  items.forEach(m=>{
   const block=el("div");block.append(el("strong","",m.title));if(m.description)block.append(el("p","muted",m.description));
   const url=ctx.c.storage.from(bucket).getPublicUrl(m.storage_path).data.publicUrl;
   if(m.media_type==="audio"){const a=document.createElement("audio");a.controls=true;a.preload="none";a.src=url;block.append(a)}
   else{const v=document.createElement("video");v.controls=true;v.preload="metadata";v.playsInline=true;v.src=url;block.append(v)}
   if(ctx.admin){const del=el("button","alsr-danger","Eliminar contenido");del.type="button";del.onclick=()=>removeMedia(ctx,m);block.append(del)}
   card.append(block);
  });list.append(card);
 });
 const select=$("alsrReciter");select.replaceChildren();
 reciters.forEach(p=>{const o=el("option","",name(p));o.value=p.id;select.append(o)});
 await loadRoles(ctx);
}
async function loadRoles(ctx){
 const box=$("alsrRoles");if(!ctx.admin)return;
 Promise.all([
  ctx.c.from("profiles").select("id,first_name,last_name,display_name,role").order("first_name"),
  ctx.c.from("community_member_roles").select("user_id,role_slug"),
  ctx.c.from("community_roles").select("slug,name").order("name")
 ]).then(([mr,ar,cr])=>{
  box.replaceChildren();
  if(mr.error||ar.error||cr.error){box.textContent="No se pudieron cargar los miembros y roles.";return}
  const options=[{slug:"recitador",name:"Recitador"},{slug:"imam",name:"Imam"},{slug:"teacher",name:"Profesor"},{slug:"volunteer",name:"Voluntario"},...(cr.data||[])];
  const assigned=new Map();(ar.data||[]).forEach(r=>{if(!assigned.has(r.user_id))assigned.set(r.user_id,new Set());assigned.get(r.user_id).add(r.role_slug)});
  (mr.data||[]).forEach(p=>{
   const isRoot=p.id===ctx.u.id&&ctx.root,row=el("div","alsr-role-row");row.style.cssText="display:block;padding:12px 0";
   row.append(el("strong","",name(p)+(p.role==="admin"||p.role==="superadmin"?" · Administrador":"")));
   const checks=el("div");checks.style.cssText="display:flex;flex-wrap:wrap;gap:8px;margin:8px 0";
   const selected=assigned.get(p.id)||new Set();
   options.forEach(r=>{const label=el("label");label.style.cssText="display:flex;align-items:center;gap:5px;font-weight:500";const input=el("input");input.type="checkbox";input.value=r.slug;input.checked=selected.has(r.slug);label.append(input,document.createTextNode(r.name));checks.append(label)});
   const save=el("button","alsr-btn","Guardar roles");save.type="button";const status=el("small","alsr-status","");
   save.onclick=async()=>{save.disabled=true;status.textContent="Guardando...";const chosen=[...checks.querySelectorAll("input:checked")].map(x=>x.value);const {error}=await ctx.c.rpc(isRoot?"admin_set_superadmin_own_community_roles":"admin_set_member_roles",isRoot?{p_roles:chosen}:{p_user_id:p.id,p_roles:chosen});save.disabled=false;if(error){status.textContent="Error: "+error.message;return}status.textContent="Roles actualizados.";await refresh()};
   row.append(checks,save,status);box.append(row);
  });
 }).catch(e=>{box.textContent="Error: "+e.message});
}
async function upload(ctx,e){
 e.preventDefault();const status=$("alsrStatus"),form=$("alsrForm"),btn=form.querySelector("button[type=submit]");
 const rid=$("alsrReciter").value,title=$("alsrTitle").value.trim(),file=$("alsrFile").files[0],mime=(file?.type||"").toLowerCase();
 if(!rid||!title||!file){status.textContent="Completa recitador, título y archivo.";return}
 const ext0=(file.name.split(".").pop()||"").toLowerCase(),audio=mime.startsWith("audio/")||/\.(mp3|wav|ogg|m4a)$/i.test(file.name),video=mime.startsWith("video/")||/\.(mp4|webm)$/i.test(file.name),actualMime=mime||(ext0==="mp3"?"audio/mpeg":ext0==="wav"?"audio/wav":ext0==="ogg"?"audio/ogg":ext0==="m4a"?"audio/mp4":ext0==="mp4"?"video/mp4":ext0==="webm"?"video/webm":"");
 const allowed=(audio&&["audio/mpeg","audio/mp3","audio/wav","audio/ogg","audio/mp4"].includes(actualMime))||(video&&["video/mp4","video/webm"].includes(actualMime));
 if(!allowed){status.textContent="Formato no permitido. Usa MP3/WAV/OGG o MP4/WebM.";return}
 if(file.size>max){status.textContent="El archivo supera el límite de 200 MB.";return}
 btn.disabled=true;status.textContent="Subiendo archivo...";
 const ext=(file.name.split(".").pop()||"mp3").toLowerCase().replace(/[^a-z0-9]/g,""),path=rid+"/"+crypto.randomUUID()+"."+ext;
 try{
  const {error:upErr}=await ctx.c.storage.from(bucket).upload(path,file,{contentType:actualMime,upsert:false,cacheControl:"3600"});if(upErr)throw upErr;
  const {error:dbErr}=await ctx.c.from("reciter_media").insert({reciter_id:rid,title,description:$("alsrDesc").value.trim()||null,media_type:audio?"audio":"video",storage_path:path,mime_type:actualMime,created_by:ctx.u.id});
  if(dbErr){await ctx.c.storage.from(bucket).remove([path]);throw dbErr}
  form.reset();status.textContent="Archivo añadido al perfil del recitador.";await refresh();
 }catch(err){console.error(err);status.textContent="No se pudo subir: "+err.message}
 finally{btn.disabled=false}
}
async function removeMedia(ctx,m){
 if(!confirm("¿Eliminar este audio o vídeo?"))return;
 const {error}=await ctx.c.from("reciter_media").delete().eq("id",m.id);if(error){alert("No se pudo eliminar: "+error.message);return}
 const removed=await ctx.c.storage.from(bucket).remove([m.storage_path]);if(removed.error)console.warn("Archivo huérfano en Storage",removed.error);await refresh();
}
const observer=new MutationObserver(()=>{
 if(!$("alsReciterArea")&&($("reciters")||$("community")))void refresh();
});
observer.observe(document.documentElement,{childList:true,subtree:true});
document.addEventListener("click",e=>{
 if(e.target.closest('[data-go="community"],[data-go="reciters"]'))setTimeout(()=>void refresh(),350);
});
document.addEventListener("DOMContentLoaded",()=>void refresh());
const authClient=db();
if(authClient?.auth?.onAuthStateChange){
 authClient.auth.onAuthStateChange((event,session)=>{
  if(session)setTimeout(()=>void refresh(),200);
 });
}
})();