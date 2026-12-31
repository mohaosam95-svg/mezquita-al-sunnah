(() => {
  "use strict";
  if (window.__ALS_ADMIN_V2__) return;
  window.__ALS_ADMIN_V2__ = true;

  const $ = id => document.getElementById(id);
  const t = value => window.alsTranslateText ? window.alsTranslateText(value) : value;
  const el = (tag, text, cls) => {
    const n = document.createElement(tag);
    if (text !== undefined && text !== null) n.textContent = text;
    if (cls) n.className = cls;
    return n;
  };
  const slug = value => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);
  const client = () => window.mezquitaSupabase;
  const canonicalRole = value => value === "reciter" ? "recitador" : value;
  const builtInRoles = [
    ["member", "Miembro"], ["recitador", "Recitador"], ["imam", "Imam"],
    ["teacher", "Profesor"], ["volunteer", "Voluntario"]
  ];

  async function getContext() {
    const sb = client();
    if (!sb) throw new Error("Supabase no está conectado.");
    const { data: userData, error: userError } = await sb.auth.getUser();
    if (userError || !userData.user) throw new Error("Inicia sesión para continuar.");
    const user = userData.user;
    const { data: profile, error } = await sb.from("profiles")
      .select("id,role").eq("id", user.id).single();
    if (error) throw error;
    const role = profile?.role || user.app_metadata?.role || "member";
    return {
      sb, user, role,
      admin: ["admin", "superadmin"].includes(profile?.role) ||
        user.app_metadata?.role === "superadmin",
      root: role === "superadmin" || user.app_metadata?.role === "superadmin"
    };
  }

  function showToast(message) {
    let box = $("als-notification-toast");
    if (!box) {
      box = el("div");
      box.id = "als-notification-toast";
      box.style.cssText = "position:fixed;left:14px;right:14px;bottom:86px;z-index:999999;background:#123d29;color:#fff;padding:14px 16px;border-radius:14px;box-shadow:0 5px 25px #0003;font:14px system-ui;display:none";
      document.body.append(box);
    }
    box.textContent = message;
    box.style.display = "block";
    clearTimeout(box._hideTimer);
    box._hideTimer = setTimeout(() => { box.style.display = "none"; }, 9000);
  }

  async function initAdmin() {
    if (window.__ALS_ROLES_ADMIN_INIT_PROMISE__) return window.__ALS_ROLES_ADMIN_INIT_PROMISE__;
    const task = initAdminOnce();
    window.__ALS_ROLES_ADMIN_INIT_PROMISE__ = task;
    try { return await task; }
    finally {
      if (window.__ALS_ROLES_ADMIN_INIT_PROMISE__ === task)
        window.__ALS_ROLES_ADMIN_INIT_PROMISE__ = null;
    }
  }

  async function initAdminOnce() {
    const settings = $("settings");
    if (!settings || !client()) return;
    let panel = $("roles-insignias");
    if (!panel) {
      panel = el("div", undefined, "card");
      panel.id = "roles-insignias";
      const host = $("settingsPanelAdmin") || settings;
      host.append(panel);
    }
    try {
      const ctx = await getContext();
      if (!ctx.admin) { panel.hidden = true; return; }
      panel.hidden = false;
      if (panel.dataset.ready === "2") return;
      panel.dataset.ready = "2";
      panel.replaceChildren();

      const title = el("h3", "🛠️ Administración");
      const intro = el("p", "Gestiona roles, insignias y notificaciones de la comunidad.", "muted");
      const nav = el("div", undefined, "als-admin-tabs");
      const content = el("div", undefined, "als-admin-content");
      panel.append(title, intro, nav, content);

      const style = el("style");
      style.textContent = `
        #roles-insignias{margin:0}
        .als-admin-tabs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:12px 0}
        .als-admin-tabs button{border:1px solid #dce7df;border-radius:12px;padding:12px 6px;background:#fff;color:#164b30;font-weight:700}
        .als-admin-tabs button[aria-selected="true"]{background:#0a4d2c;color:#fff}
        .als-admin-view[hidden]{display:none!important}
        .als-admin-box{border:1px solid #e0e8e1;border-radius:13px;padding:13px;margin:12px 0;background:#fff}
        .als-admin-box h4{margin:0 0 10px}
        #roles-insignias input,#roles-insignias select,#roles-insignias textarea{display:block;width:100%;box-sizing:border-box;border:1px solid #d9e3da;border-radius:9px;padding:10px;margin:6px 0 10px;background:#fff;color:#17231b;font:inherit}
        #roles-insignias textarea{min-height:76px;resize:vertical}
        #roles-insignias label{font-size:13px;font-weight:700}
        #roles-insignias .btn{margin:4px 4px 4px 0}
        .als-admin-row{border:1px solid #e3eae4;border-radius:11px;padding:10px;margin:9px 0}
        .als-admin-row img{width:54px;height:54px;object-fit:contain;border-radius:10px;background:#f4f7f4;vertical-align:middle}
        .als-admin-status{font-size:13px;overflow-wrap:anywhere;min-height:18px}
        .als-admin-actions{display:flex;gap:7px;flex-wrap:wrap}
        .als-notice-preview{background:#f3f7f3;border-radius:10px;padding:10px;font-size:13px}
      `;
      document.head.append(style);

      const views = {};
      function addView(id, label) {
        const button = el("button", label);
        button.type = "button";
        button.setAttribute("aria-selected", "false");
        const view = el("section", undefined, "als-admin-view");
        view.hidden = true;
        views[id] = view;
        nav.append(button);
        content.append(view);
        button.addEventListener("click", () => {
          Object.entries(views).forEach(([key, node]) => {
            node.hidden = key !== id;
            nav.children[Object.keys(views).indexOf(key)].setAttribute("aria-selected", key === id ? "true" : "false");
          });
        });
        return view;
      }
      const rolesView = addView("roles", "👤 Roles");
      const badgesView = addView("badges", "🏅 Insignias");
      nav.children[0].click();

      const status = el("p", "", "als-admin-status");
      const box = (parent, heading) => {
        const b = el("div", undefined, "als-admin-box");
        b.append(el("h4", heading));
        parent.append(b);
        return b;
      };
      const field = (parent, labelText, type, placeholder) => {
        const label = el("label", labelText);
        const input = el(type === "textarea" ? "textarea" : type === "select" ? "select" : "input");
        if (type !== "textarea" && type !== "select") input.type = type || "text";
        if (placeholder) input.placeholder = placeholder;
        parent.append(label, input);
        return input;
      };
      const button = (parent, text, cls, handler) => {
        const b = el("button", text, "btn " + (cls || ""));
        b.type = "button";
        b.addEventListener("click", handler);
        parent.append(b);
        return b;
      };
      const setStatus = message => { status.textContent = message || ""; };
      content.append(status);

      // ROLES
      const createRoleBox = box(rolesView, "Crear rol");
      const newRoleName = field(createRoleBox, "Nombre del rol", "text", "Ej. Responsable de actividades");
      const newRoleDesc = field(createRoleBox, "Descripción (opcional)", "text", "Funciones del rol");
      const createRoleBtn = button(createRoleBox, "＋ Crear rol", "", async () => {
        const name = newRoleName.value.trim();
        const roleSlug = slug(name);
        if (name.length < 2 || roleSlug.length < 2) return setStatus("Escribe un nombre válido.");
        const { error } = await ctx.sb.from("community_roles").insert({
          name, slug: roleSlug, description: newRoleDesc.value.trim()
        });
        if (error) return setStatus("No se pudo crear el rol: " + error.message);
        newRoleName.value = ""; newRoleDesc.value = "";
        setStatus("Rol creado.");
        await refreshAll();
      });

      const assignRoleBox = box(rolesView, "Añadir rol a un miembro");
      const assignMember = field(assignRoleBox, "Miembro", "select");
      const assignRole = field(assignRoleBox, "Rol", "select");
      button(assignRoleBox, "＋ Añadir rol", "", async () => {
        if (!assignMember.value || !assignRole.value) return setStatus("Selecciona un miembro y un rol.");
        const targetId = assignMember.value;
        const ownRole = targetId === ctx.user.id;
        if (["admin", "superadmin"].includes(assignRole.value))
          return setStatus("Los permisos administrativos se gestionan por separado y no se pueden añadir aquí.");
        const { data: current, error: readError } = await ctx.sb.from("community_member_roles")
          .select("role_slug").eq("user_id", targetId);
        if (readError) return setStatus("No se pudieron consultar los roles actuales: " + readError.message);
        const roles = [...new Set([...(current || []).map(x => canonicalRole(x.role_slug)), canonicalRole(assignRole.value)])];
        const { error } = await ctx.sb.rpc(
          ownRole && ctx.root ? "admin_set_superadmin_own_community_roles" : "admin_set_member_roles",
          ownRole && ctx.root ? { p_roles: roles } : { p_user_id: targetId, p_roles: roles }
        );
        if (error) return setStatus("No se pudo añadir el rol: " + error.message);
        setStatus("Rol añadido sin retirar los demás roles.");
        await refreshAll();
        window.dispatchEvent(new CustomEvent("als:member-roles-changed"));
      });

      const removeRoleBox = box(rolesView, "Quitar rol a un miembro");
      const removeMember = field(removeRoleBox, "Miembro", "select");
      const removeRole = field(removeRoleBox, "Rol que quieres quitar", "select");
      button(removeRoleBox, "Quitar rol seleccionado", "secondary", async () => {
        const targetId = removeMember.value;
        if (!targetId || !removeRole.value) return setStatus("Selecciona el miembro y el rol.");
        const ownRole = targetId === ctx.user.id;
        const { data: current, error: readError } = await ctx.sb.from("community_member_roles")
          .select("role_slug").eq("user_id", targetId);
        if (readError) return setStatus("No se pudieron consultar los roles actuales: " + readError.message);
        const wanted = canonicalRole(removeRole.value);
        const roles = (current || []).map(x => canonicalRole(x.role_slug)).filter(x => x !== wanted);
        if (roles.length === (current || []).length) return setStatus("Ese miembro no tiene asignado ese rol.");
        const { error } = await ctx.sb.rpc(
          ownRole && ctx.root ? "admin_set_superadmin_own_community_roles" : "admin_set_member_roles",
          ownRole && ctx.root ? { p_roles: roles } : { p_user_id: targetId, p_roles: roles }
        );
        if (error) return setStatus("No se pudo quitar el rol: " + error.message);
        setStatus("Rol retirado; los demás roles se han conservado.");
        await refreshAll();
        window.dispatchEvent(new CustomEvent("als:member-roles-changed"));
      });

      const rolesListBox = box(rolesView, "Roles creados");
      const rolesList = el("div");
      rolesListBox.append(rolesList);

      const deleteMemberBox = box(rolesView, "Eliminar miembro");
      const deleteMemberSelect = field(deleteMemberBox, "Miembro", "select");
      button(deleteMemberBox, "Eliminar cuenta del miembro", "danger", async () => {
        const id = deleteMemberSelect.value;
        const row = members.find(x => x.id === id);
        if (!row) return setStatus("Selecciona un miembro.");
        const name = [row.first_name, row.last_name].filter(Boolean).join(" ") || row.display_name || "este miembro";
        if (!confirm(t("¿Eliminar definitivamente la cuenta de " + name + "? Esta acción no se puede deshacer."))) return;
        const { data, error } = await ctx.sb.functions.invoke("admin-delete-member", { body: { userId: id } });
        if (error) return setStatus("No se pudo eliminar: " + error.message);
        if (data?.error) return setStatus(data.error);
        setStatus(data?.message || "Miembro eliminado.");
        await refreshAll();
      });

      // INSIGNIAS
      const createBadgeBox = box(badgesView, "Crear insignia con fotografía");
      const badgeName = field(createBadgeBox, "Nombre de la insignia", "text", "Ej. Colaborador");
      const badgeDescription = field(createBadgeBox, "Descripción", "text", "Qué reconoce esta insignia");
      const badgeFile = field(createBadgeBox, "Fotografía de la insignia (PNG, JPG o WebP)", "file");
      badgeFile.accept = "image/png,image/jpeg,image/webp";
      const createBadgeBtn = button(createBadgeBox, "Subir foto y crear insignia", "", async () => {
        const file = badgeFile.files?.[0], name = badgeName.value.trim();
        if (name.length < 2 || !file) return setStatus("Escribe el nombre y selecciona una fotografía.");
        if (!["image/png", "image/jpeg", "image/webp"].includes(file.type) || file.size > 5 * 1024 * 1024)
          return setStatus("La imagen debe ser PNG, JPG o WebP y pesar como máximo 5 MB.");
        createBadgeBtn.disabled = true;
        try {
          const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
          const path = (crypto.randomUUID ? crypto.randomUUID() : Date.now() + "-" + Math.random().toString(16).slice(2)) + "." + ext;
          const { error: uploadError } = await ctx.sb.storage.from("badge-images")
            .upload(path, file, { contentType: file.type, upsert: false });
          if (uploadError) throw uploadError;
          const { data: publicData } = ctx.sb.storage.from("badge-images").getPublicUrl(path);
          const { error } = await ctx.sb.from("community_badges").insert({
            name, description: badgeDescription.value.trim(),
            image_url: publicData.publicUrl, storage_path: path
          });
          if (error) {
            await ctx.sb.storage.from("badge-images").remove([path]);
            throw error;
          }
          badgeName.value = ""; badgeDescription.value = ""; badgeFile.value = "";
          setStatus("Insignia creada y fotografía guardada.");
          await refreshAll();
        } catch (error) {
          setStatus("No se pudo crear la insignia: " + error.message);
        } finally { createBadgeBtn.disabled = false; }
      });

      const assignBadgeBox = box(badgesView, "Asignar o quitar insignia");
      const badgeMember = field(assignBadgeBox, "Miembro", "select");
      const badgeChoice = field(assignBadgeBox, "Insignia", "select");
      button(assignBadgeBox, "Asignar insignia", "", async () => {
        if (!badgeMember.value || !badgeChoice.value) return setStatus("Selecciona un miembro y una insignia.");
        const { error } = await ctx.sb.from("member_badges").upsert({
          member_id: badgeMember.value, badge_id: badgeChoice.value, assigned_by: ctx.user.id
        });
        if (error) return setStatus("No se pudo asignar: " + error.message);
        const selectedBadge=badges.find(item=>item.id===badgeChoice.value);
        const message="¡Enhorabuena! Has conseguido la insignia "+(selectedBadge?.name||"especial")+". "+(selectedBadge?.description||"Tu esfuerzo, constancia y compromiso son valiosos. Sigue así; que Allah te mantenga firme y te conceda barakah.");
        const {error:celebrationError}=await ctx.sb.from("member_badge_celebrations").insert({
          member_id:badgeMember.value,badge_id:badgeChoice.value,assigned_by:ctx.user.id,message
        });
        if(celebrationError) return setStatus("Insignia asignada, pero no se pudo crear el reconocimiento: "+celebrationError.message);
        setStatus("Insignia asignada. El miembro verá su reconocimiento la próxima vez que entre.");
        document.dispatchEvent(new CustomEvent("als:member-badges-changed"));
        await refreshAll();
      });
      button(assignBadgeBox, "Quitar insignia al miembro", "secondary", async () => {
        if (!badgeMember.value || !badgeChoice.value) return setStatus("Selecciona un miembro y una insignia.");
        const { error } = await ctx.sb.from("member_badges").delete()
          .eq("member_id", badgeMember.value).eq("badge_id", badgeChoice.value);
        if (error) return setStatus("No se pudo quitar: " + error.message);
        setStatus("Insignia retirada.");
        document.dispatchEvent(new CustomEvent("als:member-badges-changed"));
        await refreshAll();
      });

      const badgesListBox = box(badgesView, "Insignias configuradas");
      const badgesList = el("div");
      badgesListBox.append(badgesList);

      let members = [], roles = [], badges = [];
      const memberName = row => [row.first_name, row.last_name].filter(Boolean).join(" ") || row.display_name || "Miembro";
      const fillSelect = (select, items, labelFn, valueFn) => {
        select.replaceChildren();
        items.forEach(item => {
          const option = el("option", labelFn(item));
          option.value = valueFn(item);
          select.append(option);
        });
      };

      async function refreshAll() {
        const [memberResult, roleResult, badgeResult] = await Promise.all([
          ctx.sb.from("profiles").select("id,first_name,last_name,display_name,role").order("first_name"),
          ctx.sb.from("community_roles").select("id,name,slug,description").order("name"),
          ctx.sb.from("community_badges").select("id,name,description,image_url,storage_path").order("name")
        ]);
        if (memberResult.error) throw memberResult.error;
        if (roleResult.error) throw roleResult.error;
        if (badgeResult.error) throw badgeResult.error;
        members = [...new Map((memberResult.data || []).filter(member => member?.id).map(member => [member.id, member])).values()];
        roles = roleResult.data || [];
        badges = badgeResult.data || [];

        const memberLabel = x => memberName(x) + " · " + (x.role || "member");
        [assignMember, removeMember, badgeMember].forEach(s => fillSelect(s, members, memberLabel, x => x.id));
        fillSelect(deleteMemberSelect, members.filter(x => x.id !== ctx.user.id), memberLabel, x => x.id);

        const availableRoles = [...builtInRoles];
        if (ctx.root) availableRoles.push(["admin", "Administrador"]);
        roles.forEach(r => availableRoles.push([r.slug, r.name]));
        [assignRole, removeRole].forEach(s => fillSelect(s, availableRoles, x => x[1], x => x[0]));

        rolesList.replaceChildren();
        roles.forEach(roleRow => {
          const row = el("div", undefined, "als-admin-row");
          const nameInput = el("input"); nameInput.value = roleRow.name; nameInput.setAttribute("aria-label", "Nombre del rol");
          const descInput = el("input"); descInput.value = roleRow.description || ""; descInput.placeholder = "Descripción";
          const save = el("button", "Guardar cambios", "btn secondary");
          save.type = "button";
          save.onclick = async () => {
            const name = nameInput.value.trim();
            if (name.length < 2) return setStatus("El nombre del rol es demasiado corto.");
            const { error } = await ctx.sb.from("community_roles").update({ name, description: descInput.value.trim() }).eq("id", roleRow.id);
            if (error) setStatus("No se pudo editar el rol: " + error.message);
            else { setStatus("Rol actualizado."); await refreshAll(); }
          };
          const del = el("button", "Eliminar rol", "btn danger");
          del.type = "button";
          del.onclick = async () => {
            if (!confirm(t("¿Eliminar el rol " + roleRow.name + "? Los miembros que lo tengan volverán a Miembro."))) return;
            const assigned = members.filter(m => m.role === roleRow.slug);
            for (const m of assigned) {
              const ownRole = m.id === ctx.user.id;
              const { error } = await ctx.sb.rpc(
                ownRole ? "admin_set_superadmin_own_community_role" : "admin_set_member_role",
                ownRole ? { p_role: "member" } : { p_user_id: m.id, p_role: "member" }
              );
              if (error) return setStatus("No se pudo retirar el rol a " + memberName(m) + ": " + error.message);
            }
            const { error } = await ctx.sb.from("community_roles").delete().eq("id", roleRow.id);
            if (error) setStatus("No se pudo eliminar el rol: " + error.message);
            else { setStatus("Rol eliminado."); await refreshAll(); }
          };
          row.append(nameInput, descInput, save, del);
          rolesList.append(row);
        });
        if (!roles.length) rolesList.append(el("p", "Todavía no hay roles personalizados.", "muted"));

        fillSelect(badgeChoice, badges, x => x.name, x => x.id);
        badgesList.replaceChildren();
        badges.forEach(badgeRow => {
          const row = el("div", undefined, "als-admin-row");
          const img = el("img"); img.src = badgeRow.image_url; img.alt = badgeRow.name;
          const nameInput = el("input"); nameInput.value = badgeRow.name; nameInput.setAttribute("aria-label", "Nombre de insignia");
          const descInput = el("input"); descInput.value = badgeRow.description || ""; descInput.placeholder = "Descripción";
          const imageInput = el("input"); imageInput.type = "file"; imageInput.accept = "image/png,image/jpeg,image/webp";
          const save = el("button", "Guardar edición", "btn secondary");
          save.type = "button";
          save.onclick = async () => {
            const name = nameInput.value.trim();
            if (name.length < 2) return setStatus("El nombre de la insignia es demasiado corto.");
            try {
              let imageUrl = badgeRow.image_url, storagePath = badgeRow.storage_path;
              const file = imageInput.files?.[0];
              if (file) {
                if (!["image/png", "image/jpeg", "image/webp"].includes(file.type) || file.size > 5 * 1024 * 1024)
                  return setStatus("La imagen debe ser PNG, JPG o WebP y pesar como máximo 5 MB.");
                const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
                const newPath = (crypto.randomUUID ? crypto.randomUUID() : Date.now() + "") + "." + ext;
                const { error: uploadError } = await ctx.sb.storage.from("badge-images").upload(newPath, file, { contentType: file.type });
                if (uploadError) throw uploadError;
                imageUrl = ctx.sb.storage.from("badge-images").getPublicUrl(newPath).data.publicUrl;
                storagePath = newPath;
              }
              const { error } = await ctx.sb.from("community_badges").update({
                name, description: descInput.value.trim(), image_url: imageUrl, storage_path: storagePath
              }).eq("id", badgeRow.id);
              if (error) throw error;
              if (storagePath !== badgeRow.storage_path) await ctx.sb.storage.from("badge-images").remove([badgeRow.storage_path]);
              setStatus("Insignia actualizada.");
              await refreshAll();
              if (window.showCommunityBadges) await window.showCommunityBadges();
            } catch (error) { setStatus("No se pudo editar la insignia: " + error.message); }
          };
          const del = el("button", "Eliminar insignia", "btn danger");
          del.type = "button";
          del.onclick = async () => {
            if (!confirm(t("¿Eliminar la insignia y retirarla de todos los miembros?"))) return;
            const { error: assignmentError } = await ctx.sb.from("member_badges").delete().eq("badge_id", badgeRow.id);
            if (assignmentError) return setStatus(assignmentError.message);
            const { error } = await ctx.sb.from("community_badges").delete().eq("id", badgeRow.id);
            if (error) return setStatus(error.message);
            await ctx.sb.storage.from("badge-images").remove([badgeRow.storage_path]);
            setStatus("Insignia eliminada.");
            await refreshAll();
            if (window.showCommunityBadges) await window.showCommunityBadges();
          };
          row.append(img, nameInput, descInput, imageInput, save, del);
          badgesList.append(row);
        });
        if (!badges.length) badgesList.append(el("p", "Todavía no hay insignias creadas.", "muted"));
      }

      await refreshAll();
    } catch (error) {
      // Si no se puede verificar el rol, se falla de forma cerrada:
      // nunca mostrar controles administrativos ante un error de permisos/red.
      panel.hidden = true;
      panel.replaceChildren();
      console.error("No se pudo verificar/cargar Administración:", error);
    }
  }

  async function updateBadgesOnMembers() {
    const sb = client();
    if (!sb) return;
    const cards = [...document.querySelectorAll("[data-member-id]")];
    if (!cards.length) return;
    const { data, error } = await sb.from("member_badges")
      .select("member_id,community_badges(name,image_url)");
    if (error) return;
    const grouped = {};
    (data || []).forEach(row => {
      if (row.community_badges) (grouped[row.member_id] ||= []).push(row.community_badges);
    });
    cards.forEach(card => {
      card.querySelector(".ri-member-badges")?.remove();
      const list = grouped[card.dataset.memberId] || [];
      if (!list.length) return;
      const wrap = el("div", undefined, "ri-member-badges");
      wrap.style.cssText = "display:flex;gap:5px;flex-wrap:wrap;margin-top:7px";
      list.forEach(badge => {
        const img = el("img");
        img.src = badge.image_url; img.alt = badge.name; img.title = badge.name;
        img.style.cssText = "width:30px;height:30px;object-fit:contain;border-radius:50%;border:1px solid #e6c875;background:#fff8df;padding:2px";
        wrap.append(img);
      });
      card.querySelector(".member-info")?.append(wrap);
    });
  }
  window.showCommunityBadges = updateBadgesOnMembers;

  function boot() {
    initAdmin();
    const sb = client();
    if (sb?.auth?.onAuthStateChange) {
      sb.auth.onAuthStateChange(() => {
        window.__ALS_NOTIFICATION_SCHEDULER__ = false;
            initAdmin();
      });
    }
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
  document.addEventListener("click", event => {
    if (event.target.closest('[data-go="settings"]')) setTimeout(initAdmin, 250);
  });
})();
