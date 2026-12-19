(() => {
  "use strict";
  if (window.__ALS_COMMUNITY_CONTENT__) return;
  window.__ALS_COMMUNITY_CONTENT__ = true;

  const db = () => window.mezquitaSupabase;
  const $ = id => document.getElementById(id);
  const t = value => window.alsTranslateText ? window.alsTranslateText(value) : value;
  const lang = () => ["es","en","ar"].includes(localStorage.getItem("alsunnah_language"))
    ? localStorage.getItem("alsunnah_language") : "es";

  async function isAdmin() {
    const client = db();
    if (!client) return false;
    const { data, error } = await client.auth.getUser();
    if (error || !data?.user) return false;
    const { data: profile, error: profileError } = await client.from("profiles")
      .select("role").eq("id", data.user.id).maybeSingle();
    if (profileError) return false;
    return ["admin","superadmin"].includes(profile?.role) ||
      data.user.app_metadata?.role === "superadmin";
  }

  const style = document.createElement("style");
  style.textContent =
    ".als-content-card{background:#fff;border:1px solid #e1e8e2;border-radius:15px;padding:16px;margin:14px 0;box-shadow:0 2px 12px #123b1e0a}" +
    ".als-content-card .als-content-body{font-size:15px;line-height:1.65;margin:10px 0 12px}" +
    ".als-content-media{display:block;width:100%;max-height:230px;object-fit:contain;object-position:left center;background:#f6f8f6;border-radius:10px;margin:10px 0;cursor:zoom-in}" +
    ".als-content-card h3{margin:0 0 8px;color:#164b30}" +
    ".als-content-meta{font-size:12px;color:#718075;margin:7px 0}" +
    ".als-content-body{white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.55}" +
    ".als-content-form{background:#f7faf7;border:1px solid #e1e8e2;border-radius:13px;padding:13px;margin:14px 0}" +
    ".als-content-form label{display:block;font-weight:650;font-size:13px;margin:9px 0 4px}" +
    ".als-content-form input,.als-content-form textarea,.als-content-form select{display:block;width:100%;box-sizing:border-box;padding:10px;border:1px solid #d5e0d7;border-radius:9px;background:#fff;font:inherit}" +
    ".als-content-form textarea{min-height:90px;resize:vertical}" +
    ".als-content-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}" +
    ".als-content-actions button{border:0;border-radius:9px;padding:9px 12px;background:#0a4d2c;color:#fff;font-weight:650}" +
    ".als-content-actions button.secondary{background:#e8eee9;color:#244431}" +
    ".als-content-actions button.danger{background:#f8e9e7;color:#9b342e}" +
    ".als-content-status{min-height:20px;font-size:13px;color:#66736a}";
  document.head.append(style);

  function el(tag, text, cls) {
    const element = document.createElement(tag);
    if (text !== undefined) element.textContent = text;
    if (cls) element.className = cls;
    return element;
  }

  function navigate(id) {
    document.querySelectorAll(".view").forEach(view => view.classList.toggle("show", view.id === id));
    document.querySelectorAll("[data-go]").forEach(button => button.classList.toggle("selected", button.dataset.go === id));
    window.scrollTo({ top: 0, behavior: "smooth" });
    if (id === "announcements") void loadAnnouncements();
    if (id === "events") void loadEvents();
  }

  function addSection(id, icon, title, description) {
    if ($(id)) return;
    const section = el("section");
    section.id = id;
    section.className = "view";
    const back = el("button", "← Inicio", "back");
    back.type = "button";
    back.addEventListener("click", () => navigate("home"));
    const intro = el("div", undefined, "card");
    intro.append(el("h3", icon + " " + title), el("p", description, "muted"));
    const content = el("div");
    content.id = "als-" + id + "-content";
    section.append(back, intro, content);
    document.querySelector("main")?.append(section);
  }

  function addMenuItem(id, icon, title, subtitle) {
    const menu = document.querySelector("#home .menu");
    if (!menu || menu.querySelector('[data-go="' + id + '"]')) return;
    const button = el("button");
    button.dataset.go = id;
    button.append(el("span", icon, "ico"));
    const text = el("span");
    text.append(el("b", title), el("small", subtitle));
    button.append(text);
    button.addEventListener("click", () => navigate(id));
    menu.append(button);
  }

  function field(form, labelText, type, value, placeholder) {
    form.append(el("label", labelText));
    const input = document.createElement(type === "textarea" ? "textarea" : type === "select" ? "select" : "input");
    if (type !== "textarea" && type !== "select") input.type = type;
    if (value !== undefined && value !== null) input.value = value;
    if (placeholder) input.placeholder = placeholder;
    form.append(input);
    return input;
  }

  function statusNode(container) {
    const status = el("p", "", "als-content-status");
    status.setAttribute("role", "status");
    status.setAttribute("aria-live", "polite");
    container.append(status);
    return status;
  }

  function formatDate(value) {
    if (!value) return "";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    return new Intl.DateTimeFormat(lang() === "ar" ? "ar" : lang() === "en" ? "en-GB" : "es-ES", {
      dateStyle: "medium", timeStyle: "short"
    }).format(date);
  }

  async function attachMemberTitles(items, client) {
    const ids = [...new Set((items || []).map(item => item.created_by).filter(Boolean))];
    if (!ids.length) return;
    const { data: roleRows, error } = await client.from("community_member_roles")
      .select("user_id,role_slug").in("user_id", ids).in("role_slug", ["imam","teacher"]);
    if (error) { console.warn("No se pudieron cargar los tratamientos de autores:",error.message); return; }
    const byId = new Map();
    (roleRows || []).forEach(row => {
      if (!byId.has(row.user_id)) byId.set(row.user_id,[]);
      byId.get(row.user_id).push(row.role_slug);
    });
    (items || []).forEach(item => {
      if (item.author) item.author.communityRoles = byId.get(item.created_by) || [];
    });
  }

  function contentCard(item, kind, admin) {
    const card = el("article", undefined, "als-content-card");
    card.dataset.itemId = item.id;
    const author = item.author || null;
    if (author) {
      const byline = el("div", undefined, "als-content-author");
      byline.style.cssText = "display:flex;align-items:center;gap:9px;margin-bottom:10px";
      if (author.avatar_url) {
        const avatar = el("img"); avatar.src = author.avatar_url; avatar.alt = ""; avatar.loading = "lazy";
        avatar.style.cssText = "width:38px;height:38px;border-radius:50%;object-fit:cover"; byline.append(avatar);
      } else { const avatar = el("span", "👤"); avatar.style.cssText = "width:38px;height:38px;border-radius:50%;display:grid;place-items:center;background:#e8efe9"; byline.append(avatar); }
      const identity = el("div");
      const hasImam = author.communityRoles?.includes("imam"), hasTeacher = author.communityRoles?.includes("teacher");
      identity.append(el("strong", (hasImam || hasTeacher ? "Sr. " : "") + (author.display_name || "Miembro")));
      if (author.display_name_ar || hasImam || hasTeacher) identity.append(el("small", (hasImam ? "الإمام " : hasTeacher ? "الأستاذ " : "") + (author.display_name_ar || ""), "als-content-meta arabic-text"));
      const role = author.role === "admin" || author.role === "superadmin" ? "Administrador" :
        author.communityRoles?.includes("imam") ? "Imam" :
        author.communityRoles?.includes("teacher") ? "Profesor" :
        author.role === "recitador" || author.role === "reciter" ? "Recitador" : "Miembro";
      identity.append(el("div", t(role), "als-content-meta")); byline.append(identity); card.append(byline);
    }
    const titleNode = el("h3", item.title); titleNode.dataset.alsTranslate = "true"; card.append(titleNode);
    if (kind === "announcement") {
      const topicNode = el("p", "Tema: " + (item.topic || "General"), "als-content-meta"); topicNode.dataset.alsTranslate = "true"; card.append(topicNode);
      card.append(el("p", formatDate(item.published_at || item.created_at), "als-content-meta"));
      if (item.language) card.append(el("p", "Idioma: " + item.language.toUpperCase(), "als-content-meta"));
      const bodyNode = el("p", item.body, "als-content-body"); bodyNode.dataset.alsTranslate = "true"; card.append(bodyNode);
      if (item.image_path) appendCommunityImage(card, item.image_path, item.image_alt || "Imagen del aviso");
    } else {
      card.append(el("p", "🗓️ " + formatDate(item.starts_at), "als-content-meta"));
      if (item.ends_at) card.append(el("p", "Hasta: " + formatDate(item.ends_at), "als-content-meta"));
      if (item.location) card.append(el("p", "📍 " + item.location, "als-content-meta"));
      if (item.description) { const descriptionNode = el("p", item.description, "als-content-body"); descriptionNode.dataset.alsTranslate = "true"; card.append(descriptionNode); }
      if (item.image_path) appendCommunityImage(card, item.image_path, item.image_alt || "Imagen del evento");
    }
    if (admin) {
      const actions = el("div", undefined, "als-content-actions");
      const edit = el("button", "Editar", "secondary");
      edit.type = "button";
      edit.addEventListener("click", () => kind === "announcement" ? loadAnnouncements(item) : loadEvents(item));
      const remove = el("button", "Eliminar", "danger");
      remove.type = "button";
      remove.addEventListener("click", () => kind === "announcement" ? removeAnnouncement(item) : removeEvent(item));
      actions.append(edit, remove);
      card.append(actions);
    }
    return card;
  }

  function appendCommunityImage(card, path, alt) {
    const client = db();
    if (!client || !path) return;
    const { data } = client.storage.from("community-media").getPublicUrl(path);
    if (!data?.publicUrl) return;
    const image = el("img", undefined, "als-content-media");
    image.src = data.publicUrl; image.alt = alt; image.loading = "lazy";
    image.addEventListener("click", () => window.open(data.publicUrl, "_blank", "noopener"));
    card.append(image);
  }

  async function compressCommunityImage(file) {
    if (!file || !file.type.startsWith("image/")) return file;
    if (file.type === "image/gif" || !window.createImageBitmap) return file;
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d");
    if (!context) { bitmap.close?.(); return file; }
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close?.();
    const blob = await new Promise(resolve => canvas.toBlob(resolve, "image/jpeg", 0.82));
    if (!blob) return file;
    return new File([blob], (file.name.replace(/\\.[^.]+$/, "") || "imagen") + ".jpg", { type: "image/jpeg", lastModified: Date.now() });
  }

  async function uploadCommunityImage(client, userId, file) {
    const optimized = await compressCommunityImage(file);
    if (optimized.size > 50 * 1024 * 1024) throw new Error("La imagen optimizada supera el límite de 50 MB del almacenamiento actual.");
    const extension = optimized.type === "image/png" ? "png" : optimized.type === "image/webp" ? "webp" : optimized.type === "image/gif" ? "gif" : "jpg";
    const path = userId + "/" + crypto.randomUUID() + "." + extension;
    const { error } = await client.storage.from("community-media").upload(path, optimized, { upsert: false, contentType: optimized.type, cacheControl: "3600" });
    if (error) throw error;
    return { path, mime: optimized.type, size: optimized.size };
  }

  async function loadAnnouncements(editing = null) {
    const host = $("als-announcements-content"), client = db();
    if (!host) return;
    host.replaceChildren();
    if (!client) { host.append(el("p", "No se pudo conectar con la comunidad.", "muted")); return; }
    const admin = await isAdmin();
    if (admin) buildAnnouncementForm(host, editing);
    const query = client.from("announcements")
      .select("id,title,body,language,topic,published,published_at,created_at,created_by,image_path,image_alt,image_mime,image_size,author:profiles!announcements_created_by_fkey(display_name,display_name_ar,role,avatar_url)")
      .order("published_at", { ascending: false, nullsFirst: false })
      .order("created_at", { ascending: false });
    if (!admin) query.eq("published", true);
    const { data, error } = await query;
    if (error) { host.append(el("p", "No se pudieron cargar los avisos: " + error.message, "muted")); return; }
    await attachMemberTitles(data, client);
    const list = el("div");
    const attachmentRecords = [];
    if (!data?.length) list.append(el("p", "Todavía no hay avisos publicados.", "muted"));
    (data || []).forEach(item => {
      const card = contentCard(item, "announcement", admin);
      list.append(card);
      attachmentRecords.push({id:item.id,element:card});
    });
    host.append(list);
    if (window.ALSCommunityPolls) void window.ALSCommunityPolls.renderAttachments("announcements", attachmentRecords);
    if (window.alsTranslateDynamicNodes) void window.alsTranslateDynamicNodes(host);
  }

  function buildAnnouncementForm(host, editing) {
    const client = db(), form = el("form", undefined, "als-content-form");
    form.dataset.pollTarget = editing ? "" : "announcements";
    form.append(el("h3", editing ? "Editar aviso" : "Crear aviso"));
    const title = field(form, "Título", "text", editing?.title || "", "Título del aviso");
    title.maxLength = 180;
    const body = field(form, "Mensaje", "textarea", editing?.body || "", "Escribe el aviso para la comunidad");
    body.maxLength = 8000;
    const imageInput = field(form, "Imagen (opcional)", "file"); imageInput.accept = "image/jpeg,image/png,image/webp,image/gif";
    const removeImage = field(form, "Quitar imagen actual", "checkbox"); removeImage.checked = false;
    if (!editing?.image_path) removeImage.disabled = true;
    else form.append(el("p", "La imagen actual se mantiene si no seleccionas otra.", "als-content-meta"));
    const topic = field(form, "Tema de la publicación", "select");
    [["General","General"],["Actividades","Actividades"],["Educación y Corán","Educación y Corán"],["Avisos","Avisos"],["Eventos","Eventos"],["Ramadán","Ramadán"],["Otros","Otros"]].forEach(([value,label]) => { const option=el("option",label);option.value=value;topic.append(option); });
    topic.value=editing?.topic || "General";
    const language = field(form, "Idioma", "select");
    [["es","Español"],["en","English"],["ar","العربية"]].forEach(([value,label]) => {
      const option = el("option", label); option.value = value; language.append(option);
    });
    language.value = editing?.language || lang();
    const publishLabel = el("label", "Publicar aviso");
    const publish = document.createElement("input");
    publish.type = "checkbox"; publish.checked = editing ? !!editing.published : true;
    publishLabel.prepend(publish); form.append(publishLabel);
    const actions = el("div", undefined, "als-content-actions");
    const save = el("button", editing ? "Guardar cambios" : "Publicar aviso");
    save.type = "submit"; actions.append(save);
    if (editing) {
      const cancel = el("button", "Cancelar", "secondary"); cancel.type = "button";
      cancel.addEventListener("click", () => loadAnnouncements()); actions.append(cancel);
    }
    const status = statusNode(form); form.append(actions);
    form.addEventListener("submit", async event => {
      event.preventDefault();
      if (!title.value.trim() || !body.value.trim()) { status.textContent = "Escribe el título y el contenido del aviso."; return; }
      save.disabled = true; status.textContent = "Guardando aviso...";
      try {
        const { data: auth, error: authError } = await client.auth.getUser();
        if (authError || !auth?.user) throw new Error("Inicia sesión para continuar.");
        let imagePath = editing?.image_path || null;
        let imageMime = editing?.image_mime || null;
        let imageSize = editing?.image_size || null;
        let uploadedPath = null;
        if (imageInput.files?.[0]) {
          const uploaded = await uploadCommunityImage(client, auth.user.id, imageInput.files[0]);
          imagePath = uploaded.path; imageMime = uploaded.mime; imageSize = uploaded.size; uploadedPath = uploaded.path;
        } else if (removeImage.checked) { imagePath = null; imageMime = null; imageSize = null; }
        const payload = {
          title: title.value.trim(), body: body.value.trim(), language: language.value,
          topic: topic.value, image_path: imagePath, image_mime: imageMime, image_size: imageSize,
          image_alt: imagePath ? title.value.trim() : null,
          published: publish.checked,
          published_at: publish.checked ? (editing?.published_at || new Date().toISOString()) : null,
          created_by: auth.user.id
        };
        const result = editing
          ? await client.from("announcements").update(payload).eq("id", editing.id)
          : await client.from("announcements").insert(payload).select("id").single();
        if (result.error) { if (uploadedPath) await client.storage.from("community-media").remove([uploadedPath]); throw result.error; }
        if (editing?.image_path && editing.image_path !== imagePath) await client.storage.from("community-media").remove([editing.image_path]);
        const itemId = editing?.id || result.data?.id;
        if (itemId && window.ALSCommunityPolls) {
          try { await window.ALSCommunityPolls.saveAttached("announcements", itemId, form, {published:publish.checked}); }
          catch (pollError) {
            status.textContent = "Aviso guardado. No se pudo adjuntar la votación: " + (pollError.message || "Error desconocido.");
            await loadAnnouncements();
            return;
          }
        }
        await loadAnnouncements();
      } catch (error) {
        status.textContent = "No se pudo guardar el aviso: " + (error.message || "Error desconocido.");
      } finally { save.disabled = false; }
    });
    host.append(form);
  }

  async function removeAnnouncement(item) {
    if (!confirm(t("¿Eliminar este aviso?"))) return;
    if (window.ALSCommunityPolls) await window.ALSCommunityPolls.removeAttached("announcements", item.id);
    const { error } = await db().from("announcements").delete().eq("id", item.id);
    if (error) { alert(t("No se pudo eliminar: " + error.message)); return; }
    if (item.image_path) await db().storage.from("community-media").remove([item.image_path]);
    await loadAnnouncements();
  }

  async function loadEvents(editing = null) {
    const host = $("als-events-content"), client = db();
    if (!host) return;
    host.replaceChildren();
    if (!client) { host.append(el("p", "No se pudo conectar con la comunidad.", "muted")); return; }
    const admin = await isAdmin();
    if (admin) buildEventForm(host, editing);
    const { data, error } = await client.from("events")
      .select("id,title,description,starts_at,ends_at,location,image_path,image_alt,image_mime,image_size,created_at,created_by,audience,target_user_ids,author:profiles!events_created_by_fkey(display_name,display_name_ar,role,avatar_url)")
      .order("starts_at", { ascending: true });
    if (error) { host.append(el("p", "No se pudieron cargar los eventos: " + error.message, "muted")); return; }
    await attachMemberTitles(data, client);
    const list = el("div");
    const { data: currentAuth } = await client.auth.getUser();
    const currentUserId = currentAuth?.user?.id || null;
    const visible = admin ? (data || []) : (data || []).filter(item =>
      new Date(item.starts_at).getTime() >= Date.now() &&
      (item.audience !== "selected" || (currentUserId && (item.target_user_ids || []).includes(currentUserId)))
    );
    const attachmentRecords = [];
    if (!visible.length) list.append(el("p", "Todavía no hay eventos próximos.", "muted"));
    visible.forEach(item => {
      const card = contentCard(item, "event", admin);
      list.append(card);
      attachmentRecords.push({id:item.id,element:card});
    });
    host.append(list);
    if (window.ALSCommunityPolls) void window.ALSCommunityPolls.renderAttachments("events", attachmentRecords);
    if (window.alsTranslateDynamicNodes) void window.alsTranslateDynamicNodes(host);
  }

  function toLocalInput(value) {
    if (!value) return "";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  }

  function buildEventForm(host, editing) {
    const client = db(), form = el("form", undefined, "als-content-form");
    form.dataset.pollTarget = editing ? "" : "events";
    form.append(el("h3", editing ? "Editar evento" : "Crear evento"));
    const title = field(form, "Título", "text", editing?.title || "", "Nombre del evento");
    title.maxLength = 180;
    const description = field(form, "Descripción", "textarea", editing?.description || "", "Información del evento");
    description.maxLength = 8000;
    const imageInput = field(form, "Imagen (opcional)", "file"); imageInput.accept = "image/jpeg,image/png,image/webp,image/gif";
    const removeImage = field(form, "Quitar imagen actual", "checkbox"); removeImage.checked = false;
    if (!editing?.image_path) removeImage.disabled = true;
    const starts = field(form, "Fecha y hora de inicio", "datetime-local", toLocalInput(editing?.starts_at));
    const ends = field(form, "Fecha y hora de finalización (opcional)", "datetime-local", toLocalInput(editing?.ends_at));
    const location = field(form, "Lugar", "text", editing?.location || "", "Lugar del evento");
    location.maxLength = 300;

    const audience = field(form, "Destinatarios", "select");
    [["all","Todos los miembros"],["selected","Solo miembros seleccionados"]].forEach(([value,label]) => {
      const option = el("option", label); option.value = value; audience.append(option);
    });
    audience.value = editing?.audience === "selected" ? "selected" : "all";
    const recipients = el("div");
    recipients.className = "als-event-recipients";
    recipients.hidden = audience.value !== "selected";
    recipients.style.cssText = "max-height:220px;overflow:auto;padding:8px 10px;border:1px solid #d5e0d7;border-radius:9px;background:#fff;margin:6px 0 12px";
    form.append(el("label", "Selecciona quién recibirá el aviso del evento"));
    form.append(recipients);
    let recipientsReady = Promise.resolve();
    recipientsReady = (async () => {
      const { data: members, error } = await client.from("profiles")
        .select("id,first_name,last_name,display_name").order("first_name");
      if (error) throw error;
      const selectedIds = new Set(Array.isArray(editing?.target_user_ids) ? editing.target_user_ids : []);
      (members || []).forEach(member => {
        const name = [member.first_name, member.last_name].filter(Boolean).join(" ") ||
          member.display_name || "Miembro";
        const label = el("label", undefined);
        label.style.cssText = "display:flex;align-items:center;gap:8px;padding:5px 0;font-weight:400";
        const checkbox = document.createElement("input");
        checkbox.type = "checkbox"; checkbox.value = member.id;
        checkbox.checked = selectedIds.has(member.id);
        label.append(checkbox, document.createTextNode(name));
        recipients.append(label);
      });
    })();
    audience.addEventListener("change", () => { recipients.hidden = audience.value !== "selected"; });

    const actions = el("div", undefined, "als-content-actions");
    const save = el("button", editing ? "Guardar cambios" : "Crear evento");
    save.type = "submit"; actions.append(save);
    if (editing) {
      const cancel = el("button", "Cancelar", "secondary"); cancel.type = "button";
      cancel.addEventListener("click", () => loadEvents()); actions.append(cancel);
    }
    const status = statusNode(form); form.append(actions);
    form.addEventListener("submit", async event => {
      event.preventDefault();
      if (!title.value.trim() || !starts.value) { status.textContent = "Escribe el título y la fecha de inicio."; return; }
      const startDate = new Date(starts.value), endDate = ends.value ? new Date(ends.value) : null;
      if (Number.isNaN(startDate.getTime()) || (endDate && (Number.isNaN(endDate.getTime()) || endDate <= startDate))) {
        status.textContent = "La fecha de finalización debe ser posterior al inicio."; return;
      }
      if (audience.value === "selected") {
        try { await recipientsReady; }
        catch (error) {
          status.textContent = "No se pudo cargar la lista de miembros: " + (error.message || "Error desconocido.");
          return;
        }
        if (!recipients.querySelector('input[type="checkbox"]:checked')) {
          status.textContent = "Selecciona al menos un destinatario o elige todos los miembros.";
          return;
        }
      }
      save.disabled = true; status.textContent = "Guardando evento...";
      try {
        let userId = null;
        if (!editing) {
          const { data, error } = await client.auth.getUser();
          if (error || !data?.user) throw new Error("Inicia sesión para continuar.");
          userId = data.user.id;
        }
        let imagePath = editing?.image_path || null;
        let imageMime = editing?.image_mime || null;
        let imageSize = editing?.image_size || null;
        let uploadedPath = null;
        if (imageInput.files?.[0]) {
          const uploaded = await uploadCommunityImage(client, userId || (await client.auth.getUser()).data.user.id, imageInput.files[0]);
          imagePath = uploaded.path; imageMime = uploaded.mime; imageSize = uploaded.size; uploadedPath = uploaded.path;
        } else if (removeImage.checked) { imagePath = null; imageMime = null; imageSize = null; }
        const payload = {
          title: title.value.trim(), description: description.value.trim() || null,
          starts_at: startDate.toISOString(), ends_at: endDate ? endDate.toISOString() : null,
          location: location.value.trim() || null,
          image_path: imagePath, image_mime: imageMime, image_size: imageSize,
          image_alt: imagePath ? title.value.trim() : null,
          audience: audience.value,
          target_user_ids: audience.value === "selected"
            ? [...recipients.querySelectorAll('input[type="checkbox"]:checked')].map(input => input.value)
            : []
        };
        const result = editing
          ? await client.from("events").update(payload).eq("id", editing.id)
          : await client.from("events").insert({ ...payload, created_by: userId }).select("id").single();
        if (result.error) { if (uploadedPath) await client.storage.from("community-media").remove([uploadedPath]); throw result.error; }
        if (editing?.image_path && editing.image_path !== imagePath) await client.storage.from("community-media").remove([editing.image_path]);
        const itemId = editing?.id || result.data?.id;
        if (itemId && window.ALSCommunityPolls) {
          try { await window.ALSCommunityPolls.saveAttached("events", itemId, form); }
          catch (pollError) {
            status.textContent = "Evento guardado. No se pudo adjuntar la votación: " + (pollError.message || "Error desconocido.");
            await loadEvents();
            return;
          }
        }
        await loadEvents();
      } catch (error) {
        status.textContent = "No se pudo guardar el evento: " + (error.message || "Error desconocido.");
      } finally { save.disabled = false; }
    });
    host.append(form);
  }

  async function removeEvent(item) {
    if (!confirm(t("¿Eliminar este evento?"))) return;
    if (window.ALSCommunityPolls) await window.ALSCommunityPolls.removeAttached("events", item.id);
    const { error } = await db().from("events").delete().eq("id", item.id);
    if (error) { alert("No se pudo eliminar: " + error.message); return; }
    if (item.image_path) await db().storage.from("community-media").remove([item.image_path]);
    await loadEvents();
  }

  function start() {
    addSection("announcements", "📣", "Avisos de la mezquita", "Información y comunicados oficiales de la comunidad.");
    addSection("events", "📅", "Próximos eventos", "Actividades, encuentros y acontecimientos de la mezquita.");
    addMenuItem("announcements", "📣", "Avisos", "Comunicados de la comunidad");
    addMenuItem("events", "📅", "Eventos", "Actividades y encuentros");
    const client = db();
    client?.auth?.onAuthStateChange(() => {
      if ($("announcements")?.classList.contains("show")) void loadAnnouncements();
      if ($("events")?.classList.contains("show")) void loadEvents();
    });
    if ($("announcements")?.classList.contains("show")) void loadAnnouncements();
    if ($("events")?.classList.contains("show")) void loadEvents();
    const params = new URLSearchParams(location.search);
    const targetView = params.get("view");
    const targetId = params.get("event") || params.get("announcement") || params.get("message");
    if (["events","announcements","community"].includes(targetView)) {
      navigate(targetView);
      if (targetView === "events" && targetId) setTimeout(() => document.querySelector('#als-events-content [data-item-id="' + CSS.escape(targetId) + '"]')?.scrollIntoView({behavior:"smooth",block:"center"}), 900);
      if (targetView === "announcements" && targetId) setTimeout(() => document.querySelector('#als-announcements-content [data-item-id="' + CSS.escape(targetId) + '"]')?.scrollIntoView({behavior:"smooth",block:"center"}), 900);
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, { once: true });
  else start();
})();