(() => {
  "use strict";
  if(window.__ALS_QURAN_SETTINGS_CARD__)return;
  window.__ALS_QURAN_SETTINGS_CARD__=true;
  const $=id=>document.getElementById(id);
  function addSelect(parent,id,label,options,key,fallback){
    const wrap=document.createElement("label");wrap.style.cssText="display:block;margin:10px 0;font-weight:650";
    wrap.append(document.createTextNode(label));
    const select=document.createElement("select");select.id=id;select.className="field";
    options.forEach(([value,text])=>{const option=document.createElement("option");option.value=value;option.textContent=text;select.append(option);});
    select.value=localStorage.getItem(key)||fallback;
    select.addEventListener("change",()=>localStorage.setItem(key,select.value));
    wrap.append(select);parent.append(wrap);return select;
  }
  function build(){
    const settings=$("settings");if(!settings||$("als-quran-settings-card"))return;
    const card=document.createElement("section");card.id="als-quran-settings-card";card.className="card";card.dataset.alsCategory="quran";
    const title=document.createElement("h3");title.textContent="📖 Corán y Mushaf";
    const intro=document.createElement("p");intro.className="muted";intro.textContent="Guarda el aspecto, el idioma de traducción y el recitador que prefieres para la lectura.";
    card.append(title,intro);
    addSelect(card,"alsQuranTheme","Apariencia del Mushaf",[["light","Claro"],["dark","Oscuro"]],"als_mushaf_theme","light");
    addSelect(card,"alsQuranLanguage","Idioma de traducción",[["es","Español"],["en","English"],["ar","العربية"]],"als_mushaf_language",localStorage.getItem("alsunnah_language")||"es");
    addSelect(card,"alsQuranReciter","Recitador",[["ar.alafasy","Mishary Alafasy"],["ar.abdurrahmaansudais","Abdul Rahman Al-Sudais"],["ar.husary","Mahmoud Al-Husary"],["ar.minshawi","Mohamed Al-Minshawi"]],"als_mushaf_reciter","ar.alafasy");
    const button=document.createElement("button");button.type="button";button.className="btn";button.textContent="Abrir ajustes avanzados del Mushaf";
    button.addEventListener("click",()=>{if(typeof window.alsOpenMushafSettings==="function")window.alsOpenMushafSettings();else alert("Abre primero el Mushaf y vuelve a intentarlo.");});
    card.append(button);settings.append(card);
    $("alsQuranLanguage").addEventListener("change",()=>{localStorage.setItem("als_mushaf_language",$("alsQuranLanguage").value);});
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",build,{once:true});else build();
  const observer=new MutationObserver(build);observer.observe(document.documentElement,{childList:true,subtree:true});
})();