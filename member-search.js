(() => {
  "use strict";
  if (window.__ALS_MEMBER_SEARCH__) return;
  window.__ALS_MEMBER_SEARCH__ = true;
  const labels = {
    es:{placeholder:"Buscar miembros por nombre o rol…",empty:"No hay miembros que coincidan con tu búsqueda."},
    en:{placeholder:"Search members by name or role…",empty:"No members match your search."},
    ar:{placeholder:"ابحث عن الأعضاء بالاسم أو الدور…",empty:"لا يوجد أعضاء يطابقون بحثك."}
  };
  const language=()=>labels[localStorage.getItem("alsunnah_language")]?localStorage.getItem("alsunnah_language"):"es";
  const normalize=value=>String(value||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLocaleLowerCase().trim();
  function attach(){
    const section=document.getElementById("community"),directory=section?.querySelector(".member-directory");
    if(window.__ALS_AUTH_MEMBER_DIRECTORY__||!directory||section.querySelector("#alsMemberDirectorySearch")||section.querySelector("#alsMemberSearch"))return;
    const wrap=document.createElement("div");wrap.id="alsMemberSearch";wrap.style.cssText="margin:12px 0 14px;display:grid;gap:7px";
    const input=document.createElement("input");input.type="search";input.id="alsMemberSearchInput";input.autocomplete="off";
    input.placeholder=labels[language()].placeholder;input.setAttribute("aria-label",input.placeholder);
    input.style.cssText="width:100%;box-sizing:border-box;padding:12px 14px;border:1px solid #d5e0d7;border-radius:12px;background:#fff;font:inherit";
    const status=document.createElement("small");status.id="alsMemberSearchStatus";status.setAttribute("role","status");status.setAttribute("aria-live","polite");status.style.cssText="color:#a43b35;min-height:0";
    wrap.append(input,status);directory.parentNode.insertBefore(wrap,directory);
    function filter(){
      const term=normalize(input.value);let visible=0;
      directory.querySelectorAll(".member-list-card").forEach(card=>{
        const match=!term||normalize(card.textContent).includes(term);
        card.hidden=!match;card.style.setProperty("display",match?"":"none","important");
        if(match)visible++;
      });
      status.textContent=term&&visible===0?labels[language()].empty:"";
      status.hidden=!(term&&visible===0);
    }
    input.addEventListener("input",filter);
    new MutationObserver(filter).observe(directory,{childList:true});
    filter();
  }
  const observer=new MutationObserver(attach);
  const start=()=>{attach();if(document.body)observer.observe(document.body,{childList:true,subtree:true});};
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start,{once:true});else start();
  document.getElementById("language")?.addEventListener("change",()=>{
    const input=document.getElementById("alsMemberSearchInput");if(!input)return;
    input.placeholder=labels[language()].placeholder;input.setAttribute("aria-label",input.placeholder);
    const status=document.getElementById("alsMemberSearchStatus");if(status?.textContent)status.textContent=labels[language()].empty;
  });
})();