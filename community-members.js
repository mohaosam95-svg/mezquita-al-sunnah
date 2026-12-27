(() => {
  "use strict";
  if (window.__ALS_MEMBER_DIRECTORY__ || window.__ALS_AUTH_MEMBER_DIRECTORY__) return;
  window.__ALS_MEMBER_DIRECTORY__ = true;

  const $ = id => document.getElementById(id);
  const db = () => window.mezquitaSupabase;
  const lang = () => ["es","en","ar"].includes(localStorage.getItem("alsunnah_language")) ? localStorage.getItem("alsunnah_language") : "es";
  const words = {
    es:{loading:"Cargando miembros…",error:"No se pudieron cargar los miembros: ",empty:"Todavía no hay miembros registrados.",search:"Buscar por nombre o responsabilidad…",member:"Miembro",admin:"Administrador",imam:"Imam",teacher:"Profesor",reciter:"Recitador",volunteer:"Voluntario",description:"Descripción",noDescription:"Este miembro todavía no ha añadido una descripción.",roles:"Responsabilidades",joined:"Miembro desde",close:"Cerrar",photo:"Ver fotografía",noPhoto:"Sin fotografía",profile:"Perfil del miembro",retry:"Volver a cargar"},
    en:{loading:"Loading members…",error:"Could not load members: ",empty:"There are no registered members yet.",search:"Search by name or responsibility…",member:"Member",admin:"Administrator",imam:"Imam",teacher:"Teacher",reciter:"Reciter",volunteer:"Volunteer",description:"Description",noDescription:"This member has not added a description yet.",roles:"Responsibilities",joined:"Member since",close:"Close",photo:"View photo",noPhoto:"No photo",profile:"Member profile",retry:"Reload"},
    ar:{loading:"جارٍ تحميل الأعضاء…",error:"تعذّر تحميل الأعضاء: ",empty:"لا يوجد أعضاء مسجلون بعد.",search:"ابحث بالاسم أو المسؤولية…",member:"عضو",admin:"مدير",imam:"إمام",teacher:"أستاذ",reciter:"قارئ",volunteer:"متطوع",description:"نبذة",noDescription:"لم يضف هذا العضو نبذة بعد.",roles:"المسؤوليات",joined:"عضو منذ",close:"إغلاق",photo:"عرض الصورة",noPhoto:"لا توجد صورة",profile:"ملف العضو",retry:"إعادة التحميل"}
  };
  const t = key => words[lang()][key] || key;
  const el = (tag, cls, value) => { const n=document.createElement(tag); if(cls)n.className=cls; if(value!==undefined)n.textContent=value; return n; };
  let members = [];
  let loaded = false;
  let loading = null;
  let modal = null;

  function displayName(p) {
    if (lang()==="ar" && p.display_name_ar) return p.display_name_ar;
    return p.display_name || [p.first_name,p.last_name].filter(Boolean).join(" ") || t("member");
  }
  function roleNames(p) {
    const roles = new Set([...(p.communityRoles||[]), ...(p.role && !["member","admin","superadmin","recitador"].includes(p.role)?[p.role]:[])]);
    const labels = [];
    if (p.role==="admin" || p.role==="superadmin") labels.push(t("admin"));
    for (const role of ["imam","teacher","recitador","volunteer"]) if (roles.has(role)) labels.push(t(role==="recitador"?"reciter":role));
    if (!labels.length) labels.push(t("member"));
    return labels;
  }
  function ensureModal() {
    if (modal) return modal;
    const style=el("style");
    style.textContent=`
      .als-member-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,245px),1fr));gap:10px}
      .als-member-card{display:flex;align-items:center;gap:12px;width:100%;min-width:0;padding:12px;border:1px solid #dfe8e0;border-radius:14px;background:#fff;color:#17231b;text-align:left;cursor:pointer}.als-member-avatar-button{border:0;background:transparent;padding:0;border-radius:50%;cursor:zoom-in;flex:none;line-height:0}.als-member-avatar-button .als-member-avatar{display:block}
      .als-member-card:active{transform:scale(.99)}
      .als-member-avatar{width:58px;height:58px;flex:none;border-radius:50%;object-fit:cover;background:#e8efe9;border:2px solid #e1e9e2}
      .als-member-avatar-fallback{display:grid;place-items:center;font-size:23px;color:#14532d}
      .als-member-card strong{display:block;overflow-wrap:anywhere}
      .als-member-card small{display:block;color:#66736a;margin-top:3px}
      .als-member-modal,.als-photo-lightbox{position:fixed;inset:0;z-index:1000000;display:none;align-items:center;justify-content:center;padding:18px;background:#071b11b8;backdrop-filter:blur(5px)}
      .als-member-modal.open,.als-photo-lightbox.open{display:flex}
      .als-member-dialog{width:min(560px,100%);max-height:min(88dvh,850px);overflow:auto;border-radius:20px;background:#f8faf8;padding:18px;box-shadow:0 20px 70px #0005}
      .als-member-dialog-head{display:flex;justify-content:space-between;align-items:center;gap:12px}
      .als-member-dialog-head h3{margin:0;color:#0a4d2c}
      .als-member-close{border:0;border-radius:10px;background:#e8efe9;color:#14532d;padding:9px 12px;font:inherit;font-weight:700}
      .als-member-profile-top{display:flex;align-items:center;gap:15px;margin:18px 0}
      .als-member-profile-photo{width:104px;height:104px;border-radius:50%;object-fit:cover;border:3px solid #d8c17b;background:#e8efe9;cursor:zoom-in;flex:none}
      .als-member-profile-photo-fallback{display:grid;place-items:center;font-size:34px;color:#14532d;cursor:default}
      .als-member-profile-name{font-size:20px;font-weight:850;overflow-wrap:anywhere}
      .als-member-role-chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:7px}
      .als-member-role-chip{border-radius:99px;background:#e6efe8;color:#14532d;padding:5px 9px;font-size:12px;font-weight:700}
      .als-member-badges{display:grid;grid-template-columns:repeat(auto-fit,minmax(125px,1fr));gap:9px;margin-top:8px}.als-member-badge{display:flex;align-items:center;gap:9px;min-width:0;padding:9px;border:1px solid #e5dfc7;border-radius:12px;background:#fffdf5}.als-member-badge img{width:48px;height:48px;object-fit:contain;flex:none;border-radius:9px;background:#f7f3e5}.als-member-badge strong{display:block;font-size:13px;overflow-wrap:anywhere}.als-member-badge small{display:block;color:#66736a;font-size:11px;overflow-wrap:anywhere}
      .als-member-section{border-top:1px solid #e0e8e1;padding-top:13px;margin-top:13px}
      .als-member-section h4{margin:0 0 7px;color:#174c32}
      .als-member-section p{white-space:pre-wrap;overflow-wrap:anywhere;margin:0;color:#334238}
      .als-photo-lightbox img{max-width:96vw;max-height:90dvh;object-fit:contain;border-radius:12px;box-shadow:0 12px 55px #0008}
      .als-photo-lightbox button{position:absolute;top:max(16px,env(safe-area-inset-top));right:16px;border:0;border-radius:50%;width:44px;height:44px;background:#fff;color:#123d29;font-size:22px}
      html[dir="rtl"] .als-member-card,html[dir="rtl"] .als-member-profile-top{direction:rtl;text-align:right}
      @media(max-width:420px){.als-member-profile-photo{width:84px;height:84px}.als-member-dialog{padding:14px}.als-member-card{padding:10px}}
    `;
    document.head.append(style);
    modal=el("div","als-member-modal");modal.id="alsMemberProfileModal";modal.setAttribute("role","dialog");modal.setAttribute("aria-modal","true");modal.setAttribute("aria-label",t("profile"));
    const dialog=el("div","als-member-dialog");
    const head=el("div","als-member-dialog-head");head.append(el("h3","",t("profile")));
    const close=el("button","als-member-close","× "+t("close"));close.type="button";close.onclick=()=>modal.classList.remove("open");head.append(close);
    const body=el("div");body.id="alsMemberProfileBody";dialog.append(head,body);modal.append(dialog);document.body.append(modal);
    modal.addEventListener("click",e=>{if(e.target===modal)modal.classList.remove("open")});
    document.addEventListener("keydown",e=>{if(e.key==="Escape"){modal.classList.remove("open");photoBox?.classList.remove("open")}});
    let photoBox=el("div","als-photo-lightbox");photoBox.id="alsMemberPhotoLightbox";
    const big=el("img");big.alt=t("photo");const x=el("button","","×");x.type="button";x.setAttribute("aria-label",t("close"));x.onclick=()=>photoBox.classList.remove("open");photoBox.append(big,x);photoBox.addEventListener("click",e=>{if(e.target===photoBox)photoBox.classList.remove("open")});document.body.append(photoBox);
    modal._photoBox=photoBox;modal._photoImage=big;
    return modal;
  }
  function openPhoto(url) {
    if(!url)return;
    const box=ensureModal();box._photoImage.src=url;box._photoBox.classList.add("open");
  }
  function renderProfile(p) {
    const box=ensureModal();const body=$("alsMemberProfileBody");body.replaceChildren();
    const top=el("div","als-member-profile-top");
    let photo;
    if(p.avatar_url){photo=el("img","als-member-profile-photo");photo.src=p.avatar_url;photo.alt=t("photo");photo.loading="lazy";photo.onclick=()=>openPhoto(p.avatar_url)}
    else {photo=el("div","als-member-profile-photo als-member-profile-photo-fallback","👤");photo.setAttribute("aria-label",t("noPhoto"))}
    const identity=el("div");identity.append(el("div","als-member-profile-name",displayName(p)));
    const chips=el("div","als-member-role-chips");roleNames(p).forEach(role=>chips.append(el("span","als-member-role-chip",role)));identity.append(chips);top.append(photo,identity);body.append(top);
    if(Array.isArray(p.badges)&&p.badges.length){const section=el("section","als-member-section");section.append(el("h4","","🏅 Insignias"));const list=el("div","als-member-badges");p.badges.forEach(badge=>{const item=el("div","als-member-badge");if(badge.image_url){const image=el("img");image.src=badge.image_url;image.alt=badge.name||"Insignia";image.loading="lazy";item.append(image)}const info=el("div");info.append(el("strong","",badge.name||"Insignia"));if(badge.description)info.append(el("small","",badge.description));item.append(info);list.append(item)});section.append(list);body.append(section)}
    const desc=el("section","als-member-section");desc.append(el("h4","",t("description")),el("p","",p.bio||t("noDescription")));body.append(desc);
    if(p.created_at){const joined=el("section","als-member-section");joined.append(el("h4","",t("joined")),el("p","",new Date(p.created_at).toLocaleDateString(lang()==="ar"?"ar":lang()==="en"?"en":"es")));body.append(joined)}
    box.classList.add("open");
  }
  async function loadMembers(force=false) {
    if(loading)return loading;
    if(loaded&&!force)return members;
    const client=db();if(!client)throw new Error("Supabase no está conectado.");
    loading=(async()=>{
      const {data:auth,error:authError}=await client.auth.getSession();if(authError)throw authError;if(!auth?.session?.user)throw new Error("Inicia sesión para consultar los miembros.");
      const {data,error}=await client.from("profiles").select("id,first_name,last_name,display_name,display_name_ar,bio,avatar_url,role,created_at").order("first_name",{ascending:true});
      if(error)throw error;
      const ids=(data||[]).map(p=>p.id);
      let roleRows=[],badgeRows=[];
      if(ids.length){const [roleResult,badgeResult]=await Promise.all([client.from("community_member_roles").select("user_id,role_slug").in("user_id",ids),client.from("member_badges").select("member_id,badge_id").in("member_id",ids)]);if(roleResult.error)console.warn("Roles de miembros:",roleResult.error.message);roleRows=roleResult.data||[];if(badgeResult.error)throw new Error("No se pudieron cargar las insignias: "+badgeResult.error.message);badgeRows=badgeResult.data||[];}
      const byId=new Map();roleRows.forEach(r=>{if(!byId.has(r.user_id))byId.set(r.user_id,[]);byId.get(r.user_id).push(r.role_slug)});
      const badgeIds=[...new Set(badgeRows.map(row=>row.badge_id).filter(Boolean))];let badgeCatalog=[];if(badgeIds.length){const {data:catalog,error:catalogError}=await client.from("community_badges").select("id,name,description,image_url").in("id",badgeIds);if(catalogError)throw new Error("No se pudieron cargar los datos de las insignias: "+catalogError.message);badgeCatalog=catalog||[];}
      const badgeById=new Map(badgeCatalog.map(badge=>[badge.id,badge]));const badgesByMember=new Map();badgeRows.forEach(row=>{const badge=badgeById.get(row.badge_id);if(badge){if(!badgesByMember.has(row.member_id))badgesByMember.set(row.member_id,[]);badgesByMember.get(row.member_id).push(badge)}});
      members=(data||[]).map(p=>({...p,communityRoles:byId.get(p.id)||[],badges:badgesByMember.get(p.id)||[]}));loaded=true;return members;
    })().finally(()=>{loading=null});
    return loading;
  }
  async function openProfile(id) {
    const box=ensureModal();const body=$("alsMemberProfileBody");body.replaceChildren(el("p","",t("loading")));box.classList.add("open");
    try{const all=await loadMembers();const member=all.find(p=>p.id===id);if(!member)throw new Error("No se encontró el perfil.");renderProfile(member);}
    catch(error){body.replaceChildren(el("p","",error.message));}
  }
  function renderDirectory() {
    if (window.__ALS_AUTH_MEMBER_DIRECTORY__) return;
    const section=$("community");if(!section)return;
    const directory=section.querySelector(".member-directory");if(!directory)return;
    directory.replaceChildren();
    const status=el("p","muted",t("loading"));status.id="alsMemberDirectoryStatus";directory.append(status);
    loadMembers().then(all=>{
      if(!directory.isConnected)return;
      directory.replaceChildren();
      if(!all.length){directory.append(el("p","muted",t("empty")));return;}
      const search=$("alsMemberDirectorySearch");
      const grid=el("div","als-member-grid");
      const draw=()=>{
        grid.replaceChildren();
        const q=(search?.value||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim();
        const filtered=all.filter(p=>!q||[p.display_name,p.first_name,p.last_name,p.display_name_ar,p.bio,...roleNames(p)].join(" ").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().includes(q));
        if(!filtered.length){grid.append(el("p","muted",t("empty")));return;}
        filtered.forEach(p=>{
          const button=el("div","als-member-card");button.tabIndex=0;button.setAttribute("role","button");button.addEventListener("click",()=>void openProfile(p.id));
          button.addEventListener("keydown",event=>{if(event.target===button&&(event.key==="Enter"||event.key===" ")){event.preventDefault();void openProfile(p.id)}});
          if(p.avatar_url){
            const zoom=el("button","als-member-avatar-button");zoom.type="button";zoom.setAttribute("aria-label",t("photo"));zoom.addEventListener("click",event=>{event.stopPropagation();openPhoto(p.avatar_url)});
            const avatar=el("img","als-member-avatar");avatar.src=p.avatar_url;avatar.alt=t("photo");avatar.loading="lazy";zoom.append(avatar);button.append(zoom);
          }else{button.append(el("span","als-member-avatar als-member-avatar-fallback","👤"))}
          const info=el("span");info.append(el("strong","",displayName(p)),el("small","",roleNames(p).join(" · ")));button.append(info);grid.append(button);
        });
      };
      if(search){search.oninput=draw;}
      draw();directory.append(grid);
    }).catch(error=>{if(directory.isConnected){directory.replaceChildren(el("p","notice",t("error")+error.message));const retry=el("button","btn secondary",t("retry"));retry.type="button";retry.onclick=()=>{loaded=false;renderDirectory()};directory.append(retry)}});
  }
  function observe() {
    const section=$("community");if(!section)return;
    const start=()=>{if(window.__ALS_AUTH_MEMBER_DIRECTORY__)return;const directory=section.querySelector(".member-directory");if(directory&&!directory.dataset.alsLoaded){directory.dataset.alsLoaded="1";renderDirectory()}};
    new MutationObserver(start).observe(section,{childList:true,subtree:true});start();
  }
  window.openAlsMemberProfile=openProfile;
  window.openAlsMemberPhoto=openPhoto;
  window.refreshAlsMemberDirectory=()=>{loaded=false;renderDirectory()};
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",observe,{once:true});else observe();
  document.addEventListener("click",event=>{if(event.target.closest('[data-go="community"]'))setTimeout(()=>{loaded=false;renderDirectory()},150)});
  document.addEventListener("als:language-changed",()=>{loaded=false;renderDirectory()});
  document.addEventListener("als:member-badges-changed",()=>{loaded=false;renderDirectory()});
  db()?.auth?.onAuthStateChange((event,session)=>{if(session&&["SIGNED_IN","INITIAL_SESSION"].includes(event)){loaded=false;setTimeout(renderDirectory,150)}});
})();