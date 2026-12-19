(() => {
  "use strict";
  if (window.__ALSUNNAH_FORUM__) return;
  window.__ALSUNNAH_FORUM__ = true;
  const $=id=>document.getElementById(id),db=()=>window.mezquitaSupabase;
  const t=value=>window.alsTranslateText?window.alsTranslateText(value):value;
  const MAX_FILE=50*1024*1024,RESUMABLE_AT=6*1024*1024;
  const SUPABASE_KEY="sb_publishable_ZWcnDolwodCyaJ6hm7EuqQ_Y3HMJcJf";
  const style=document.createElement("style");
  style.textContent=`
    .als-box{background:white;border:1px solid #e1e9e2;border-radius:16px;padding:14px;margin:14px 0}
    .als-box h3{color:#0a4d2c;margin:0 0 12px}
    .als-chat{display:flex;flex-direction:column;gap:12px;max-height:72vh;overflow:auto;padding:12px 9px;background:#e9f1e9;border-radius:16px;scroll-behavior:smooth}
    .als-post{position:relative;width:fit-content;max-width:94%;padding:13px 15px;border-radius:17px 17px 17px 5px;background:#fff;box-shadow:0 2px 5px #00000012;align-self:flex-start;overflow-wrap:anywhere}
    .als-post:before{content:"";position:absolute;left:-6px;bottom:0;border:7px solid transparent;border-bottom-color:#fff;border-right-color:#fff}
    .als-post.mine{align-self:flex-end;background:#d9fdd3;border-radius:17px 17px 5px 17px}
    .als-post.mine:before{left:auto;right:-6px;border-right-color:transparent;border-left-color:#d9fdd3}
    .als-meta{font-size:12px;color:#718075;margin-bottom:8px;display:flex;align-items:center;gap:8px;justify-content:space-between;flex-wrap:wrap}
    .als-meta strong{display:block;font-size:14px;color:#174c32;font-weight:800}
    .als-meta small{display:block;font-size:11px;color:#718075;margin-top:1px}
    .als-meta time{font-size:10px;white-space:nowrap;margin-left:auto}
    .als-body{white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.55;font-size:16px;color:#17231b}
    .als-post audio{width:min(320px,78vw);max-width:100%;margin-top:7px}
    .als-post img{display:block;max-width:min(320px,78vw);max-height:360px;object-fit:contain;border-radius:12px;margin-top:7px}
    .als-post .als-chat-avatar{width:42px;height:42px;min-width:42px;border-radius:50%;object-fit:cover;background:#e6eee7;border:2px solid #fff}
    .als-post .als-chat-avatar-fallback{width:42px;height:42px;min-width:42px;border-radius:50%;display:grid;place-items:center;background:#dcebe0;color:#14532d;font-size:18px;border:2px solid #fff}
    .als-sticker{font-size:48px;line-height:1.3}
    .als-delete{border:0;background:#f8e9e7;color:#9b342e;border-radius:8px;padding:4px 7px;font-size:11px}
    .als-compose{display:grid;gap:8px;margin-top:10px}
    .als-compose textarea{width:100%;box-sizing:border-box;padding:12px;border:1px solid #dce5dd;border-radius:12px;font:inherit;resize:vertical}
    .als-chat-actions{display:flex;gap:7px;flex-wrap:wrap}
    .als-chat-actions button,.als-stickers button{border:0;border-radius:10px;padding:9px 11px;background:#0a4d2c;color:white;font-weight:650}
    .als-chat-actions button.secondary{background:#e8eee9;color:#244431}
    .als-stickers{display:flex;gap:5px;flex-wrap:wrap;padding:8px;background:#f7faf7;border-radius:10px}
    .als-stickers button{font-size:23px;background:#fff;color:inherit;border:1px solid #e0e8e1}
    .als-forum-status{font-size:12px;color:#66736a;min-height:18px}
  `;document.head.appendChild(style);
  const el=(tag,cls,value)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(value!==undefined)n.textContent=value;return n};
  const status=message=>{const n=$("alsForumStatus");if(n)n.textContent=message};
  let loading=false,recorder=null,recorderStream=null,recordingChunks=[];
  function panel(){
    const section=$("community");if(!section||!section.querySelector(".member-directory"))return null;
    let root=$("alsCommunityExtras");if(root)return root;
    root=el("div");root.id="alsCommunityExtras";
    const forum=el("section","als-box");forum.append(el("h3","","💬 Chat grupal de la comunidad"));
    const chat=el("div","als-chat");chat.id="alsForumPosts";chat.setAttribute("aria-live","polite");
    const form=el("form","als-compose");form.id="alsForumForm";
    const input=el("textarea");input.id="alsForumText";input.rows=2;input.maxLength=4000;input.placeholder="Escribe un mensaje…";
    const file=el("input");file.type="file";file.id="alsForumFile";file.accept="audio/*,image/jpeg,image/png,image/webp,image/gif";file.hidden=true;
    const actions=el("div","als-chat-actions");
    const send=el("button","","Enviar");send.type="submit";
    const media=el("button","secondary","📎 Audio o imagen");media.type="button";media.onclick=()=>file.click();
    const record=el("button","secondary","🎙️ Grabar audio");record.type="button";
    const toggle=el("button","secondary","😊 Stickers");toggle.type="button";
    actions.append(media,record,toggle,send);
    const stickers=el("div","als-stickers");stickers.id="alsForumStickers";stickers.hidden=true;
    ["😀","😂","🥰","🤲","🕌","🌙","⭐","❤️","👍","👏","📿","📖","🌹","✨"].forEach(emoji=>{
      const b=el("button","",emoji);b.type="button";b.setAttribute("aria-label","Enviar sticker "+emoji);
      b.addEventListener("click",()=>void sendMessage({body:emoji,type:"sticker"}));stickers.append(b);
    });
    const statusNode=el("p","als-forum-status");statusNode.id="alsForumStatus";statusNode.setAttribute("role","status");
    form.append(input,file,actions,stickers,statusNode);forum.append(chat,form);root.append(forum);section.append(root);
    toggle.onclick=()=>{stickers.hidden=!stickers.hidden};
    record.onclick=()=>void toggleRecording(record);
    file.addEventListener("change",()=>{const selected=file.files?.[0];if(selected)void sendFile(selected);file.value=""});
    return root;
  }
  async function currentUser(){
    const c=db();if(!c)throw new Error("No se ha conectado con la comunidad.");
    const {data,error}=await c.auth.getUser();if(error||!data?.user)throw error||new Error("Inicia sesión para participar.");return data.user;
  }
  function ext(file){
    const map={"audio/webm":"webm","audio/ogg":"ogg","audio/mp4":"m4a","audio/mpeg":"mp3","audio/wav":"wav","image/jpeg":"jpg","image/png":"png","image/webp":"webp","image/gif":"gif"};
    return map[(file.type||"").toLowerCase()]||"bin";
  }
  async function uploadFile(file,user){
    if(file.size>MAX_FILE)throw new Error("El plan gratuito de almacenamiento admite archivos de hasta 50 MB por archivo.");
    if(!/^(audio\/(webm|ogg|mp4|mpeg|wav)|image\/(jpeg|png|webp|gif))$/.test(file.type||""))throw new Error("Formato de audio o imagen no admitido.");
    const c=db(),path=user.id+"/"+crypto.randomUUID()+"."+ext(file);
    if(file.size<=RESUMABLE_AT){
      const {error}=await c.storage.from("forum-media").upload(path,file,{contentType:file.type,upsert:false,cacheControl:"3600"});
      if(error)throw error;return path;
    }
    if(!window.tus?.Upload)throw new Error("No se ha cargado el módulo para archivos grandes. Recarga la aplicación.");
    const {data:sessionData,error:sessionError}=await c.auth.getSession();
    if(sessionError||!sessionData?.session)throw sessionError||new Error("La sesión ha caducado.");
    await new Promise((resolve,reject)=>{
      const upload=new window.tus.Upload(file,{
        endpoint:"https://faqfipofrexhbyhycjfq.storage.supabase.co/storage/v1/upload/resumable",
        retryDelays:[0,1000,3000,5000,10000],
        headers:{authorization:"Bearer "+sessionData.session.access_token,apikey:SUPABASE_KEY,"x-upsert":"false"},
        uploadDataDuringCreation:true,removeFingerprintOnSuccess:true,
        metadata:{bucketName:"forum-media",objectName:path,contentType:file.type,cacheControl:"3600"},
        chunkSize:6*1024*1024,onError:reject,
        onProgress:(sent,total)=>status("Subiendo archivo: "+Math.round(sent/total*100)+"%"),
        onSuccess:resolve
      });
      upload.start();
    });
    if(window.ALSDrivePool?.sync)void window.ALSDrivePool.sync("forum-media",path,file);
    return path;
  }
  async function sendMessage({body,type="text",file=null,pollForm=null}){
    const c=db();if(!c)return;
    const sendButton=$("alsForumForm")?.querySelector('button[type="submit"]');if(sendButton)sendButton.disabled=true;
    status(file?"Subiendo archivo…":"Enviando…");let path=null;
    try{
      const user=await currentUser();if(file)path=await uploadFile(file,user);
      const {data:post,error}=await c.from("forum_posts").insert({
        author_id:user.id,body:body||(type==="audio"?"🎙️ Mensaje de voz":"📷 Imagen"),
        message_type:type,attachment_path:path,attachment_mime:file?.type||null,attachment_size:file?.size||null
      }).select("id").single();if(error)throw error;
      if(pollForm&&window.ALSCommunityPolls){try{await window.ALSCommunityPolls.saveAttached("forum",post.id,pollForm);}catch(pollError){status("Mensaje enviado, pero no se pudo adjuntar la votación: "+(pollError.message||"Error desconocido."));}}
      if($("alsForumText"))$("alsForumText").value="";
      if($("alsForumStickers"))$("alsForumStickers").hidden=true;
      status("Mensaje enviado.");await render();
    }catch(error){
      if(path)await c.storage.from("forum-media").remove([path]);
      console.error("Chat:",error);status(error.message||"No se pudo enviar el mensaje.");
    }finally{if(sendButton)sendButton.disabled=false}
  }
  async function optimizeForumImage(file){
    if(!file?.type?.startsWith("image/")||file.type==="image/gif"||!window.createImageBitmap)return file;
    try{
      const bitmap=await createImageBitmap(file),scale=Math.min(1,1600/Math.max(bitmap.width,bitmap.height));
      const canvas=document.createElement("canvas");canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
      const context=canvas.getContext("2d");if(!context){bitmap.close?.();return file;}
      context.drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close?.();
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,"image/jpeg",0.82));
      return blob?new File([blob],(file.name.replace(/\\.[^.]+$/,"")||"imagen")+".jpg",{type:"image/jpeg",lastModified:Date.now()}):file;
    }catch(error){console.warn("No se pudo optimizar la imagen del foro:",error);return file;}
  }
  async function sendFile(file){if(file.type.startsWith("image/"))file=await optimizeForumImage(file);await sendMessage({body:file.type.startsWith("audio/")?"🎙️ Mensaje de voz":"",type:file.type.startsWith("audio/")?"audio":"image",file})}
  async function toggleRecording(button){
    if(recorder&&recorder.state==="recording"){button.disabled=true;recorder.stop();return}
    if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){status("Este navegador no permite grabar audio. Puedes adjuntar un archivo.");return}
    try{
      recorderStream=await navigator.mediaDevices.getUserMedia({audio:true});recordingChunks=[];recorder=new MediaRecorder(recorderStream);
      recorder.ondataavailable=e=>{if(e.data?.size)recordingChunks.push(e.data)};
      recorder.onstop=async()=>{
        const mime=(recorder.mimeType||"audio/webm").split(";")[0],blob=new Blob(recordingChunks,{type:mime});
        const file=new File([blob],"mensaje-voz."+ext({type:mime}),{type:mime});
        recorderStream?.getTracks().forEach(track=>track.stop());recorderStream=null;
        button.disabled=false;button.textContent="🎙️ Grabar audio";await sendFile(file);
      };
      recorder.start(500);button.textContent="⏹️ Terminar grabación";status("Grabando audio… pulsa otra vez para enviarlo.");
    }catch(error){recorderStream?.getTracks().forEach(track=>track.stop());recorderStream=null;status("No se pudo acceder al micrófono: "+error.message)}
  }
  async function loadForum(c,user){
    const box=$("alsForumPosts");if(!box)return;
    const {data,error}=await c.from("forum_posts").select("id,author_id,body,created_at,message_type,attachment_path,attachment_mime,attachment_size").order("created_at",{ascending:false}).limit(80);
    box.replaceChildren();if(error){box.append(el("p","","No se pudo cargar el chat: "+error.message));return}
    if(!data?.length){box.append(el("p","","El chat está vacío. ¡Empieza la conversación!"));return}
    const ids=[...new Set(data.map(p=>p.author_id).filter(Boolean))];
    const {data:profiles}=await c.from("profiles").select("id,first_name,last_name,display_name,display_name_ar,role,avatar_url").in("id",ids);
    const profilesById=new Map((profiles||[]).map(p=>[p.id,p]));
    const {data:roleRows, error:roleError}=await c.from("community_member_roles").select("user_id,role_slug").in("user_id",ids).in("role_slug",["imam","teacher"]);
    if(roleError)console.warn("No se pudieron cargar tratamientos del chat:",roleError.message);
    const titlesByMember=new Map();
    (roleRows||[]).forEach(row=>{if(!titlesByMember.has(row.user_id))titlesByMember.set(row.user_id,[]);titlesByMember.get(row.user_id).push(row.role_slug);});
    profilesById.forEach(profile=>{profile.communityRoles=titlesByMember.get(profile.id)||[];});
    const attachmentRecords=[];
    for(const post of [...data].reverse()){
      const article=el("article","als-post"+(post.author_id===user.id?" mine":""));
      article.dataset.itemId=post.id;
      const author=profilesById.get(post.author_id)||{};
      const identity=el("div");identity.style.cssText="display:flex;align-items:center;gap:8px;min-width:0";
      if(author.avatar_url){const avatar=el("img","als-chat-avatar");avatar.src=author.avatar_url;avatar.alt="";avatar.loading="lazy";identity.append(avatar);}else identity.append(el("span","als-chat-avatar-fallback","👤"));
      const authorText=el("span");
      const hasImam=author.communityRoles?.includes("imam"),hasTeacher=author.communityRoles?.includes("teacher");
      const authorName=([author.first_name,author.last_name].filter(Boolean).join(" ")||author.display_name||"Miembro");
      authorText.append(el("strong","",(hasImam||hasTeacher?"Sr. ":"")+authorName));
      if(author.display_name_ar||hasImam||hasTeacher)authorText.append(el("small","als-chat-arabic arabic-text",(hasImam?"الإمام ":hasTeacher?"الأستاذ ":"")+(author.display_name_ar||"")));
      const role=author.role==="admin"||author.role==="superadmin"?"Administrador":hasImam?"Imam":hasTeacher?"Profesor":author.role==="reciter"||author.role==="recitador"?"Recitador":"Miembro";
      authorText.append(el("small","",t(role)));identity.append(authorText);
      const meta=el("div","als-meta");meta.append(identity,el("time","",new Date(post.created_at).toLocaleString("es-ES",{dateStyle:"short",timeStyle:"short"})));
      if(post.author_id===user.id){const remove=el("button","als-delete","Eliminar");remove.type="button";remove.onclick=()=>void deleteMessage(post);meta.append(remove)}
      article.append(meta);
      if(post.message_type==="sticker")article.append(el("div","als-sticker",post.body));
      else if(post.attachment_path){
        const {data:signed,error:signedError}=await c.storage.from("forum-media").createSignedUrl(post.attachment_path,3600);
        if(!signedError&&signed?.signedUrl){
          if(post.message_type==="audio"){const audio=document.createElement("audio");audio.controls=true;audio.preload="none";audio.src=signed.signedUrl;article.append(audio)}
          else{const img=document.createElement("img");img.src=signed.signedUrl;img.alt="Imagen compartida en el chat";img.loading="lazy";article.append(img)}
        }else article.append(el("p","als-body","No se pudo cargar el archivo adjunto."));
        if(post.body&&post.body!=="📷 Imagen"){const caption=el("p","als-body",post.body);caption.dataset.alsTranslate="true";article.append(caption);}
      }else {const message=el("div","als-body",post.body);message.dataset.alsTranslate="true";article.append(message);}
      box.append(article);
      attachmentRecords.push({id:post.id,element:article});
    }
    if(window.ALSCommunityPolls)void window.ALSCommunityPolls.renderAttachments("forum",attachmentRecords);
    const targetId=new URLSearchParams(location.search).get("message");
    if(targetId){const target=box.querySelector('[data-item-id="'+CSS.escape(targetId)+'"]');if(target){target.scrollIntoView({behavior:"smooth",block:"center"});target.style.outline="2px solid #d5b65c";}}
    else box.scrollTop=box.scrollHeight;
    if(window.alsTranslateDynamicNodes)await window.alsTranslateDynamicNodes(box);
  }
  async function deleteMessage(post){
    if(!confirm(t("¿Eliminar este mensaje?")))return;
    const c=db();
    if(window.ALSCommunityPolls)await window.ALSCommunityPolls.removeAttached("forum",post.id);
    const {error}=await c.from("forum_posts").delete().eq("id",post.id);
    if(error){status("No se pudo eliminar: "+error.message);return}
    if(post.attachment_path)await c.storage.from("forum-media").remove([post.attachment_path]);
    await render();
  }
  async function render(){
    const c=db();if(!c||loading||!panel())return;loading=true;
    try{const user=await currentUser();await loadForum(c,user)}
    catch(error){console.error("Chat:",error);status(error.message)}
    finally{loading=false}
  }
  document.addEventListener("submit",event=>{
    if(event.target.id!=="alsForumForm")return;event.preventDefault();
    const body=$("alsForumText")?.value.trim();
    const pollQuestion=event.target.querySelector("[data-poll-question]")?.value.trim();
    if(body||pollQuestion)void sendMessage({body:body||"🗳️ Votación",type:"text",pollForm:event.target});
    else status("Escribe un mensaje, adjunta un archivo o añade una votación.");
  });
  function observe(){
    const section=$("community");if(!section)return;
    new MutationObserver(()=>{if(section.querySelector(".member-directory")&&!$("alsCommunityExtras"))void render()}).observe(section,{childList:true,subtree:true});
    if(section.querySelector(".member-directory"))void render();
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",observe,{once:true});else observe();
  document.addEventListener("click",event=>{if(event.target.closest('[data-go="community"],[data-go="forum"]'))setTimeout(()=>void render(),500)});
  db()?.auth?.onAuthStateChange((event,session)=>{if(session&&["SIGNED_IN","INITIAL_SESSION"].includes(event))setTimeout(()=>void render(),200)});
  const client=db();
  if(client?.channel)client.channel("alsunnah-forum-live").on("postgres_changes",{event:"*",schema:"public",table:"forum_posts"},()=>void render()).subscribe();
})();
