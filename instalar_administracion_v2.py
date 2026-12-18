#!/usr/bin/env python
# Instalador de Administración y categorías de Ajustes - Mezquita Al-Sunnah
from pathlib import Path
from datetime import datetime
import re, subprocess, sys

ROOT = Path(__file__).resolve().parent
INDEX = ROOT / "index.html"
ROLES = ROOT / "roles-insignias.js"
CATEGORIES = ROOT / "ajustes-categorias.js"

ROLES_JS = r"""(() => {
  "use strict";
  if (window.__ALS_ADMIN_V2__) return;
  window.__ALS_ADMIN_V2__ = true;

  const $ = id => document.getElementById(id);
  const el = (tag, text, cls) => {
    const n = document.createElement(tag);
    if (text !== undefined && text !== null) n.textContent = text;
    if (cls) n.className = cls;
    return n;
  };
  const slug = value => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);
  const client = () => window.mezquitaSupabase;
  const builtInRoles = [
    ["member", "Miembro"], ["reciter", "Recitador"], ["imam", "Imam"],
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
      admin: ["admin", "superadmin"].includes(role) ||
        ["admin", "superadmin"].includes(user.app_metadata?.role),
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

  function nextOccurrence(row, now) {
    const base = new Date(row.scheduled_at);
    if (Number.isNaN(base.getTime())) return null;
    const candidate = new Date(base);
    let key = "once";
    if (row.repeat_rule === "once") {
      if (candidate <= now) return null;
    } else if (row.repeat_rule === "daily") {
      candidate.setFullYear(now.getFullYear(), now.getMonth(), now.getDate());
      if (candidate <= now) candidate.setDate(candidate.getDate() + 1);
      key = candidate.getFullYear() + "-" + candidate.getMonth() + "-" + candidate.getDate();
    } else if (row.repeat_rule === "weekly") {
      const days = (base.getDay() - now.getDay() + 7) % 7;
      candidate.setFullYear(now.getFullYear(), now.getMonth(), now.getDate() + days);
      if (candidate <= now) candidate.setDate(candidate.getDate() + 7);
      key = candidate.getFullYear() + "-" + candidate.getMonth() + "-" + candidate.getDate();
    } else if (row.repeat_rule === "monthly") {
      const setMonthDate = (year, month) => {
        const last = new Date(year, month + 1, 0).getDate();
        candidate.setFullYear(year, month, Math.min(base.getDate(), last));
      };
      setMonthDate(now.getFullYear(), now.getMonth());
      if (candidate <= now) setMonthDate(now.getFullYear(), now.getMonth() + 1);
      key = candidate.getFullYear() + "-" + candidate.getMonth();
    }
    return { date: candidate, key };
  }

  async function startNotificationScheduler() {
    const sb = client();
    if (!sb || window.__ALS_NOTIFICATION_SCHEDULER__) return;
    window.__ALS_NOTIFICATION_SCHEDULER__ = true;
    try {
      const { data: auth } = await sb.auth.getUser();
      if (!auth.user) return;
      const { data, error } = await sb.from("admin_notifications")
        .select("id,title,body,scheduled_at,repeat_rule,active")
        .eq("active", true);
      if (error) throw error;
      const now = new Date();
      const upcoming = (data || []).map(row => {
        const next = nextOccurrence(row, now);
        if (!next) return null;
        const storageKey = "als_admin_notification_" + row.id + "_" + next.key;
        try { if (localStorage.getItem(storageKey)) return null; } catch (_) {}
        return { row, next, storageKey };
      }).filter(Boolean).sort((a, b) => a.next.date - b.next.date);
      if (!upcoming.length) return;
      const { row, next, storageKey } = upcoming[0];
      const delay = Math.max(0, next.date.getTime() - Date.now());
      setTimeout(() => {
        if (Date.now() + 1000 < next.date.getTime()) {
          window.__ALS_NOTIFICATION_SCHEDULER__ = false;
          startNotificationScheduler();
          return;
        }
        try {
          if (localStorage.getItem(storageKey)) return;
          localStorage.setItem(storageKey, "1");
        } catch (_) {}
        const message = row.title + (row.body ? "\n" + row.body : "");
        if ("Notification" in window && Notification.permission === "granted") {
          try { new Notification(row.title, { body: row.body || "", icon: "logo-alsunnah.jpg" }); }
          catch (_) { showToast(message); }
        } else {
          showToast(message);
        }
        window.__ALS_NOTIFICATION_SCHEDULER__ = false;
        startNotificationScheduler();
      }, Math.min(delay, 2147480000));
    } catch (error) {
      console.warn("Notificaciones configuradas:", error.message);
      window.__ALS_NOTIFICATION_SCHEDULER__ = false;
    }
  }

  async function initAdmin() {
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
        .als-admin-tabs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:12px 0}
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
      const notificationsView = addView("notifications", "🔔 Notificaciones");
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

      const assignRoleBox = box(rolesView, "Asignar rol a un miembro");
      const assignMember = field(assignRoleBox, "Miembro", "select");
      const assignRole = field(assignRoleBox, "Rol", "select");
      button(assignRoleBox, "Asignar rol", "", async () => {
        if (!assignMember.value || !assignRole.value) return setStatus("Selecciona un miembro y un rol.");
        const { error } = await ctx.sb.rpc("admin_set_member_role", {
          p_user_id: assignMember.value, p_role: assignRole.value
        });
        if (error) return setStatus("No se pudo asignar el rol: " + error.message);
        setStatus("Rol asignado correctamente.");
        await refreshAll();
      });

      const removeRoleBox = box(rolesView, "Quitar rol a un miembro");
      const removeMember = field(removeRoleBox, "Miembro", "select");
      const removeRole = field(removeRoleBox, "Rol que quieres quitar", "select");
      button(removeRoleBox, "Quitar rol seleccionado", "secondary", async () => {
        const memberRow = members.find(x => x.id === removeMember.value);
        if (!memberRow || !removeRole.value) return setStatus("Selecciona el miembro y el rol.");
        if (memberRow.role !== removeRole.value) return setStatus("Ese miembro no tiene asignado el rol seleccionado.");
        const { error } = await ctx.sb.rpc("admin_set_member_role", {
          p_user_id: removeMember.value, p_role: "member"
        });
        if (error) return setStatus("No se pudo quitar el rol: " + error.message);
        setStatus("Rol quitado. El miembro vuelve al rol Miembro.");
        await refreshAll();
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
        if (!confirm("¿Eliminar definitivamente la cuenta de " + name + "? Esta acción no se puede deshacer.")) return;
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
        setStatus("Insignia asignada.");
        await refreshAll();
      });
      button(assignBadgeBox, "Quitar insignia al miembro", "secondary", async () => {
        if (!badgeMember.value || !badgeChoice.value) return setStatus("Selecciona un miembro y una insignia.");
        const { error } = await ctx.sb.from("member_badges").delete()
          .eq("member_id", badgeMember.value).eq("badge_id", badgeChoice.value);
        if (error) return setStatus("No se pudo quitar: " + error.message);
        setStatus("Insignia retirada.");
        await refreshAll();
      });

      const badgesListBox = box(badgesView, "Insignias configuradas");
      const badgesList = el("div");
      badgesListBox.append(badgesList);

      // NOTIFICACIONES
      const notificationTabs = el("div", undefined, "als-admin-actions");
      const configuredBtn = el("button", "Notificaciones configuradas", "btn secondary");
      const configureBtn = el("button", "＋ Configurar notificación", "btn");
      configuredBtn.type = configureBtn.type = "button";
      notificationTabs.append(configuredBtn, configureBtn);
      notificationsView.append(notificationTabs);
      const configuredPanel = el("div");
      const configurePanel = el("div");
      notificationsView.append(configuredPanel, configurePanel);
      configuredBtn.onclick = () => { configuredPanel.hidden = false; configurePanel.hidden = true; };
      configureBtn.onclick = () => { configuredPanel.hidden = true; configurePanel.hidden = false; };
      configuredPanel.hidden = false;
      configurePanel.hidden = true;

      const notificationFormBox = box(configurePanel, "Programar una notificación");
      const ntTitle = field(notificationFormBox, "Título", "text", "Ej. Clase de árabe");
      const ntBody = field(notificationFormBox, "Mensaje", "textarea", "Escribe el aviso para los miembros");
      const ntDate = field(notificationFormBox, "Fecha y hora", "datetime-local");
      const ntRepeat = field(notificationFormBox, "Repetición", "select");
      [["once", "Una vez"], ["daily", "Cada día"], ["weekly", "Cada semana"], ["monthly", "Cada mes"]]
        .forEach(([value, label]) => { const o = el("option", label); o.value = value; ntRepeat.append(o); });
      const ntSave = button(notificationFormBox, "Guardar notificación", "", async () => {
        const title = ntTitle.value.trim(), body = ntBody.value.trim(), date = new Date(ntDate.value);
        if (title.length < 2 || !body || !ntDate.value || Number.isNaN(date.getTime()))
          return setStatus("Completa el título, el mensaje y la fecha.");
        if (ntRepeat.value === "once" && date <= new Date())
          return setStatus("La fecha de una notificación única debe estar en el futuro.");
        ntSave.disabled = true;
        try {
          const payload = {
            title, body, scheduled_at: date.toISOString(),
            repeat_rule: ntRepeat.value, active: true, created_by: ctx.user.id
          };
          const result = editingNotification
            ? await ctx.sb.from("admin_notifications").update(payload).eq("id", editingNotification)
            : await ctx.sb.from("admin_notifications").insert(payload);
          if (result.error) throw result.error;
          editingNotification = null;
          ntTitle.value = ""; ntBody.value = ""; ntDate.value = ""; ntRepeat.value = "once";
          ntSave.textContent = "Guardar notificación";
          setStatus("Notificación guardada.");
          await loadNotifications();
          window.__ALS_NOTIFICATION_SCHEDULER__ = false;
          startNotificationScheduler();
          configuredBtn.click();
        } catch (error) {
          setStatus("No se pudo guardar la notificación: " + error.message);
        } finally { ntSave.disabled = false; }
      });
      let editingNotification = null;
      const ntHint = el("p", "Se mostrará en los dispositivos de los miembros que tengan la aplicación abierta. Para recibirla con la aplicación cerrada se necesita configurar notificaciones push.", "muted");
      notificationFormBox.append(ntHint);

      const notificationListBox = box(configuredPanel, "Notificaciones configuradas");
      const notificationList = el("div");
      notificationListBox.append(notificationList);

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

      async function loadNotifications() {
        const { data, error } = await ctx.sb.from("admin_notifications")
          .select("*").order("scheduled_at", { ascending: true });
        if (error) throw error;
        notificationList.replaceChildren();
        (data || []).forEach(row => {
          const item = el("div", undefined, "als-admin-row");
          item.append(el("strong", row.title));
          item.append(el("p", row.body, "muted"));
          const date = new Date(row.scheduled_at).toLocaleString();
          const repeat = { once: "Una vez", daily: "Cada día", weekly: "Cada semana", monthly: "Cada mes" }[row.repeat_rule] || row.repeat_rule;
          item.append(el("p", date + " · " + repeat + " · " + (row.active ? "Activa" : "Pausada"), "muted"));
          const actions = el("div", undefined, "als-admin-actions");
          const edit = el("button", "Editar", "btn secondary");
          edit.type = "button";
          edit.onclick = () => {
            editingNotification = row.id;
            ntTitle.value = row.title;
            ntBody.value = row.body;
            const d = new Date(row.scheduled_at);
            ntDate.value = new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
            ntRepeat.value = row.repeat_rule;
            ntSave.textContent = "Guardar cambios";
            configureBtn.click();
          };
          const toggle = el("button", row.active ? "Pausar" : "Activar", "btn secondary");
          toggle.type = "button";
          toggle.onclick = async () => {
            const { error } = await ctx.sb.from("admin_notifications").update({ active: !row.active }).eq("id", row.id);
            if (error) setStatus(error.message);
            else { setStatus(row.active ? "Notificación pausada." : "Notificación activada."); await loadNotifications(); }
          };
          const remove = el("button", "Eliminar", "btn danger");
          remove.type = "button";
          remove.onclick = async () => {
            if (!confirm("¿Eliminar esta notificación?")) return;
            const { error } = await ctx.sb.from("admin_notifications").delete().eq("id", row.id);
            if (error) setStatus(error.message);
            else { setStatus("Notificación eliminada."); await loadNotifications(); }
          };
          actions.append(edit, toggle, remove);
          item.append(actions);
          notificationList.append(item);
        });
        if (!data?.length) notificationList.append(el("p", "Todavía no hay notificaciones configuradas.", "muted"));
      }

      async function refreshAll() {
        const [memberResult, roleResult, badgeResult] = await Promise.all([
          ctx.sb.from("profiles").select("id,first_name,last_name,display_name,role").order("first_name"),
          ctx.sb.from("community_roles").select("id,name,slug,description").order("name"),
          ctx.sb.from("community_badges").select("id,name,description,image_url,storage_path").order("name")
        ]);
        if (memberResult.error) throw memberResult.error;
        if (roleResult.error) throw roleResult.error;
        if (badgeResult.error) throw badgeResult.error;
        members = (memberResult.data || []).filter(x => x.id !== ctx.user.id);
        roles = roleResult.data || [];
        badges = badgeResult.data || [];

        const memberLabel = x => memberName(x) + " · " + (x.role || "member");
        [assignMember, removeMember, deleteMemberSelect, badgeMember].forEach(s => fillSelect(s, members, memberLabel, x => x.id));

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
            if (!confirm("¿Eliminar el rol " + roleRow.name + "? Los miembros que lo tengan volverán a Miembro.")) return;
            const assigned = members.filter(m => m.role === roleRow.slug);
            for (const m of assigned) {
              const { error } = await ctx.sb.rpc("admin_set_member_role", { p_user_id: m.id, p_role: "member" });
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
            if (!confirm("¿Eliminar la insignia y retirarla de todos los miembros?")) return;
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
        await loadNotifications();
      }

      await refreshAll();
    } catch (error) {
      panel.hidden = false;
      panel.append(el("p", "No se pudo cargar Administración: " + error.message, "als-admin-status"));
      console.error("Administración:", error);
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
    startNotificationScheduler();
    initAdmin();
    const sb = client();
    if (sb?.auth?.onAuthStateChange) {
      sb.auth.onAuthStateChange(() => {
        window.__ALS_NOTIFICATION_SCHEDULER__ = false;
        startNotificationScheduler();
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
"""
CATEGORIES_JS = r"""(() => {
  "use strict";
  if (window.__ALS_SETTINGS_V2__) return;
  window.__ALS_SETTINGS_V2__ = true;

  const start = () => {
    const settings = document.getElementById("settings");
    if (!settings || settings.dataset.alsSettingsV2 === "1") return;
    settings.dataset.alsSettingsV2 = "1";

    // Conserva estos elementos aunque estuvieran dentro de los paneles antiguos.
    const language = document.getElementById("language");
    const logout = document.getElementById("masjid-logout");
    // Recupera las tarjetas de los organizadores antiguos antes de retirarlos.
    const cards = [...settings.querySelectorAll(".card")];
    cards.forEach(card => settings.appendChild(card));
    settings.querySelectorAll("#settingsCategories,#settingsDetail,.als-settings-home,.als-settings-panel")
      .forEach(node => node.remove());

    const back = settings.querySelector(":scope > .back");
    const directCards = [...settings.children].filter(node => node.classList?.contains("card"));
    const prayerCard = directCards.find(card => /horarios|ubicaci|m[eé]todo de c[aá]lculo/i.test(card.innerText || "")) || directCards[0];
    const alertsCard = directCards.find(card => card !== prayerCard && /aviso|notific|adhan|voz preferida/i.test(card.innerText || "")) ||
      directCards.find(card => card !== prayerCard);

    const style = document.createElement("style");
    style.textContent = `
      #settings .als-settings-categories{display:flex;flex-direction:column;gap:9px;margin:14px 0}
      #settings .als-settings-category{display:flex;align-items:center;gap:13px;width:100%;min-height:65px;text-align:left;border:1px solid var(--line,#dfe7df);border-radius:13px;padding:13px 15px;background:var(--card,#fff);color:var(--ink,#17231b);font:inherit;cursor:pointer}
      #settings .als-settings-category .als-icon{font-size:24px;width:32px;text-align:center;flex:none}
      #settings .als-settings-category strong{display:block;font-size:15px}
      #settings .als-settings-category small{display:block;color:var(--muted,#66736a);margin-top:3px}
      #settings .als-settings-detail[hidden],#settings .als-settings-home[hidden],#settings .als-settings-panel[hidden]{display:none!important}
      #settings .als-settings-back{border:0;border-radius:20px;padding:10px 14px;margin:5px 0 13px;background:#e8efe9;color:#14532d;font:inherit;font-weight:650}
      #settingsPanelAdmin{min-width:0}
      #masjid-logout{position:static!important;margin-top:10px;border:0;border-radius:11px;padding:11px 15px;background:#a43b35;color:#fff}
      #settingsPanelIdiomas label,#settingsPanelCuenta label{display:block;margin:10px 0 5px;font-weight:650}
      #settingsPanelIdiomas #language{width:100%;padding:11px;border:1px solid var(--line,#ddd);border-radius:10px;background:#fff}
    `;
    document.head.append(style);

    const home = document.createElement("div");
    home.className = "als-settings-home";
    const categoryList = document.createElement("div");
    categoryList.className = "als-settings-categories";
    categoryList.setAttribute("aria-label", "Apartados de ajustes");
    home.append(categoryList);

    const detail = document.createElement("div");
    detail.className = "als-settings-detail";
    detail.hidden = true;
    const returnButton = document.createElement("button");
    returnButton.type = "button";
    returnButton.className = "als-settings-back";
    returnButton.textContent = "← Todos los ajustes";
    const heading = document.createElement("h3");
    detail.append(returnButton, heading);

    const makePanel = (id) => {
      const panel = document.createElement("div");
      panel.id = id;
      panel.className = "als-settings-panel";
      detail.append(panel);
      return panel;
    };
    const panelHours = makePanel("settingsPanelHorarios");
    const panelPrayerAlerts = makePanel("settingsPanelAvisos");
    const panelLanguages = makePanel("settingsPanelIdiomas");
    const panelAccount = makePanel("settingsPanelCuenta");
    const panelAdmin = makePanel("settingsPanelAdmin");

    if (back) settings.insertBefore(home, back.nextSibling);
    else settings.prepend(home);
    settings.append(detail);

    if (prayerCard) panelHours.append(prayerCard);
    if (alertsCard) panelPrayerAlerts.append(alertsCard);

    if (language) {
      const label = document.createElement("label");
      label.textContent = "Idioma de la aplicación";
      panelLanguages.append(label, language);
      const header = language.closest("header");
      if (header && !header.querySelector(":scope > *")) header.remove();
    } else {
      panelLanguages.append(document.createTextNode("No se encontró el selector de idioma."));
    }

    panelAccount.append(document.createTextNode("Tu sesión y acceso a la comunidad."));
    if (logout) panelAccount.append(logout);
    else panelAccount.append(document.createTextNode("Inicia sesión para ver las opciones de tu cuenta."));

    const categories = [
      ["horarios", "🕌", "Horarios y ubicación", "Ciudad, GPS y método de cálculo", panelHours],
      ["avisos", "🔔", "Notificaciones y Adhan", "Avisos de las cinco oraciones y sonido", panelPrayerAlerts],
      ["idiomas", "🌐", "Idiomas", "Español, English y العربية", panelLanguages],
      ["cuenta", "👤", "Mi cuenta", "Sesión y acceso personal", panelAccount],
      ["admin", "🛠️", "Administración", "Roles, insignias y notificaciones de la comunidad", panelAdmin]
    ];
    const buttons = new Map();
    function showHome() {
      detail.hidden = true;
      home.hidden = false;
      buttons.forEach(button => button.setAttribute("aria-current", "false"));
    }
    function showCategory(id, title) {
      home.hidden = true;
      detail.hidden = false;
      heading.textContent = title;
      detail.querySelectorAll(".als-settings-panel").forEach(panel => {
        panel.hidden = panel.id !== ({
          horarios: "settingsPanelHorarios",
          avisos: "settingsPanelAvisos",
          idiomas: "settingsPanelIdiomas",
          cuenta: "settingsPanelCuenta",
          admin: "settingsPanelAdmin"
        })[id];
      });
      buttons.forEach((button, key) => button.setAttribute("aria-current", key === id ? "page" : "false"));
    }
    categories.forEach(([id, icon, title, description]) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "als-settings-category";
      const iconNode = document.createElement("span");
      iconNode.className = "als-icon";
      iconNode.textContent = icon;
      const text = document.createElement("span");
      const strong = document.createElement("strong");
      strong.textContent = title;
      const small = document.createElement("small");
      small.textContent = description;
      text.append(strong, small);
      button.append(iconNode, text);
      button.addEventListener("click", () => showCategory(id, title));
      categoryList.append(button);
      buttons.set(id, button);
    });
    returnButton.addEventListener("click", showHome);

    const adminButton = buttons.get("admin");
    adminButton.hidden = true;
    async function checkAdmin() {
      try {
        const sb = window.mezquitaSupabase;
        if (!sb) { adminButton.hidden = true; return; }
        const { data: auth } = await sb.auth.getUser();
        if (!auth.user) { adminButton.hidden = true; return; }
        const { data: profile } = await sb.from("profiles").select("role").eq("id", auth.user.id).maybeSingle();
        const role = profile?.role || auth.user.app_metadata?.role;
        adminButton.hidden = !["admin", "superadmin"].includes(role);
      } catch (_) {
        adminButton.hidden = true;
      }
    }
    checkAdmin();

    const observer = new MutationObserver(() => {
      const adminPanel = document.getElementById("settingsPanelAdmin");
      const rolesPanel = document.getElementById("roles-insignias");
      if (adminPanel && rolesPanel && rolesPanel.parentElement !== adminPanel) adminPanel.append(rolesPanel);
    });
    observer.observe(settings, { childList: true, subtree: true });

    document.addEventListener("click", event => {
      if (event.target.closest('[data-go="settings"]')) showHome();
    });
    showHome();
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, { once: true });
  else start();
})();
"""

def backup(path):
    if path.exists():
        target = path.with_name(path.name + ".antes-admin-v2-" + datetime.now().strftime("%Y%m%d-%H%M%S"))
        target.write_bytes(path.read_bytes())
        print("Respaldo:", target.name)

def main():
    if not INDEX.exists():
        raise SystemExit("No encuentro index.html. Ejecuta este instalador dentro de ~/mezquita-al-sunnah.")
    html = INDEX.read_text(encoding="utf-8")
    if not re.search(r"<section\s+id=['\"]settings['\"]", html):
        raise SystemExit("No encuentro la sección #settings; no se ha modificado ningún archivo.")

    # Quita el organizador inline antiguo: debe existir un solo organizador de categorías.
    cleaned = re.sub(
        r"<script\b(?=[^>]*\bid=['\"]settings-categories-script['\"])[^>]*>[\s\S]*?</script>",
        "", html, flags=re.I
    )
    # Evita cargar varias veces los gestores.
    cleaned = re.sub(r"<script\b[^>]*src=['\"](?:\./)?roles-insignias\.js(?:\?[^'\"]*)?['\"][^>]*>\s*</script>", "", cleaned, flags=re.I)
    cleaned = re.sub(r"<script\b[^>]*src=['\"](?:\./)?ajustes-categorias\.js(?:\?[^'\"]*)?['\"][^>]*>\s*</script>", "", cleaned, flags=re.I)
    scripts = '\n<script src="roles-insignias.js?v=20261217-admin-v2"></script>\n<script src="ajustes-categorias.js?v=20261217-admin-v2"></script>\n'
    if re.search(r"</body>", cleaned, flags=re.I):
        cleaned = re.sub(r"</body>", lambda _: scripts + "</body>", cleaned, count=1, flags=re.I)
    else:
        cleaned += scripts

    if cleaned.count('src="roles-insignias.js?v=20261217-admin-v2"') != 1:
        raise SystemExit("No se pudo preparar la carga única de roles-insignias.js.")
    if cleaned.count('src="ajustes-categorias.js?v=20261217-admin-v2"') != 1:
        raise SystemExit("No se pudo preparar la carga única de ajustes-categorias.js.")

    backup(INDEX)
    backup(ROLES)
    backup(CATEGORIES)
    ROLES.write_text(ROLES_JS, encoding="utf-8")
    CATEGORIES.write_text(CATEGORIES_JS, encoding="utf-8")
    INDEX.write_text(cleaned, encoding="utf-8")

    for path in (ROLES, CATEGORIES):
        result = subprocess.run(["node", "--check", str(path)], capture_output=True, text=True)
        if result.returncode:
            raise SystemExit("Error de sintaxis en " + path.name + ":\n" + result.stderr)
    final_html = INDEX.read_text(encoding="utf-8")
    if "settings-categories-script" in final_html:
        raise SystemExit("Sigue presente el organizador inline antiguo.")
    print("\nInstalación completada.")
    print("Administración tiene tres apartados: Roles, Insignias y Notificaciones.")
    print("Ajustes queda con categorías verticales y sin el organizador duplicado.")
    print("Comprobación de sintaxis JavaScript: correcta.")

if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        print("ERROR:", exc)
        sys.exit(1)
