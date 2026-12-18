(() => {
  "use strict";
  if (window.__ALSUNNAH_FORUM__) return;
  window.__ALSUNNAH_FORUM__ = true;

  const $ = id => document.getElementById(id);
  const t = value => window.alsTranslateText ? window.alsTranslateText(value) : value;
  const db = () => window.mezquitaSupabase;

  const style = document.createElement("style");
  style.textContent = `
    .als-box{background:white;border:1px solid #e1e9e2;
      border-radius:16px;padding:14px;margin:14px 0}
    .als-box h3{color:#0a4d2c;margin:0 0 12px}
    .als-post{border-top:1px solid #e8eee9;padding:12px 0}
    .als-meta{font-size:12px;color:#718075;margin-bottom:7px}
    .als-body{white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.5}
    .als-empty{background:#f5f8f5;padding:12px;border-radius:10px;color:#64756a}
    .als-delete{border:0;background:#f8e9e7;color:#9b342e;
      border-radius:8px;padding:7px 10px}
    .als-box textarea{width:100%;box-sizing:border-box;padding:12px;
      border:1px solid #dce5dd;border-radius:10px;font:inherit}
  `;
  document.head.appendChild(style);

  function el(tag, cls, value) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (value !== undefined) n.textContent = value;
    return n;
  }

  function panel() {
    const section = $("community");
    if (!section || !section.querySelector(".member-directory")) return null;
    let root = document.getElementById("alsCommunityExtras");
    if (root) return root;

    root = el("div");
    root.id = "alsCommunityExtras";

    const forum = el("div", "als-box");
    forum.append(el("h3", "", "💬 Foro de la comunidad"));

    const form = document.createElement("form");
    form.id = "alsForumForm";

    const input = document.createElement("textarea");
    input.id = "alsForumText";
    input.rows = 3;
    input.maxLength = 4000;
    input.required = true;
    input.placeholder = "Escribe un mensaje respetuoso para la comunidad…";

    const button = el("button", "btn", "Publicar mensaje");
    button.type = "submit";

    const status = el("p", "muted", "");
    status.id = "alsForumStatus";

    form.append(input, button, status);
    forum.append(form, el("div", "", "Cargando publicaciones…"));
    forum.lastChild.id = "alsForumPosts";

    root.append(forum);
    section.append(root);
    return root;
  }

  async function loadForum(client, user) {
    const box = $("alsForumPosts");
    if (!box) return;

    const { data, error } = await client
      .from("forum_posts")
      .select("id,author_id,body,created_at")
      .order("created_at", { ascending: false })
      .limit(50);

    box.replaceChildren();

    if (error) {
      box.append(el("p", "als-empty", "No se pudo cargar el foro."));
      console.error(error);
      return;
    }

    if (!data || !data.length) {
      box.append(el("p", "als-empty",
        "El foro está vacío. ¡Puedes iniciar la conversación!"));
      return;
    }

    const ids = [...new Set(data.map(p => p.author_id).filter(Boolean))];
    let profiles = [];

    if (ids.length) {
      const result = await client
        .from("profiles")
        .select("id,first_name,last_name,display_name")
        .in("id", ids);

      if (!result.error) profiles = result.data || [];
    }

    const names = new Map(profiles.map(p => [
      p.id,
      [p.first_name, p.last_name].filter(Boolean).join(" ")
        || p.display_name || "Miembro"
    ]));

    data.forEach(post => {
      const article = el("article", "als-post");
      const meta = el("div", "als-meta",
        (names.get(post.author_id) || "Miembro") + " · " +
        new Date(post.created_at).toLocaleString("es-ES"));

      if (post.author_id === user.id) {
        const remove = el("button", "als-delete", "Eliminar");
        remove.type = "button";
        remove.dataset.alsDelete = post.id;
        meta.append(remove);
      }

      article.append(meta, el("div", "als-body", post.body));
      box.append(article);
    });
  }

  let loading = false;

  async function render() {
    const client = db();
    if (!client || loading || !panel()) return;

    loading = true;
    try {
      const { data, error } = await client.auth.getSession();
      if (error) throw error;

      const user = data.session && data.session.user;
      if (!user) return;

      await loadForum(client, user);
    } catch (error) {
      console.error("Comunidad:", error);
    } finally {
      loading = false;
    }
  }

  document.addEventListener("submit", async event => {
    if (event.target.id !== "alsForumForm") return;
    event.preventDefault();

    const client = db();
    const input = $("alsForumText");
    const status = $("alsForumStatus");
    const button = event.target.querySelector('button[type="submit"]');
    const body = input.value.trim();

    if (!client || !body) return;

    button.disabled = true;
    status.textContent = "Publicando…";

    try {
      const { data, error } = await client.auth.getUser();
      if (error || !data.user) throw error || new Error("Inicia sesión.");

      const result = await client.from("forum_posts")
        .insert({ author_id: data.user.id, body });

      if (result.error) throw result.error;

      input.value = "";
      status.textContent = "Mensaje publicado.";
      await render();
    } catch (error) {
      console.error(error);
      status.textContent = error.message || "No se pudo publicar.";
    } finally {
      button.disabled = false;
    }
  });

  document.addEventListener("click", async event => {
    const button = event.target.closest("[data-als-delete]");
    if (!button) return;
    if (!confirm(t("¿Eliminar este mensaje?"))) return;

    const { error } = await db().from("forum_posts")
      .delete().eq("id", button.dataset.alsDelete);

    if (error) {
      console.error(error);
      alert(t("No se pudo eliminar el mensaje."));
      return;
    }

    await render();
  });

  function observe() {
    const section = $("community");
    if (!section) return;

    new MutationObserver(() => {
      if (section.querySelector(".member-directory")) render();
    }).observe(section, { childList: true, subtree: true });

    if (section.querySelector(".member-directory")) render();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", observe, { once: true });
  } else {
    observe();
  }

  document.addEventListener("click", event => {
    if (event.target.closest('[data-go="community"],[data-go="forum"]')) {
      setTimeout(render, 500);
    }
  });
})();
