(() => {
  "use strict";
  if (window.__ALS_MEMBER_SEARCH__) return;
  window.__ALS_MEMBER_SEARCH__ = true;
  const labels = {
    es: { placeholder: "Buscar miembros por nombre o rol…", count: n => n + " miembros", empty: "No hay miembros que coincidan." },
    en: { placeholder: "Search members by name or role…", count: n => n + " members", empty: "No matching members." },
    ar: { placeholder: "ابحث عن الأعضاء بالاسم أو الدور…", count: n => n + " أعضاء", empty: "لا يوجد أعضاء مطابقون." }
  };
  const language = () => labels[localStorage.getItem("alsunnah_language")] ? localStorage.getItem("alsunnah_language") : "es";
  const normalize = value => String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase();
  function attach() {
    const section = document.getElementById("community");
    const directory = section?.querySelector(".member-directory");
    if (!directory || section.querySelector("#alsMemberSearch")) return;
    const words = labels[language()];
    const wrap = document.createElement("div");
    wrap.id = "alsMemberSearch";
    wrap.style.cssText = "margin:12px 0 14px;display:grid;gap:7px";
    const input = document.createElement("input");
    input.type = "search";
    input.id = "alsMemberSearchInput";
    input.autocomplete = "off";
    input.placeholder = words.placeholder;
    input.setAttribute("aria-label", words.placeholder);
    input.style.cssText = "width:100%;box-sizing:border-box;padding:12px 14px;border:1px solid #d5e0d7;border-radius:12px;background:#fff;font:inherit";
    const status = document.createElement("small");
    status.id = "alsMemberSearchStatus";
    status.style.color = "#66736a";
    wrap.append(input,status);
    directory.parentNode.insertBefore(wrap,directory);
    function filter() {
      const term = normalize(input.value);
      let visible = 0, total = 0;
      [...directory.children].forEach(card => {
        if (card.id === "alsMemberSearchEmpty") return;
        total++;
        const match = !term || normalize(card.textContent).includes(term);
        card.hidden = !match;
        if (match) visible++;
      });
      status.textContent = term && visible === 0 ? words.empty : words.count(visible);
    }
    input.addEventListener("input",filter);
    new MutationObserver(filter).observe(directory,{childList:true,subtree:false});
    filter();
  }
  const observer = new MutationObserver(attach);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded",()=>{attach();observer.observe(document.body,{childList:true,subtree:true});},{once:true});
  else { attach(); observer.observe(document.body,{childList:true,subtree:true}); }
  document.getElementById("language")?.addEventListener("change",()=>{const input=document.getElementById("alsMemberSearchInput");if(input){input.placeholder=labels[language()].placeholder;input.setAttribute("aria-label",input.placeholder);}});
})();
