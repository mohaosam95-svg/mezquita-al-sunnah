(() => {
"use strict";
if (window.__ALSUNNAH_QURAN604__) return;
window.__ALSUNNAH_QURAN604__ = true;
const API="https://api.alquran.cloud/v1", $=id=>document.getElementById(id);
const state={page:1,loading:false,visited:new Map(),bookmarks:read("quran_bookmarks",[]),reciter:"ar.alafasy",tafAr:"",tafEs:""};
function read(k,d){try{return JSON.parse(localStorage.getItem("als_"+k))??d}catch{return d}}
function save(k,v){try{localStorage.setItem("als_"+k,JSON.stringify(v))}catch{}}
function node(tag,cls,txt){const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n}
async function get(url){const r=await fetch(url);if(!r.ok)throw Error("HTTP "+r.status);const j=await r.json();if(j.code&&j.code!==200)throw Error(j.status);return j.data}
function shell(){
 const s=$("quran");if(!s)return;
 s.innerHTML=`<button class="back" data-go="home">← Inicio</button>
 <style>
 #quran .qm{background:#f8f4e8;border:1px solid #d8c99e;border-radius:18px;padding:14px;color:#243528}
 #quran .qm-head{text-align:center;border-bottom:2px solid #d7c58f;padding:8px 0 14px}
 #quran .qm-head h3{margin:0;color:#14532d;font-size:23px}
 #quran .qm-tools{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:12px 0}
 #quran .qm-tools select,#quran .qm-tools input{width:100%;box-sizing:border-box;padding:10px;border:1px solid #d9dfd5;border-radius:10px;background:white}
 #quran .qm-nav{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:10px 0}
 #quran .qm button{border:0;border-radius:9px;padding:9px 11px;background:#14532d;color:white;font-weight:650}
 #quran .qm button:disabled{opacity:.4}
 #quran .qm-page{background:#fffdf7;border:1px solid #e3d8b8;border-radius:12px;padding:16px;min-height:300px;box-shadow:inset 0 0 0 5px #f7f0dc}
 #quran .qm-ayah{padding:14px 0;border-bottom:1px solid #eee6d2}
 #quran .qm-ar{font-family:"Noto Naskh Arabic","Amiri",serif;font-size:27px;line-height:2;text-align:justify;direction:rtl;color:#172e20}
 #quran .qm-tr{font-size:14px;line-height:1.7;color:#5a625b;margin:8px 0}
 #quran .qm-actions{display:flex;flex-wrap:wrap;gap:7px}
 #quran .qm-actions button{border:1px solid #d8dfd7;background:#f4f7f2;color:#14532d;font-size:12px}
 #quran .qm-taf{display:none;background:#f2f6f0;border-left:3px solid #c6a84d;padding:10px;margin-top:8px;line-height:1.65;font-size:13px}
 #quran .qm-taf.open{display:block}
 #quran .qm-status{font-size:13px;color:#657368;min-height:20px;margin:8px 0}
 #quran .qm audio{width:100%;margin:12px 0}
 #quran .qm .saved{background:#f8e9b9}
 @media(max-width:420px){#quran .qm-tools{grid-template-columns:1fr}#quran .qm-ar{font-size:24px}}
 </style>
 <div class="qm"><div class="qm-head"><h3>القرآن الكريم</h3><div>El Sagrado Corán · Mushaf Madani · 604 páginas</div></div>
 <div class="qm-tools">
 <label>Página del Mushaf<input id="qmPage" type="number" min="1" max="604" value="1"></label>
 <label>Recitador<select id="qmReciter"><option value="ar.alafasy">Mishary Rashid Alafasy</option><option value="ar.abdurrahmaansudais">Abdul Rahman Al-Sudais</option><option value="ar.husary">Mahmoud Khalil Al-Husary</option><option value="ar.minshawi">Mohamed Siddiq Al-Minshawi</option></select></label>
 <label>Tafsir en árabe<select id="qmTafAr"><option value="">Cargando...</option></select></label>
 <label>Tafsir en español<select id="qmTafEs"><option value="">Cargando...</option></select></label></div>
 <div class="qm-nav"><button id="qmPrev">← Anterior</button><b id="qmLabel">Página 1 de 604</b><button id="qmNext">Siguiente →</button></div>
 <div class="qm-actions"><button id="qmSavePage">☆ Guardar página</button><button id="qmSaved">Marcadores</button></div>
 <audio id="qmAudio" controls preload="none"></audio><p id="qmStatus" class="qm-status" role="status">Cargando Corán...</p><div id="qmContent" class="qm-page"></div></div>`;
 $("qmReciter").value=state.reciter;
 $("qmPrev").onclick=()=>loadPage(Math.max(1,state.page-1));
 $("qmNext").onclick=()=>loadPage(Math.min(604,state.page+1));
 $("qmPage").onchange=()=>loadPage(Math.max(1,Math.min(604,Number($("qmPage").value)||1)));
 $("qmReciter").onchange=()=>state.reciter=$("qmReciter").value;
 $("qmTafAr").onchange=()=>{state.tafAr=$("qmTafAr").value;loadPage(state.page)};
 $("qmTafEs").onchange=()=>{state.tafEs=$("qmTafEs").value;loadPage(state.page)};
 $("qmSavePage").onclick=togglePage;
 $("qmSaved").onclick=showSaved;
}
async function tafsirOptions(lang,id){
 const sel=$(id);
 try{
  const list=await get(API+"/edition?format=text&language="+lang+"&type=tafsir");
  sel.replaceChildren();const blank=node("option","",list.length?"Selecciona un tafsir":"No disponible");blank.value="";sel.append(blank);
  (list||[]).forEach(x=>{const o=node("option","",x.name);o.value=x.identifier;sel.append(o)});
  if(lang==="ar"&&list.some(x=>x.identifier==="ar.muyassar")){sel.value="ar.muyassar";state.tafAr="ar.muyassar"}
 }catch{sel.replaceChildren(node("option","","Catálogo no disponible"))}
}
async function loadPage(p){
 if(state.loading)return;state.loading=true;state.page=p;
 $("qmPage").value=p;$("qmLabel").textContent="Página "+p+" de 604";
 $("qmPrev").disabled=p===1;$("qmNext").disabled=p===604;
 $("qmStatus").textContent="Cargando texto árabe y traducción...";$("qmContent").replaceChildren();
 try{
  const pair=await Promise.all([get(API+"/page/"+p+"/quran-uthmani"),get(API+"/page/"+p+"/es.cortes").catch(()=>null)]);
  const verses=pair[0].ayahs||[],esMap=new Map((pair[1]?.ayahs||[]).map(a=>[a.number,a.text]));
  let arT=null,esT=null;
  await Promise.all([
   state.tafAr?get(API+"/page/"+p+"/"+encodeURIComponent(state.tafAr)).then(x=>arT=x).catch(()=>{}):Promise.resolve(),
   state.tafEs?get(API+"/page/"+p+"/"+encodeURIComponent(state.tafEs)).then(x=>esT=x).catch(()=>{}):Promise.resolve()
  ]);
  const arMap=new Map((arT?.ayahs||[]).map(a=>[a.number,a.text])),esTMap=new Map((esT?.ayahs||[]).map(a=>[a.number,a.text]));
  verses.forEach(a=>{
   state.visited.set(a.number,{ayah:a.number,surah:a.surah.number,inSurah:a.numberInSurah});
   const key=a.surah.number+":"+a.numberInSurah,card=node("article","qm-ayah");
   card.append(node("div","qm-ar",a.text),node("small","qm-status",a.surah.number+". "+a.surah.name+" · Aleya "+a.numberInSurah));
   card.append(node("p","qm-tr",esMap.get(a.number)||"Traducción española no disponible en este momento."));
   const acts=node("div","qm-actions"),play=node("button","","▶ Escuchar aleya"),mark=node("button","",state.bookmarks.includes(key)?"★ Marcada":"☆ Marcar");
   play.onclick=()=>playAyah(a.number);
   if(state.bookmarks.includes(key))mark.classList.add("saved");
   mark.onclick=()=>{state.bookmarks=state.bookmarks.includes(key)?state.bookmarks.filter(x=>x!==key):[...state.bookmarks,key];save("quran_bookmarks",state.bookmarks);mark.textContent=state.bookmarks.includes(key)?"★ Marcada":"☆ Marcar";mark.classList.toggle("saved",state.bookmarks.includes(key))};
   acts.append(play,mark);card.append(acts);
   const taf=node("div","qm-taf"),tb=node("button","","📚 Ver tafsir");
   tb.onclick=()=>{const open=taf.classList.toggle("open");tb.textContent=open?"Ocultar tafsir":"📚 Ver tafsir";if(open&&!taf.dataset.loaded){const ar=arMap.get(a.number),es=esTMap.get(a.number);if(ar)taf.append(node("p","",ar));if(es)taf.append(node("p","",es));if(!ar&&!es)taf.textContent="No hay tafsir disponible para esta aleya en los catálogos consultados.";taf.dataset.loaded="1"}};
   card.append(tb,taf);$("qmContent").append(card);
  });
  $("qmStatus").textContent=verses.length+" aleyas · Página "+p+" de 604.";
  $("qmSavePage").textContent=state.bookmarks.includes("page:"+p)?"★ Página guardada":"☆ Guardar página";
 }catch(e){$("qmStatus").textContent="No se pudo cargar la página. Comprueba Internet e inténtalo de nuevo.";console.error("Corán",e)}
 finally{state.loading=false}
}
async function playAyah(n){
 try{$("qmStatus").textContent="Cargando recitación...";const data=await get(API+"/ayah/"+n+"/"+encodeURIComponent(state.reciter));$("qmAudio").src=data.audio;await $("qmAudio").play();$("qmStatus").textContent="Reproduciendo recitación."}
 catch(e){$("qmStatus").textContent="No se pudo reproducir esta recitación.";console.error(e)}
}
function togglePage(){const k="page:"+state.page;state.bookmarks=state.bookmarks.includes(k)?state.bookmarks.filter(x=>x!==k):[...state.bookmarks,k];save("quran_bookmarks",state.bookmarks);$("qmSavePage").textContent=state.bookmarks.includes(k)?"★ Página guardada":"☆ Guardar página"}
function showSaved(){const pages=state.bookmarks.filter(x=>x.startsWith("page:")).map(x=>Number(x.slice(5)));const ayahs=state.bookmarks.filter(x=>!x.startsWith("page:"));if(!pages.length&&!ayahs.length){alert("Todavía no tienes marcadores.");return}alert("Páginas: "+(pages.join(", ")||"ninguna")+"\nAleyas: "+(ayahs.join(", ")||"ninguna"));if(pages.length)loadPage(pages[0])}
async function saveReading(){
 const items=[...state.visited.values()];if(!items.length)return;
 if(!confirm("¿Quieres contar las aleyas que has leído?"))return;
 const client=window.mezquitaSupabase;if(!client){$("qmStatus").textContent="Inicia sesión para guardar tu lectura.";return}
 const {data}=await client.auth.getSession();if(!data?.session){$("qmStatus").textContent="Inicia sesión para guardar tu lectura.";return}
 let ok=0,bad=0;
 for(const x of items){const {error}=await client.rpc("record_quran_ayah",{p_ayah_number:x.ayah,p_surah_number:x.surah,p_ayah_in_surah:x.inSurah});if(error)bad++;else ok++}
 state.visited.clear();$("qmStatus").textContent=bad?ok+" aleyas registradas; "+bad+" pendientes de sincronizar.":ok+" aleyas registradas en tu cuenta.";
}
function openQuran(){if(!$("qmContent"))shell();if(!$("qmContent").dataset.ready){$("qmContent").dataset.ready="1";Promise.all([tafsirOptions("ar","qmTafAr"),tafsirOptions("es","qmTafEs")]).finally(()=>loadPage(state.page))}}
document.addEventListener("click",e=>{const t=e.target.closest("[data-go]");if(!t)return;if(t.dataset.go==="quran")setTimeout(openQuran,180);if(t.dataset.go==="home"&&state.visited.size)setTimeout(saveReading,220)});
document.addEventListener("DOMContentLoaded",()=>{if($("quran")?.classList.contains("show")){openQuran()}});
})();