import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const URL=Deno.env.get("SUPABASE_URL")!,SERVICE=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,ANON=Deno.env.get("SUPABASE_ANON_KEY")||Deno.env.get("SUPABASE_PUBLISHABLE_KEY")!;
const CLIENT_ID=Deno.env.get("GOOGLE_DRIVE_CLIENT_ID")!,CLIENT_SECRET=Deno.env.get("GOOGLE_DRIVE_CLIENT_SECRET")!;
const PROVIDERS=["google_drive_1","google_drive_2","google_drive_3","google_drive_4","google_drive_5"];
const BUCKETS=new Set(["avatars","badge-images","community-media","forum-media","reciter-media"]);
const EXCLUDED="mohaosam95@gmail.com",CHUNK=8*1024*1024;
const EXPOSED_KEY="ps9DXO/JGHvywggxoYKPmwVNUfHqcLMYZD98TWgnydQ=";
const allowedOrigins=["https://mohaosam95-svg.github.io","https://mezquita-al-sunnah-control.vercel.app"];
const corsFor=(o:string)=>({"Access-Control-Allow-Origin":allowedOrigins.includes(o)?o:allowedOrigins[0],"Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS","Vary":"Origin"});
const out=(data:unknown,status=200,origin="")=>new Response(JSON.stringify(data),{status,headers:{...corsFor(origin),"Content-Type":"application/json","Cache-Control":"no-store"}});
const admin=createClient(URL,SERVICE,{auth:{persistSession:false,autoRefreshToken:false}});
let encryptionKeyPromise:Promise<string>|null=null;
async function getEncryptionKey(){
 if(!encryptionKeyPromise)encryptionKeyPromise=(async()=>{const {data,error}=await admin.rpc("get_google_drive_encryption_key");if(error||typeof data!=="string"||!data)throw new Error("No se pudo recuperar la clave segura de cifrado desde Supabase Vault.");return data;})();
 return await encryptionKeyPromise;
}
const b64=(s:string)=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const hex=(b:ArrayBuffer)=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,"0")).join("");
const hashText=async(s:string)=>hex(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s)));
const hashBytes=async(b:ArrayBuffer)=>hex(await crypto.subtle.digest("SHA-256",b));
const readJson=async(r:Response)=>{try{return await r.json()}catch{return {}}};

async function identify(req:Request){
 const h=req.headers.get("Authorization")||"";if(!h.startsWith("Bearer "))throw new Error("Inicia sesión para utilizar el almacenamiento.");
 const uc=createClient(URL,ANON,{global:{headers:{Authorization:h}},auth:{persistSession:false,autoRefreshToken:false}});
 const {data,error}=await uc.auth.getUser();if(error||!data.user)throw new Error("La sesión ha caducado. Vuelve a iniciar sesión.");
 const {data:p,error:pe}=await admin.from("profiles").select("role").eq("id",data.user.id).maybeSingle();if(pe)throw pe;
 const role=p?.role||data.user.app_metadata?.role||"member";
 return {user:data.user,root:role==="superadmin"||data.user.app_metadata?.role==="superadmin"};
}
async function decrypt(cipher:string,iv:string){
 const secret=await getEncryptionKey();
 if(secret===EXPOSED_KEY)throw new Error("La clave de cifrado de Drive no es segura. Rótala antes de sincronizar archivos.");
 const raw=b64(secret);if(raw.length!==32)throw new Error("La clave de cifrado de Drive no es válida.");
 const key=await crypto.subtle.importKey("raw",raw,{name:"AES-GCM"},false,["decrypt"]);
 return new TextDecoder().decode(await crypto.subtle.decrypt({name:"AES-GCM",iv:b64(iv)},key,b64(cipher)));
}
async function about(access:string){
 const r=await fetch("https://www.googleapis.com/drive/v3/about?fields=user(emailAddress),storageQuota(limit,usage)",{headers:{Authorization:"Bearer "+access}});
 const d=await readJson(r);if(!r.ok)throw new Error(d.error?.message||"No se pudo consultar la cuota de Drive.");return d;
}
async function refreshDrive(provider:string){
 const [{data:c,error:ce},{data:t,error:te}]=await Promise.all([
  admin.from("external_storage_connections").select("*").eq("provider",provider).maybeSingle(),
  admin.from("google_drive_credentials").select("refresh_token_ciphertext,refresh_token_iv").eq("provider",provider).maybeSingle()
 ]);
 if(ce)throw ce;if(te)throw te;if(!c||c.status!=="connected"||!t)return null;
 if(String(c.connected_account||"").toLowerCase()===EXCLUDED){await admin.from("external_storage_connections").update({status:"error",last_error:"Cuenta excluida del almacenamiento.",updated_at:new Date().toISOString()}).eq("provider",provider);return null;}
 try{
  const refresh=await decrypt(t.refresh_token_ciphertext,t.refresh_token_iv);
  const tr=await fetch("https://oauth2.googleapis.com/token",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:new URLSearchParams({client_id:CLIENT_ID,client_secret:CLIENT_SECRET,refresh_token:refresh,grant_type:"refresh_token"})});
  const token=await readJson(tr);if(!tr.ok||!token.access_token)throw new Error(token.error_description||token.error||"Google no renovó el acceso.");
  const a=await about(token.access_token),email=String(a.user?.emailAddress||c.connected_account||"").toLowerCase();
  if(email===EXCLUDED)throw new Error("La cuenta mohaosam95@gmail.com está excluida.");
  const q=a.storageQuota||{},total=q.limit==null?null:Number(q.limit),used=q.usage==null?null:Number(q.usage);
  const {error:ue}=await admin.from("external_storage_connections").update({status:"connected",connected_account:email||c.connected_account,total_bytes:total,used_bytes:used,remaining_bytes:total===null||used===null?null:Math.max(0,total-used),quota_state:total===null?"Google no comunicó el límite":"Cuota consultada",last_sync_at:new Date().toISOString(),last_error:null,token_expires_at:new Date(Date.now()+Number(token.expires_in||3600)*1000).toISOString(),updated_at:new Date().toISOString()}).eq("provider",provider);
  if(ue)throw ue;return {provider,accessToken:token.access_token};
 }catch(e){const msg=e instanceof Error?e.message:"Error al renovar Drive.";await admin.from("external_storage_connections").update({status:"expired",last_error:msg.slice(0,1000),last_sync_at:new Date().toISOString(),updated_at:new Date().toISOString()}).eq("provider",provider);console.warn(provider,msg);return null;}
}
async function findExisting(access:string,key:string){
 const q="trashed=false and appProperties has { key='source_key' and value='"+key+"' }";
 const u="https://www.googleapis.com/drive/v3/files?"+new URLSearchParams({q,spaces:"drive",pageSize:"5",fields:"files(id,name,mimeType,size,webViewLink,appProperties)"});
 const r=await fetch(u,{headers:{Authorization:"Bearer "+access}}),d=await readJson(r);if(!r.ok)throw new Error(d.error?.message||"No se pudo comprobar el archivo en Drive.");return d.files?.[0]||null;
}
async function uploadResumable(access:string,blob:Blob,meta:Record<string,unknown>,id:string|null){
 const base=id?"https://www.googleapis.com/upload/drive/v3/files/"+encodeURIComponent(id):"https://www.googleapis.com/upload/drive/v3/files";
 const init=await fetch(base+"?uploadType=resumable&fields=id,name,mimeType,size,webViewLink,appProperties",{method:id?"PATCH":"POST",headers:{Authorization:"Bearer "+access,"Content-Type":"application/json; charset=UTF-8","X-Upload-Content-Type":String(meta.mimeType||"application/octet-stream"),"X-Upload-Content-Length":String(blob.size)},body:JSON.stringify(meta)});
 if(!init.ok){const e=await readJson(init);throw new Error(e.error?.message||"Google no pudo iniciar la subida.");}
 const session=init.headers.get("Location");if(!session)throw new Error("Google no devolvió la dirección de subida.");
 if(blob.size===0){const r=await fetch(session,{method:"PUT",headers:{"Content-Length":"0","Content-Range":"bytes */0"},body:new Uint8Array(),redirect:"manual"});const d=await readJson(r);if(!r.ok)throw new Error(d.error?.message||"Google rechazó el archivo vacío.");return d;}
 let offset=0;
 while(offset<blob.size){
  const end=Math.min(offset+CHUNK,blob.size)-1,chunk=new Uint8Array(await blob.slice(offset,end+1).arrayBuffer());
  const r=await fetch(session,{method:"PUT",headers:{"Content-Type":String(meta.mimeType||"application/octet-stream"),"Content-Range":"bytes "+offset+"-"+end+"/"+blob.size},body:chunk,redirect:"manual"});
  if(r.status===308){const m=r.headers.get("Range")?.match(/bytes=0-(\d+)/),next=m?Number(m[1])+1:end+1;if(next<=offset)throw new Error("Google no confirmó el bloque subido.");offset=next;continue;}
  const d=await readJson(r);if(!r.ok)throw new Error(d.error?.message||"Google Drive rechazó el archivo (HTTP "+r.status+").");return d;
 }
 throw new Error("La subida terminó sin confirmación de Google Drive.");
}
async function finish(bucket:string,path:string,provider:string,size:number,sha:string,ok:boolean,file:any=null,error:string|null=null,quota:any=null){
 const {error:e}=await admin.rpc("finish_google_drive_storage",{p_source_bucket:bucket,p_source_object_name:path,p_provider:provider,p_size_bytes:size,p_sha256:sha,p_success:ok,p_google_file_id:file?.id||null,p_web_view_link:file?.webViewLink||null,p_total_bytes:quota?.total??null,p_used_bytes:quota?.used??null,p_error:error});
 if(e)throw e;
}
async function mirror(bucket:string,path:string,name:string,mime:string,owner:string|null,allowAnyOwner=false){
 if(!BUCKETS.has(bucket)||!path||path.length>1024||path.includes("..")||path.startsWith("/"))throw new Error("Contenedor o ruta no permitidos.");
 if(!allowAnyOwner){
  if(!owner)throw new Error("No se pudo identificar al propietario del archivo.");
  const {data:owned,error:oe}=await admin.rpc("can_mirror_storage_object",{p_source_bucket:bucket,p_source_object_name:path,p_owner_id:owner});
  if(oe)throw oe;if(!owned)throw new Error("No se pudo verificar que el archivo pertenece a quien lo subió.");
 }
 const {data:blob,error:de}=await admin.storage.from(bucket).download(path);if(de||!blob)throw de||new Error("No se pudo leer el archivo original.");
 const buffer=await blob.arrayBuffer(),sha=await hashBytes(buffer),size=blob.size;
 const accounts=(await Promise.all(PROVIDERS.map(refreshDrive))).filter(Boolean) as Array<{provider:string;accessToken:string}>;
 const {data:reservation,error:re}=await admin.rpc("reserve_google_drive_storage",{p_source_bucket:bucket,p_source_object_name:path,p_file_name:name||path.split("/").pop()||"archivo",p_mime_type:mime||blob.type||"application/octet-stream",p_size_bytes:size,p_sha256:sha,p_created_by:owner});
 if(re)throw re;
 if(reservation?.status==="already_uploaded")return {status:"already_uploaded",provider:reservation.provider};
 if(reservation?.status==="in_progress")return {status:"in_progress",provider:reservation.provider};
 if(reservation?.status==="no_capacity")return {status:"no_capacity",message:"No hay espacio suficiente en las cuentas conectadas."};
 if(reservation?.status!=="reserved"||!reservation.provider)return {status:"pending",message:"No se ha podido reservar espacio. Se puede reintentar desde Conexiones."};
 const provider=String(reservation.provider),account=accounts.find(a=>a.provider===provider);
 if(!account){await finish(bucket,path,provider,size,sha,false,null,"No hay token vigente para la cuenta asignada.");throw new Error("La cuenta asignada no tiene un token vigente.");}
 const sourceKey=await hashText(bucket+"\n"+path),previousProvider=reservation.previous_provider?String(reservation.previous_provider):null,previousId=reservation.previous_file_id?String(reservation.previous_file_id):null;
 let fileId=reservation.same_drive_file&&previousId?previousId:null;
 try{
  if(!fileId){const found=await findExisting(account.accessToken,sourceKey);if(found?.id)fileId=found.id;}
  const metadata={name:String(name||path.split("/").pop()||"archivo").slice(0,240),mimeType:mime||blob.type||"application/octet-stream",appProperties:{source_key:sourceKey,source_bucket:bucket}};
  const uploaded=await uploadResumable(account.accessToken,blob,metadata,fileId);
  let quota=null;try{const a=await about(account.accessToken),q=a.storageQuota||{};quota={total:q.limit==null?null:Number(q.limit),used:q.usage==null?null:Number(q.usage)};}catch(_){}
  await finish(bucket,path,provider,size,sha,true,uploaded,null,quota);
  if(previousProvider&&previousProvider!==provider&&previousId){const old=accounts.find(a=>a.provider===previousProvider);if(old)await fetch("https://www.googleapis.com/drive/v3/files/"+encodeURIComponent(previousId),{method:"DELETE",headers:{Authorization:"Bearer "+old.accessToken}}).catch(()=>{});}
  return {status:"uploaded",provider,file_id:uploaded.id};
 }catch(e){const msg=e instanceof Error?e.message:"Error desconocido al copiar a Drive.";try{await finish(bucket,path,provider,size,sha,false,null,msg);}catch(fe){console.error("No se pudo liberar la reserva",fe);}throw e;}
}
Deno.serve(async req=>{
 const origin=req.headers.get("Origin")||"";
 if(req.method==="OPTIONS")return new Response("ok",{headers:corsFor(origin)});
 if(req.method!=="POST")return out({error:"Método no permitido."},405,origin);
 let current:any;try{current=await identify(req);}catch(e){return out({error:e instanceof Error?e.message:"No autorizado."},401,origin);}
 try{
  const body=await req.json();
  if(body.action==="sync-pending"){
   if(!current.root)return out({error:"Solo la cuenta principal puede sincronizar el conjunto pendiente."},403,origin);
   const {data:queue,error}=await admin.rpc("list_google_drive_pool_queue",{p_limit:Math.max(1,Math.min(20,Number(body.limit)||10))});if(error)throw error;
   const results=[];
   for(const row of queue||[]){
    try{results.push({path:row.source_object_name,bucket:row.source_bucket,...await mirror(row.source_bucket,row.source_object_name,row.file_name,row.mime_type,row.created_by,true)});}
    catch(e){results.push({path:row.source_object_name,bucket:row.source_bucket,status:"failed",error:e instanceof Error?e.message:"Error desconocido"});}
   }
   return out({ok:true,processed:results.length,results,more:results.length===Math.max(1,Math.min(20,Number(body.limit)||10))},200,origin);
  }
  if(body.action!=="sync")return out({error:"Acción no válida."},400,origin);
  const bucket=String(body.bucket||""),path=String(body.path||"");
  const result=await mirror(bucket,path,String(body.file_name||path.split("/").pop()||"archivo"),String(body.mime_type||"application/octet-stream"),current.user.id);
  return out({ok:true,...result},200,origin);
 }catch(e){console.error("google-drive-pool-sync",e);return out({error:e instanceof Error?e.message:"No se pudo sincronizar el archivo con Google Drive."},500,origin);}
});