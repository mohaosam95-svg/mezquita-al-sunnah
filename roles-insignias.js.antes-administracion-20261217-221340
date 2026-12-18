(() => {
  "use strict";
  if (window.__ROLES_INSIGNIAS__) return;
  window.__ROLES_INSIGNIAS__ = true;

  const db = () => window.mezquitaSupabase;
  const $ = id => document.getElementById(id);
  const slug = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g,"")
    .toLowerCase().trim().replace(/[^a-z0-9]+/g,"-")
    .replace(/^-|-$/g,"").slice(0,40);

  const make = (tag, text, cls) => {
    const n = document.createElement(tag);
    if (text !== undefined) n.textContent = text;
    if (cls) n.className = cls;
    return n;
  };

  const style = make("style");
  style.textContent = `
    #roles-insignias .ri-box{border:1px solid #dfe8df;border-radius:13px;padding:13px;margin:12px 0}
    #roles-insignias input,#roles-insignias select{display:block;width:100%;padding:11px;margin:7px 0;border:1px solid #dce5dd;border-radius:9px;background:white}
    #roles-insignias button{margin:5px 5px 5px 0}
    #roles-insignias .ri-status{font-size:13px;overflow-wrap:anywhere}
    .ri-member-badges{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}
    .ri-member-badges img{width:30px;height:30px;object-fit:contain;border-radius:50%;border:1px solid #e6c875;background:#fff8df;padding:2px}
  `;
  document.head.append(style);

  async function getContext() {
    const client = db();
    if (!client) throw Error("Supabase no está conectado.");
    const {data:u,error:ue} = await client.auth.getUser();
    if (ue || !u.user) throw Error("Debes iniciar sesión.");
    const {data:p,error:pe} = await client.from("profiles")
      .select("id,role").eq("id",u.user.id).single();
    if (pe) throw pe;
    return {client,user:u.user,admin:
      ["admin","superadmin"].includes(p.role) ||
      ["admin","superadmin"].includes(u.user.app_metadata?.role)};
  }

  async function showBadges() {
    const client = db();
    if (!client) return;
    const cards = [...document.querySelectorAll("[data-member-id]")];
    if (!cards.length) return;
    const {data,error} = await client.from("member_badges")
      .select("member_id,community_badges(name,image_url)");
    if (error) { console.warn("Insignias:",error.message); return; }

    const grouped = {};
    (data || []).forEach(x => {
      if (!x.community_badges) return;
      (grouped[x.member_id] ||= []).push(x.community_badges);
    });

    cards.forEach(card => {
      card.querySelector(".ri-member-badges")?.remove();
      const badges = grouped[card.dataset.memberId] || [];
      if (!badges.length) return;
      const wrap = make("div",undefined,"ri-member-badges");
      badges.forEach(b => {
        const img = make("img");
        img.src = b.image_url;
        img.alt = b.name;
        img.title = b.name;
        wrap.append(img);
      });
      card.querySelector(".member-info")?.append(wrap);
    });
  }
  window.showCommunityBadges = showBadges;

  async function init() {
    const settings = $("settings");
    if (!settings || !db()) return;

    let panel = $("roles-insignias");
    if (!panel) {
      panel = make("div",undefined,"card");
      panel.id = "roles-insignias";
      panel.append(make("h3","🛡️ Roles e insignias"));
      panel.append(make("p","Crea roles, asigna responsabilidades y diseña insignias para los miembros.","muted"));
      settings.append(panel);
    }

    try {
      const ctx = await getContext();
      if (!ctx.admin) { panel.hidden = true; return; }
      panel.hidden = false;
      if (panel.dataset.ready) return;
      panel.dataset.ready = "1";

      const roleBox = make("div",undefined,"ri-box");
      roleBox.append(make("h4","Crear un rol"));
      const roleName = make("input");
      roleName.placeholder = "Nombre del rol (por ejemplo, Recitador)";
      const roleDesc = make("input");
      roleDesc.placeholder = "Descripción del rol";
      const roleColor = make("input");
      roleColor.type = "color";
      roleColor.value = "#0a4d2c";
      const createRole = make("button","＋ Crear rol","btn");
      const roleList = make("div");
      roleBox.append(roleName,roleDesc,make("label","Color del rol"),roleColor,createRole,roleList);
      panel.append(roleBox);

      const badgeBox = make("div",undefined,"ri-box");
      badgeBox.append(make("h4","Crear una insignia"));
      const badgeName = make("input");
      badgeName.placeholder = "Nombre de la insignia";
      const badgeDesc = make("input");
      badgeDesc.placeholder = "Descripción";
      const badgeImage = make("input");
      badgeImage.type = "file";
      badgeImage.accept = "image/png,image/jpeg,image/webp";
      const createBadge = make("button","Subir imagen y crear insignia","btn");
      const badgeList = make("div");
      badgeBox.append(badgeName,badgeDesc,badgeImage,createBadge,badgeList);
      panel.append(badgeBox);

      const assignBox = make("div",undefined,"ri-box");
      assignBox.append(make("h4","Asignar roles e insignias"));
      const member = make("select");
      const role = make("select");
      const assignRole = make("button","Asignar rol","btn");
      const badge = make("select");
      const assignBadge = make("button","Asignar insignia","btn");
      const removeBadge = make("button","Retirar insignia seleccionada","btn secondary");
      const status = make("p",undefined,"ri-status");
      assignBox.append(make("label","Miembro"),member,
        make("label","Rol"),role,assignRole,
        make("label","Insignia"),badge,assignBadge,removeBadge,status);
      panel.append(assignBox);

      let roles = [], badges = [];

      async function refresh() {
        const [r,m,b] = await Promise.all([
          ctx.client.from("community_roles").select("*").order("name"),
          ctx.client.from("profiles").select("id,first_name,last_name,display_name,role").order("first_name"),
          ctx.client.from("community_badges").select("*").order("name")
        ]);
        if (r.error) throw r.error;
        if (m.error) throw m.error;
        if (b.error) throw b.error;
        roles = r.data || [];
        badges = b.data || [];

        roleList.replaceChildren();
        roles.forEach(x => roleList.append(make("p",x.name+" · "+x.slug)));

        member.replaceChildren();
        (m.data || []).forEach(x => {
          const name = [x.first_name,x.last_name].filter(Boolean).join(" ") || x.display_name || "Miembro";
          const op = make("option",name);
          op.value = x.id;
          member.append(op);
        });

        role.replaceChildren();
        [["member","Miembro"],["admin","Administrador"],["reciter","Recitador"],
         ["imam","Imam"],["teacher","Profesor"],["volunteer","Voluntario"]]
          .forEach(([v,t]) => { const o=make("option",t);o.value=v;role.append(o); });
        roles.forEach(x => {const o=make("option",x.name);o.value=x.slug;role.append(o);});

        badge.replaceChildren();
        badgeList.replaceChildren();
        badges.forEach(x => {
          const op=make("option",x.name);op.value=x.id;badge.append(op);
          const row=make("div",undefined,"ri-box");
          const img=make("img");img.src=x.image_url;img.alt=x.name;
          img.style.cssText="width:38px;height:38px;object-fit:contain;vertical-align:middle";
          row.append(img,make("strong"," "+x.name));
          const del=make("button","Eliminar","btn danger");
          del.onclick=async()=>{
            if(!confirm("¿Eliminar esta insignia y sus asignaciones?"))return;
            const {error}=await ctx.client.from("community_badges").delete().eq("id",x.id);
            if(error){status.textContent=error.message;return;}
            await ctx.client.storage.from("badge-images").remove([x.storage_path]);
            await refresh();await showBadges();
          };
          row.append(del);badgeList.append(row);
        });
      }

      createRole.onclick=async()=>{
        const name=roleName.value.trim(), s=slug(name);
        if(name.length<2 || s.length<2){status.textContent="Escribe un nombre válido.";return;}
        const {error}=await ctx.client.from("community_roles").insert({
          name,slug:s,description:roleDesc.value.trim(),color:roleColor.value
        });
        if(error){status.textContent=error.message;return;}
        roleName.value="";roleDesc.value="";
        status.textContent="Rol creado.";
        await refresh();
      };

      createBadge.onclick=async()=>{
        const file=badgeImage.files?.[0],name=badgeName.value.trim();
        if(name.length<2 || !file){status.textContent="Escribe el nombre y selecciona una imagen.";return;}
        if(!["image/png","image/jpeg","image/webp"].includes(file.type) || file.size>5*1024*1024){
          status.textContent="Usa PNG, JPG o WebP de máximo 5 MB.";return;
        }
        const ext=file.type==="image/png"?"png":file.type==="image/webp"?"webp":"jpg";
        const path=(crypto.randomUUID?.() || Date.now()+"-"+Math.random().toString(16).slice(2))+"."+ext;
        const {error:uploadError}=await ctx.client.storage.from("badge-images")
          .upload(path,file,{contentType:file.type,upsert:false});
        if(uploadError){status.textContent=uploadError.message;return;}
        const {data:url}=ctx.client.storage.from("badge-images").getPublicUrl(path);
        const {error}=await ctx.client.from("community_badges").insert({
          name,description:badgeDesc.value.trim(),image_url:url.publicUrl,storage_path:path
        });
        if(error){
          await ctx.client.storage.from("badge-images").remove([path]);
          status.textContent=error.message;return;
        }
        badgeName.value="";badgeDesc.value="";badgeImage.value="";
        status.textContent="Insignia creada y fotografía subida.";
        await refresh();
      };

      assignRole.onclick=async()=>{
        if(!member.value)return;
        const {error}=await ctx.client.rpc("admin_set_member_role",{
          p_user_id:member.value,
          p_role:role.value
        });
        status.textContent=error
          ? "No se pudo asignar el rol: "+error.message
          : "Rol asignado correctamente.";
        if(!error)await refresh();
      };

      assignBadge.onclick=async()=>{
        if(!member.value || !badge.value)return;
        const {error}=await ctx.client.from("member_badges").upsert({
          member_id:member.value,badge_id:badge.value,assigned_by:ctx.user.id
        });
        status.textContent=error?error.message:"Insignia asignada.";
        if(!error)await showBadges();
      };

      removeBadge.onclick=async()=>{
        if(!member.value || !badge.value)return;
        const {error}=await ctx.client.from("member_badges").delete()
          .eq("member_id",member.value).eq("badge_id",badge.value);
        status.textContent=error?error.message:"Insignia retirada.";
        if(!error)await showBadges();
      };

      await refresh();
    } catch(e) {
      panel.hidden=false;
      const p=make("p","No se pudo cargar el gestor: "+e.message,"ri-status");
      panel.append(p);
      console.error(e);
    }
  }

  document.addEventListener("click",e=>{
    if(e.target.closest('[data-go="settings"]'))setTimeout(init,150);
  });
  window.addEventListener("load",()=>setTimeout(init,500));
  document.addEventListener("DOMContentLoaded",()=>setTimeout(init,500));
})();
