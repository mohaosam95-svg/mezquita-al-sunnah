import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const allowedOrigins=["https://mezquita-al-sunnah-control.vercel.app","https://mohaosam95-svg.github.io"];
const corsFor=(origin:string)=>({"Access-Control-Allow-Origin":allowedOrigins.includes(origin)?origin:allowedOrigins[0],"Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"GET, POST, OPTIONS","Vary":"Origin"});
const out=(v:unknown,s=200,origin="")=>new Response(JSON.stringify(v),{status:s,headers:{...corsFor(origin),"Content-Type":"application/json"}});
const providers=["google_drive_1","google_drive_2","google_drive_3","google_drive_4"];
const EXPOSED_KEY="ps9DXO/JGHvywggxoYKPmwVNUfHqcLMYZD98TWgnydQ=";
Deno.serve(async req=>{
 const origin=req.headers.get("Origin")||"";
 if(req.method==="OPTIONS")return new Response("ok",{headers:corsFor(origin)});
 if(req.method==="GET"){
  try{
   const url=Deno.env.get("SUPABASE_URL")!,anon=Deno.env.get("SUPABASE_ANON_KEY")||Deno.env.get("SUPABASE_PUBLISHABLE_KEY")!,service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
   const auth=req.headers.get("Authorization")||"";if(!auth.startsWith("Bearer "))return out({error:"Inicia sesión."},401,origin);
   const userClient=createClient(url,anon,{global:{headers:{Authorization:auth}}});
   const {data:{user},error}=await userClient.auth.getUser();if(error||!user)return out({error:"Sesión no válida."},401,origin);
   const admin=createClient(url,service);
   const {data:profile,error:pe}=await admin.from("profiles").select("role").eq("id",user.id).maybeSingle();if(pe)throw pe;
   if(profile?.role!=="superadmin"&&user.app_metadata?.role!=="superadmin")return out({error:"Solo la cuenta principal puede consultar la configuración de almacenamiento."},403,origin);
   const {data:rawKey,error:keyError}=await admin.rpc("get_google_drive_encryption_key");if(keyError)throw keyError;
   let encryptionKeyValid=false;try{encryptionKeyValid=atob(rawKey).length===32}catch(_){}
   const config={
    client_id:!!Deno.env.get("GOOGLE_DRIVE_CLIENT_ID"),
    client_secret:!!Deno.env.get("GOOGLE_DRIVE_CLIENT_SECRET"),
    redirect_uri:!!Deno.env.get("GOOGLE_DRIVE_REDIRECT_URI"),
    token_encryption_key:encryptionKeyValid,
    token_encryption_key_exposed:rawKey===EXPOSED_KEY
   };
   const tableNames=["google_drive_oauth_states","google_drive_credentials","external_storage_connections"];
   const tableChecks=await Promise.all(tableNames.map(async name=>{const {error}=await admin.from(name).select("*",{head:true,count:"exact"}).limit(1);return {name,ok:!error}}));
   const ready=config.client_id&&config.client_secret&&config.redirect_uri&&config.token_encryption_key&&tableChecks.every(x=>x.ok)&&!config.token_encryption_key_exposed;
   return out({ready,config,tables:tableChecks,error:config.token_encryption_key_exposed?"La clave de cifrado anterior se compartió en el chat. Cámbiala en los secretos de Supabase antes de conectar cuentas.":undefined},ready?200:503,origin);
  }catch(e){console.error(e);return out({error:e instanceof Error?e.message:"No se pudo comprobar la configuración OAuth."},500,origin)}
 }
 if(req.method!=="POST")return out({error:"Método no permitido."},405,origin);
 try{
  const url=Deno.env.get("SUPABASE_URL")!,anon=Deno.env.get("SUPABASE_ANON_KEY")||Deno.env.get("SUPABASE_PUBLISHABLE_KEY")!,service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const auth=req.headers.get("Authorization")||"";if(!auth.startsWith("Bearer "))return out({error:"Inicia sesión."},401,origin);
  const userClient=createClient(url,anon,{global:{headers:{Authorization:auth}}});
  const {data:{user},error}=await userClient.auth.getUser();if(error||!user)return out({error:"Sesión no válida."},401,origin);
  const admin=createClient(url,service);
  const {data:profile,error:pe}=await admin.from("profiles").select("role").eq("id",user.id).maybeSingle();if(pe)throw pe;
  if(profile?.role!=="superadmin"&&user.app_metadata?.role!=="superadmin")return out({error:"Solo la cuenta principal puede conectar el almacenamiento."},403,origin);
  const slot=Number((await req.json()).slot);if(!Number.isInteger(slot)||slot<1||slot>4)return out({error:"Cuenta no válida."},400,origin);
  const clientId=Deno.env.get("GOOGLE_DRIVE_CLIENT_ID"),redirect=Deno.env.get("GOOGLE_DRIVE_REDIRECT_URI");
  const {data:encryptionKey,error:encryptionError}=await admin.rpc("get_google_drive_encryption_key");if(encryptionError||typeof encryptionKey!=="string")return out({error:"No se pudo recuperar la clave segura de cifrado desde Supabase Vault."},503,origin);if(encryptionKey===EXPOSED_KEY)return out({error:"La clave de cifrado anterior no es segura. Rótala antes de conectar cuentas."},503,origin);
  if(!clientId||!redirect)return out({error:"Falta configurar GOOGLE_DRIVE_CLIENT_ID y GOOGLE_DRIVE_REDIRECT_URI en los secretos de Supabase."},503,origin);
  const bytes=crypto.getRandomValues(new Uint8Array(32)),state=btoa(String.fromCharCode(...bytes)).replaceAll("+","-").replaceAll("/","_").replaceAll("=","");
  const {error:ie}=await admin.from("google_drive_oauth_states").insert({state,user_id:user.id,provider:providers[slot-1],expires_at:new Date(Date.now()+600000).toISOString()});if(ie)throw ie;
  const q=new URLSearchParams({client_id:clientId,redirect_uri:redirect,response_type:"code",access_type:"offline",prompt:"consent",include_granted_scopes:"true",scope:"openid email https://www.googleapis.com/auth/drive.file https://www.googleapis.com/auth/drive.metadata.readonly",state});
  return out({url:"https://accounts.google.com/o/oauth2/v2/auth?"+q},200,origin);
 }catch(e){console.error(e);return out({error:e instanceof Error?e.message:"Error interno."},500,origin)}
});