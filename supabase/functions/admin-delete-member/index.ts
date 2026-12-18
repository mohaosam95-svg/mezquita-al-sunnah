import { createClient } from "npm:@supabase/supabase-js@2";
const cors = {"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS","Content-Type":"application/json"};
const reply=(status:number,body:Record<string,unknown>)=>new Response(JSON.stringify(body),{status,headers:cors});
Deno.serve(async(req:Request)=>{
  if(req.method==="OPTIONS")return new Response("ok",{headers:cors});
  if(req.method!=="POST")return reply(405,{error:"Método no permitido."});
  const authHeader=req.headers.get("Authorization");
  if(!authHeader)return reply(401,{error:"Falta la sesión."});
  const url=Deno.env.get("SUPABASE_URL"),anonKey=Deno.env.get("SUPABASE_ANON_KEY"),serviceKey=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if(!url||!anonKey||!serviceKey)return reply(500,{error:"Configuración del servidor incompleta."});
  const callerClient=createClient(url,anonKey,{global:{headers:{Authorization:authHeader}},auth:{persistSession:false,autoRefreshToken:false}});
  const adminClient=createClient(url,serviceKey,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data:callerData,error:callerError}=await callerClient.auth.getUser();
  const caller=callerData?.user;
  if(callerError||!caller)return reply(401,{error:"Sesión no válida."});
  const {data:callerProfile,error:callerProfileError}=await adminClient.from("profiles").select("role").eq("id",caller.id).maybeSingle();
  if(callerProfileError)return reply(500,{error:"No se pudo verificar el administrador."});
  async function auditDelete(targetId: string | null, status: "success" | "failed", reason?: string) {
    const { error } = await adminClient.from("admin_logs").insert({
      actor_id: caller.id,
      action: "delete_member",
      target_type: "member",
      target_id: targetId,
      details: {
        status,
        source: "admin_delete_member",
        ...(reason ? { reason } : {}),
      },
    });
    if (error) console.error("No se pudo guardar el registro de eliminación:", error.message);
  }
  const callerRole=callerProfile?.role||"member";
  const isRoot=callerRole==="superadmin"||caller.app_metadata?.role==="superadmin";
  if(!isRoot&&callerRole!=="admin")return reply(403,{error:"Solo los administradores pueden eliminar miembros."});
  let body:{userId?:string};try{body=await req.json();}catch{return reply(400,{error:"Solicitud no válida."});}
  const targetId=String(body.userId||"");
  if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(targetId)){await auditDelete(null,"failed","invalid_target_id");return reply(400,{error:"Miembro no válido."});}
  if(targetId===caller.id){await auditDelete(targetId,"failed","self_deletion_blocked");return reply(400,{error:"No puedes eliminar tu propia cuenta desde Administración."});}
  const {data:target,error:targetError}=await adminClient.from("profiles").select("id,role,display_name,first_name,last_name").eq("id",targetId).maybeSingle();
  if(targetError){await auditDelete(targetId,"failed","target_lookup_failed");return reply(500,{error:"No se pudo consultar el miembro."});}
  if(!target){await auditDelete(targetId,"failed","target_not_found");return reply(404,{error:"El miembro ya no existe."});}
  const {data:targetAuth,error:targetAuthError}=await adminClient.auth.admin.getUserById(targetId);
  if(targetAuthError||!targetAuth?.user){await auditDelete(targetId,"failed","auth_user_lookup_failed");return reply(500,{error:"No se pudo comprobar la cuenta del miembro."});}
  const targetIsRoot=target.role==="superadmin"||targetAuth.user.app_metadata?.role==="superadmin";
  if(targetIsRoot){await auditDelete(targetId,"failed","protected_superadmin");return reply(403,{error:"No se puede eliminar al administrador principal."});}
  if((target.role==="admin"||targetAuth.user.app_metadata?.role==="admin")&&!isRoot){await auditDelete(targetId,"failed","protected_admin_account");return reply(403,{error:"Solo el administrador principal puede eliminar a otro administrador."});}
  const updates=await Promise.all([
    adminClient.from("visits").update({recorded_by:null}).eq("recorded_by",targetId),
    adminClient.from("announcements").update({created_by:null}).eq("created_by",targetId),
    adminClient.from("events").update({created_by:null}).eq("created_by",targetId),
    adminClient.from("admin_logs").update({actor_id:null}).eq("actor_id",targetId),
    adminClient.from("reciter_media").update({created_by:caller.id}).eq("created_by",targetId),
    adminClient.from("member_badges").update({assigned_by:caller.id}).eq("assigned_by",targetId)
  ]);
  const failed=updates.find(x=>x.error);
  if(failed?.error){await auditDelete(targetId,"failed","related_records_update_failed");return reply(500,{error:"No se pudieron preparar los registros relacionados: "+failed.error.message});}
  // Elimina primero los archivos públicos del miembro para no dejar
  // fotografías o grabaciones accesibles después de borrar su cuenta.
  const {data:mediaRows,error:mediaRowsError}=await adminClient
    .from("reciter_media").select("storage_path").eq("reciter_id",targetId);
  if(mediaRowsError){await auditDelete(targetId,"failed","reciter_media_lookup_failed");return reply(500,{error:"No se pudieron consultar los archivos del recitador."});}
  const mediaPaths=(mediaRows||[]).map(row=>row.storage_path).filter((path):path is string=>typeof path==="string"&&path.length>0);

  const {data:avatarFiles,error:avatarListError}=await adminClient
    .storage.from("avatars").list(targetId,{limit:1000});
  if(avatarListError){await auditDelete(targetId,"failed","avatar_lookup_failed");return reply(500,{error:"No se pudieron consultar las fotografías del miembro."});}
  const avatarPaths=(avatarFiles||[])
    .filter(file=>file.name&&file.id)
    .map(file=>targetId+"/"+file.name);

  if(mediaPaths.length){
    const {error}=await adminClient.storage.from("reciter-media").remove(mediaPaths);
    if(error){await auditDelete(targetId,"failed","reciter_media_delete_failed");return reply(500,{error:"No se pudieron eliminar los archivos del recitador: "+error.message});}
  }
  if(avatarPaths.length){
    const {error}=await adminClient.storage.from("avatars").remove(avatarPaths);
    if(error){await auditDelete(targetId,"failed","avatar_delete_failed");return reply(500,{error:"No se pudieron eliminar las fotografías del miembro: "+error.message});}
  }
  const {error:deleteError}=await adminClient.auth.admin.deleteUser(targetId);
  if(deleteError){await auditDelete(targetId,"failed","auth_user_delete_failed");return reply(500,{error:"No se pudo eliminar la cuenta: "+deleteError.message});}
  await auditDelete(targetId,"success");
  return reply(200,{ok:true,message:"Miembro eliminado correctamente."});
});