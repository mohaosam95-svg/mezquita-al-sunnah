(() => {
  "use strict";
  if (window.__ALS_PODIOS_VISTAS__) return;
  window.__ALS_PODIOS_VISTAS__ = true;

  const sb = () => window.mezquitaSupabase;
  const $ = id => document.getElementById(id);
  const metrics = [
    {id:"attendance",title:"Asistencia a la mezquita",icon:"🕌",rpc:"get_attendance_podium",field:"visit_count",unit:"visitas"},
    {id:"prayers",title:"Rezos completados",icon:"🤲",rpc:"get_prayer_podium",field:"completed_prayers",unit:"rezos"},
    {id:"tasbih",title:"Repeticiones de Tasbih",icon:"📿",rpc:"get_tasbih_podium",field:"repetitions",unit:"repeticiones"},
    {id:"quran",title:"Lectura del Corán",icon:"📖",rpc:"get_quran_podium",field:"ayah_count",unit:"aleyas"}
  ];

  const VALID_PERIODS = new Set(["all", "month", "today"]);
  const storedPeriod = localStorage.getItem("alsunnah_podium_period");
  let period = VALID_PERIODS.has(storedPeriod) ? storedPeriod : "all";
  localStorage.setItem("alsunnah_podium_period", period);
  let members = [];
  let scores = {};
  let active = null;
  let requestVersion = 0;

  const style = document.createElement("style");
  style.textContent = `
    #podiums .pv-menu{display:grid;gap:12px}
    #podiums.pv-ranking-open .pv-intro,#podiums.pv-ranking-open .pv-menu-label,#podiums.pv-ranking-open .pv-period-menu{display:none!important}
    #podiums.pv-ranking-open .pv-detail.open{display:block;width:100%;min-width:0}
    #podiums .pv-stairs{width:100%;box-sizing:border-box}
    #podiums .pv-winner{box-sizing:border-box;min-width:0;overflow:hidden}
    #podiums .pv-name{line-height:1.35}
    #podiums .pv-avatar-placeholder{display:grid;place-items:center;border-radius:50%;background:#e5eee7;color:#14532d;font-weight:850;flex:none}
    #podiums .pv-member .pv-avatar-placeholder{width:43px;height:43px;font-size:15px}
    #podiums .pv-card-leader .pv-avatar-placeholder{width:39px;height:39px;font-size:13px;border:2px solid #c49b36}
    @media(max-width:390px){#podiums .pv-stairs{gap:4px}#podiums .pv-winner{padding:9px 3px 11px}#podiums .pv-photo{width:48px;height:48px}#podiums .pv-winner.first .pv-photo{width:58px;height:58px}#podiums .pv-name{font-size:10px}}
    #podiums .pv-card{width:100%;text-align:left;border:1px solid #e1e8e2;
      background:white;border-radius:16px;padding:15px;display:flex;
      align-items:center;gap:13px;color:#17231b}
    #podiums .pv-card:active{transform:scale(.99)}
    #podiums .pv-icon{font-size:29px}
    #podiums .pv-card strong{display:block}
    #podiums .pv-card small{color:#66736a}
    #podiums .pv-detail{display:none}
    #podiums .pv-detail.open{display:block}
    #podiums .pv-stairs{display:grid;grid-template-columns:1fr 1.12fr 1fr;
      gap:7px;align-items:end;margin:22px 0 20px}
    #podiums .pv-winner{min-width:0;text-align:center;border-radius:15px 15px 8px 8px;
      padding:10px 4px 13px;background:#f2f4f3;border:1px solid #d5dadd;
      display:flex;flex-direction:column;align-items:center;justify-content:flex-end}
    #podiums .pv-winner.first{min-height:190px;background:linear-gradient(#fff5cf,#f5df9b);
      border-color:#c49b36}
    #podiums .pv-winner.second{min-height:155px;background:linear-gradient(#f7f8f9,#dce1e5)}
    #podiums .pv-winner.third{min-height:130px;background:linear-gradient(#fff4eb,#e8c0a3)}
    #podiums .pv-photo{width:62px;height:62px;border-radius:50%;object-fit:cover;
      border:3px solid white;box-shadow:0 2px 8px #0002;background:#e6ece7}
    #podiums .pv-winner.first .pv-photo{width:76px;height:76px;border-color:#c49b36}
    #podiums .pv-medal{font-size:26px;margin:5px 0}
    #podiums .pv-name{font-size:12px;font-weight:800;overflow-wrap:anywhere;
      max-width:100%;margin-top:5px}
    #podiums .pv-score{font-size:12px;color:#425347;margin-top:4px}
    #podiums .pv-full-list{display:grid;gap:7px}
    #podiums .pv-member{display:flex;align-items:center;gap:10px;
      border:1px solid #e1e8e2;border-radius:13px;padding:9px;background:white}
    #podiums .pv-member img{width:43px;height:43px;border-radius:50%;object-fit:cover;
      background:#e6ece7;flex:none}
    #podiums .pv-position{width:28px;font-weight:850;color:#66736a;text-align:center}
    #podiums .pv-member-info{flex:1;min-width:0}
    #podiums .pv-member-info strong{display:block;overflow-wrap:anywhere}
    #podiums .pv-member-info small{color:#66736a}
    #podiums .pv-points{font-size:12px;font-weight:850;color:#0a4d2c;white-space:nowrap}
    #podiums .pv-back{border:0;background:#e8efe9;color:#0a4d2c;
      border-radius:10px;padding:10px 13px;font-weight:750;margin:5px 0 14px}
    #podiums .pv-period{width:100%;padding:11px;border:1px solid #dce5dd;
      border-radius:10px;background:white;margin:8px 0 15px}
    #podiums .pv-loading,#podiums .pv-error{padding:20px;text-align:center;color:#66736a}
    #podiums .pv-crown{color:#a67c18;font-size:21px}
    #podiums .pv-card-leader{margin-top:11px;padding:10px;border:1px solid #c49b36;
      border-radius:12px;background:linear-gradient(110deg,#fff5cf,#f5df9b);
      display:flex;align-items:center;gap:9px;color:#49380c}
    #podiums .pv-card-leader img{width:39px;height:39px;border-radius:50%;
      object-fit:cover;border:2px solid #c49b36;flex:none}
    #podiums .pv-card-leader-info{min-width:0;flex:1}
    #podiums .pv-card-leader-info strong{display:block;overflow-wrap:anywhere}
    #podiums .pv-card-leader-info small{color:#725a1d}
    #podiums .pv-period-menu{width:100%;padding:11px;border:1px solid #dce5dd;
      border-radius:10px;background:white;margin:8px 0 15px}
    #podiums .pv-card{display:block}

  `;
  document.head.appendChild(style);

  function initials(name) {
    return String(name||"M").trim().split(/\s+/).slice(0,2).map(part=>part[0]||"").join("").toUpperCase()||"M";
  }
  function photo(url,name) {
    const fallback=()=>{
      const node=document.createElement("div");
      node.className="pv-photo pv-avatar-placeholder";
      node.textContent=initials(name);
      node.setAttribute("aria-label","Sin fotografía");
      return node;
    };
    if(!url)return fallback();
    const img=document.createElement("img");
    img.className="pv-photo";img.alt="Fotografía de "+name;img.src=url;
    img.onerror=()=>img.replaceWith(fallback());
    return img;
  }

  function baseNameOf(p) {
    return p.display_name ||
      [p.first_name,p.last_name].filter(Boolean).join(" ") ||
      p.full_name || "Miembro";
  }

  function nameOf(p) {
    const roles = new Set(p.communityRoles || []);
    const imam = roles.has("imam"), teacher = roles.has("teacher");
    const language = localStorage.getItem("alsunnah_language") || "es";
    const base = language === "ar" && p.display_name_ar ? p.display_name_ar : baseNameOf(p);
    if (!imam && !teacher) return base;
    if (language === "ar") return (imam ? "الإمام " : "الأستاذ ") + base;
    return "Sr. " + base;
  }

  function profileId(p) {
    return p.id || p.user_id || p.profile_id || null;
  }

  function scoreOf(row, metric) {
    return Number(row?.[metric.field] ??
      row?.score ?? row?.total ?? row?.count ?? 0);
  }

  async function loadData(metric, selectedPeriod = period) {
    const client = sb();
    if (!client) throw Error("No se ha conectado Supabase.");

    // No ejecutar consultas de perfil ni RPC hasta que Supabase haya
    // recuperado una sesión autenticada válida en este dispositivo.
    const { data: authData, error: authError } = await client.auth.getSession();
    if (authError) throw authError;
    if (!authData?.session?.user) {
      throw new Error("AUTH_SESSION_REQUIRED: inicia sesión para consultar las clasificaciones.");
    }

    const [profileResult, scoreResult] = await Promise.all([
      client.from("profiles")
        .select("id,first_name,last_name,display_name,display_name_ar,avatar_url,role")
        .order("first_name",{ascending:true}),
      client.rpc(metric.rpc,{p_period:selectedPeriod})
    ]);

    if (profileResult.error) throw profileResult.error;
    if (scoreResult.error) throw scoreResult.error;

    const profiles = profileResult.data || [];
    const ids = profiles.map(profile => profile.id);
    if (ids.length) {
      const {data: roleRows, error: roleError} = await client.from("community_member_roles")
        .select("user_id,role_slug").in("user_id",ids).in("role_slug",["imam","teacher"]);
      if (roleError) console.warn("No se pudieron cargar tratamientos de clasificación:",roleError.message);
      const rolesByMember = new Map();
      (roleRows || []).forEach(role => {
        if (!rolesByMember.has(role.user_id)) rolesByMember.set(role.user_id,[]);
        rolesByMember.get(role.user_id).push(role.role_slug);
      });
      profiles.forEach(profile => { profile.communityRoles = rolesByMember.get(profile.id) || []; });
    }
    const rows = scoreResult.data || [];
    const byId = new Map();

    rows.forEach(r => {
      const id = profileId(r);
      if (id) byId.set(String(id),r);
    });

    return profiles.map(p => {
      const row = byId.get(String(p.id)) ||
        rows.find(r =>
          r.display_name &&
          r.display_name === baseNameOf(p)
        );
      return {...p,score:scoreOf(row,metric)};
    }).sort((a,b) =>
      b.score-a.score || nameOf(a).localeCompare(nameOf(b),"es")
    );
  }

  function memberRow(member,index,metric) {
    const row = document.createElement("div");
    row.className = "pv-member";

    const position = document.createElement("span");
    position.className = "pv-position";
    position.textContent = index+1;

    const img = photo(member.avatar_url,nameOf(member));
    img.classList.add("pv-member-avatar");
    if (member.avatar_url) {
      img.style.cursor = "zoom-in";
      img.addEventListener("click",event=>{event.stopPropagation();if(window.openAlsMemberPhoto)window.openAlsMemberPhoto(member.avatar_url);});
    }

    const info = document.createElement("div");
    info.className = "pv-member-info";
    const name = document.createElement("strong");
    name.textContent = nameOf(member);
    if (localStorage.getItem("alsunnah_language") === "ar") name.classList.add("arabic-text");
    const detail = document.createElement("small");
    detail.textContent = index===0 ? "Primer puesto" :
      index===1 ? "Segundo puesto" :
      index===2 ? "Tercer puesto" : "Miembro";
    info.append(name,detail);

    const points = document.createElement("span");
    points.className = "pv-points";
    points.textContent = member.score+" "+metric.unit;

    row.append(position,img,info,points);
    row.tabIndex = 0;
    row.setAttribute("role","button");
    row.setAttribute("aria-label","Abrir perfil de " + nameOf(member));
    row.addEventListener("click",()=>{ if (member.id && window.openAlsMemberProfile) void window.openAlsMemberProfile(member.id); });
    row.addEventListener("keydown",event=>{ if ((event.key==="Enter" || event.key===" ") && member.id && window.openAlsMemberProfile) { event.preventDefault(); void window.openAlsMemberProfile(member.id); } });
    return row;
  }

  function drawDetail(box,rows,metric) {
    box.replaceChildren();

    const top = rows.slice(0,3);
    const stairs = document.createElement("div");
    stairs.className = "pv-stairs";

    const order = [
      {member:top[1],place:2,medal:"🥈",cls:"second"},
      {member:top[0],place:1,medal:"👑",cls:"first"},
      {member:top[2],place:3,medal:"🥉",cls:"third"}
    ];

    order.forEach(item => {
      const card = document.createElement("div");
      card.className = "pv-winner "+item.cls;

      if (item.member) {
        const winnerPhoto = photo(item.member.avatar_url,nameOf(item.member));
        if (item.member.avatar_url) {
          winnerPhoto.style.cursor = "zoom-in";
          winnerPhoto.addEventListener("click",event=>{event.stopPropagation();if(window.openAlsMemberPhoto)window.openAlsMemberPhoto(item.member.avatar_url);});
        }
        card.appendChild(winnerPhoto);
        const medal = document.createElement("div");
        medal.className = "pv-medal";
        medal.textContent = item.medal;
        const name = document.createElement("div");
        name.className = "pv-name";
        name.textContent = nameOf(item.member);
        const score = document.createElement("div");
        score.className = "pv-score";
        score.textContent = item.member.score+" "+metric.unit;
        card.append(medal,name,score);
        card.tabIndex = 0;
        card.setAttribute("role","button");
        card.setAttribute("aria-label","Abrir perfil de " + nameOf(item.member));
        card.addEventListener("click",()=>{ if (item.member.id && window.openAlsMemberProfile) void window.openAlsMemberProfile(item.member.id); });
      } else {
        const medal = document.createElement("div");
        medal.className = "pv-medal";
        medal.textContent = item.medal;
        const name = document.createElement("div");
        name.className = "pv-name";
        name.textContent = "Sin clasificar";
        card.append(medal,name);
      }
      stairs.appendChild(card);
    });

    box.appendChild(stairs);

    const heading = document.createElement("h3");
    heading.textContent = "Todos los miembros";
    box.appendChild(heading);

    const list = document.createElement("div");
    list.className = "pv-full-list";
    rows.forEach((member,index) =>
      list.appendChild(memberRow(member,index,metric))
    );
    box.appendChild(list);

    if (!rows.length) {
      const empty = document.createElement("p");
      empty.className = "pv-loading";
      empty.textContent = "Todavía no hay miembros registrados.";
      box.appendChild(empty);
    }
  }

  async function refreshPreviews(section) {
    const selectedPeriod = period;

    await Promise.all(metrics.map(async metric => {
      const button = section.querySelector(`[data-ranking="${metric.id}"]`);
      if (!button) return;

      const preview = button.querySelector(".pv-card-leader");
      if (!preview) return;

      preview.textContent = "Cargando primer puesto…";

      try {
        const rows = await loadData(metric, selectedPeriod);

        if (!section.isConnected || period !== selectedPeriod) return;

        preview.replaceChildren();

        if (!rows.length) {
          preview.textContent = "Todavía no hay participantes";
          return;
        }

        const leader = rows[0];
        const img = photo(leader.avatar_url,nameOf(leader));

        const info = document.createElement("div");
        info.className = "pv-card-leader-info";

        const name = document.createElement("strong");
        name.textContent = "👑 " + nameOf(leader);

        const score = document.createElement("small");
        score.textContent = leader.score + " " + metric.unit;

        info.append(name, score);
        preview.append(img, info);
      } catch (error) {
        if (!section.isConnected || period !== selectedPeriod) return;
        preview.textContent = "No se pudo cargar el primer puesto";
        console.error("Vista previa del ranking:", metric.id, error);
      }
    }));
  }

  function showMenu(section) {
    active = null;
    requestVersion++;

    section.classList.remove("pv-ranking-open");
    section.querySelectorAll(".pv-detail").forEach(x => x.classList.remove("open"));

    const menu = section.querySelector(".pv-menu");
    if (menu) menu.style.display = "grid";

    const title = section.querySelector("#pv-title");
    if (title) title.textContent = "🏆 Rankings de la comunidad";

    refreshPreviews(section);
  }

  async function openRanking(section, metric) {
    active = metric.id;
    section.classList.add("pv-ranking-open");
    const currentRequest = ++requestVersion;
    const selectedPeriod = period;

    const menu = section.querySelector(".pv-menu");
    if (menu) menu.style.display = "none";

    const title = section.querySelector("#pv-title");
    if (title) title.textContent = metric.icon + " " + metric.title;

    const detail = section.querySelector("#pv-detail");
    detail.classList.add("open");
    detail.innerHTML = `
      <button class="pv-back" id="pv-back">← Todos los rankings</button>
      <p class="muted">Clasificación: ${metric.title}</p>
      <select class="pv-period" id="pv-period">
        <option value="all">Desde siempre</option>
        <option value="month">Este mes</option>
        <option value="today">Hoy</option>
      </select>
      <div id="pv-results" class="pv-loading">Cargando clasificación…</div>
    `;

    const periodSelect = $("pv-period");
    periodSelect.value = selectedPeriod;

    $("pv-back").onclick = () => showMenu(section);

    periodSelect.onchange = () => {
      period = periodSelect.value;
      localStorage.setItem("alsunnah_podium_period", period);
      openRanking(section, metric);
    };

    try {
      const rows = await loadData(metric, selectedPeriod);

      if (
        !section.isConnected ||
        active !== metric.id ||
        period !== selectedPeriod ||
        requestVersion !== currentRequest
      ) return;

      const result = $("pv-results");
      if (result) drawDetail(result, rows, metric);

    } catch (error) {
      if (
        !section.isConnected ||
        active !== metric.id ||
        period !== selectedPeriod ||
        requestVersion !== currentRequest
      ) return;

      console.error("Podio:", error);

      const result = $("pv-results");
      if (result) {
        result.className = "pv-error";
        result.textContent = "No se pudo cargar el ranking: " + error.message;
      }
    }
  }

  function install() {
    const section = $("podiums");
    if (!section || section.dataset.pvInstalled) return;
    section.dataset.pvInstalled = "1";

    section.innerHTML = `
      <button class="back" data-go="home">← Inicio</button>
      <h2 id="pv-title">🏆 Rankings de la comunidad</h2>
      <p class="muted pv-intro">Consulta los primeros puestos y la clasificación completa de cada categoría.</p>
      <label class="pv-menu-label" for="pv-menu-period">Periodo de clasificación</label>
      <select class="pv-period-menu" id="pv-menu-period">
        <option value="all">Desde siempre</option>
        <option value="month">Este mes</option>
        <option value="today">Hoy</option>
      </select>
      <div class="pv-menu"></div>
      <div class="pv-detail" id="pv-detail"></div>
    `;

    const periodSelect = section.querySelector("#pv-menu-period");
    periodSelect.value = period;

    periodSelect.addEventListener("change", () => {
      period = periodSelect.value;
      localStorage.setItem("alsunnah_podium_period",period);
      refreshPreviews(section);
    });

    const menu = section.querySelector(".pv-menu");

    metrics.forEach(metric => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "pv-card";
      button.dataset.ranking = metric.id;

      const heading = document.createElement("div");
      heading.innerHTML = `
        <span class="pv-icon">${metric.icon}</span>
        <strong>${metric.title}</strong>
        <small>Abrir clasificación completa</small>
      `;

      const leader = document.createElement("div");
      leader.className = "pv-card-leader";
      leader.textContent = "Cargando primer puesto…";

      button.append(heading,leader);
      button.addEventListener("click",()=>openRanking(section,metric));
      menu.appendChild(button);
    });

    refreshPreviews(section);
  }

  window.addEventListener("als:podiums-refresh", () => {
    const section = $("podiums");
    if (!section?.dataset.pvInstalled) return;
    refreshPreviews(section);
    if (active) {
      const metric = metrics.find(item => item.id === active);
      if (metric) openRanking(section, metric);
    }
  });

  document.addEventListener("click",e => {
    if (e.target.closest('[data-go="podiums"]')) {
      setTimeout(install,180);
    }
  });

  document.addEventListener("DOMContentLoaded",() => {
    if ($("podiums")?.classList.contains("show")) install();
  });

  console.log("Podios individuales preparados.");
})();
