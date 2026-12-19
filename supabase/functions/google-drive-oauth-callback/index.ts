import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const target="https://mezquita-al-sunnah-control.vercel.app/conexiones.html";
const providers=["google_drive_1","google_drive_2","google_drive_3","google_drive_4","google_drive_5"];
const EXPOSED_KEY="ps9DXO/JGHvywggxoYKPmwVNUfHqcLMYZD98TWgnydQ=";
const go=(status:string,slot?:number,msg?:string)=>{const u=new URL(target);u.searchParams.set("drive_oauth",status);if(slot)u.searchParams.set("drive_slot",String(slot));if(msg)u.searchParams.set("drive_message",msg.slice(0,160));return Response.redirect(u.toString(),303)};
const dec=(s:string)=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)),enc=(b:Uint8Array)=>btoa(String.fromCharCode(...b));
Deno.serve(async req=>{
 try{
  const u=new URL(req.url),code=u.searchParams.get("code"),state=u.searchParams.get("state");
  if(u.searchParams.has("error"))return go("error",undefined,"Google canceló o rechazó el acceso.");
  if(!code||!state)return new Response("Faltan parámetros OAuth.",{status:400});
  const admin=createClient(Deno.env.get("SUPABASE_URL")!,Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const {data:raw,error:keyError}=await admin.rpc("get_google_drive_encryption_key");if(keyError||typeof raw!=="string")throw new Error("No se pudo recuperar la clave segura de cifrado desde Supabase Vault.");if(raw===EXPOSED_KEY)throw new Error("La clave de cifrado de Drive no es segura. Rótala antes de conectar cuentas.");
  const {data:st,error:se}=await admin.from("google_drive_oauth_states").select("provider,expires_at,consumed_at").eq("state",state).maybeSingle();
  if(se||!st||st.consumed_at||Date.parse(st.expires_at)<Date.now())return new Response("Estado OAuth no válido o caducado. Inicia de nuevo desde el panel.",{status:400});
  const {data:claimed,error:ce}=await admin.from("google_drive_oauth_states").update({consumed_at:new Date().toISOString()}).eq("state",state).is("consumed_at",null).select("provider").maybeSingle();
  if(ce||!claimed)return new Response("Autorización ya utilizada.",{status:409});
  const cid=Deno.env.get("GOOGLE_DRIVE_CLIENT_ID")!,secret=Deno.env.get("GOOGLE_DRIVE_CLIENT_SECRET")!,redirect="https://faqfipofrexhbyhycjfq.supabase.co/functions/v1/google-drive-oauth-callback";
  const tr=await fetch("https://oauth2.googleapis.com/token",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:new URLSearchParams({code,client_id:cid,client_secret:secret,redirect_uri:redirect,grant_type:"authorization_code"})});
  const token=await tr.json();if(!tr.ok)throw new Error("Google rechazó el código: "+(token.error_description||token.error||"error"));
  if(!token.refresh_token)throw new Error("Google no entregó autorización permanente. Revoca el acceso previo de esta aplicación en esa cuenta y vuelve a conectar.");
  const headers={Authorization:"Bearer "+token.access_token};
  const [ur,ar]=await Promise.all([fetch("https://www.googleapis.com/oauth2/v3/userinfo",{headers}),fetch("https://www.googleapis.com/drive/v3/about?fields=user(emailAddress),storageQuota(limit,usage)",{headers})]);
  const info=await ur.json(),about=await ar.json();if(!ur.ok)throw new Error("No se pudo identificar la cuenta Google.");if(!ar.ok)throw new Error("No se pudo consultar la cuota Drive: "+(about.error?.message||"error API"));
  const accountEmail=String(info.email||about.user?.emailAddress||"").trim().toLowerCase();if(accountEmail==="mohaosam95@gmail.com")throw new Error("Esta cuenta está excluida del almacenamiento. Elige otra cuenta Google.");
  
  const kb=dec(raw);if(kb.length!==32)throw new Error("La clave de cifrado debe ser Base64 de 32 bytes.");
  const key=await crypto.subtle.importKey("raw",kb,{name:"AES-GCM"},false,["encrypt"]),iv=crypto.getRandomValues(new Uint8Array(12));
  const cipher=await crypto.subtle.encrypt({name:"AES-GCM",iv},key,new TextEncoder().encode(token.refresh_token));
  const quota=about.storageQuota||{},total=quota.limit==null?null:Number(quota.limit),used=quota.usage==null?null:Number(quota.usage),provider=st.provider;
  const {error:cred}=await admin.from("google_drive_credentials").upsert({provider,refresh_token_ciphertext:enc(new Uint8Array(cipher)),refresh_token_iv:enc(iv),scopes:String(token.scope||"").split(" "),token_updated_at:new Date().toISOString()});if(cred)throw cred;
  const {error:conn}=await admin.from("external_storage_connections").upsert({provider,status:"connected",connected_account:info.email||about.user?.emailAddress||"Cuenta Google",total_bytes:total,used_bytes:used,remaining_bytes:total==null||used==null?null:Math.max(0,total-used),quota_state:total==null?"Cuota no comunicada":"Cuota consultada",last_sync_at:new Date().toISOString(),last_error:null,connected_at:new Date().toISOString(),token_expires_at:new Date(Date.now()+Number(token.expires_in||3600)*1000).toISOString()},{onConflict:"provider"});if(conn)throw conn;
  return go("connected",providers.indexOf(provider)+1);
 }catch(e){console.error(e);return go("error",undefined,e instanceof Error?e.message:"Error de conexión")}
});