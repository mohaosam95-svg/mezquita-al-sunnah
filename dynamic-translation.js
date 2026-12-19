(() => {
  "use strict";
  if (window.__ALS_DYNAMIC_TRANSLATION__) return;
  window.__ALS_DYNAMIC_TRANSLATION__ = true;

  const CACHE_KEY = "als_dynamic_translation_cache_v2";
  const cache = new Map();
  const nodeStates = new WeakMap();
  const attributeStates = new WeakMap();
  let providerUnavailable = false;
  let scanTimer = 0;

  try {
    const stored = JSON.parse(localStorage.getItem(CACHE_KEY) || "[]");
    if (Array.isArray(stored)) stored.slice(-1200).forEach(([key, value]) => {
      if (typeof key === "string" && typeof value === "string") cache.set(key, value);
    });
  } catch {}

  const client = () => window.mezquitaSupabase;
  const targetLanguage = () => ["es","en","ar"].includes(localStorage.getItem("alsunnah_language"))
    ? localStorage.getItem("alsunnah_language") : "es";
  const decodeEntities = value => String(value || "")
    .replace(/&amp;/g,"&").replace(/&lt;/g,"<").replace(/&gt;/g,">")
    .replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'")
    .replace(/&#(\d+);/g,(_,n)=>String.fromCodePoint(Number(n)))
    .replace(/&#x([\da-f]+);/gi,(_,n)=>String.fromCodePoint(parseInt(n,16)));

  function persistCache() {
    try { localStorage.setItem(CACHE_KEY, JSON.stringify([...cache.entries()].slice(-1200))); }
    catch {}
  }

  function showProviderWarning() {
    if (!document.body || document.getElementById("als-translation-provider-warning")) return;
    const note = document.createElement("div");
    note.id = "als-translation-provider-warning";
    note.dataset.noTranslate = "1";
    note.setAttribute("role","status");
    note.style.cssText = "position:fixed;z-index:1000002;left:12px;right:12px;bottom:88px;max-width:680px;margin:auto;padding:13px 15px;border-radius:12px;background:#fff2d6;color:#62470e;box-shadow:0 6px 24px #0003;font:13px/1.45 system-ui,sans-serif";
    const text = document.createElement("span");
    text.textContent = "La traducción automática no está configurada. Añade GOOGLE_TRANSLATE_API_KEY en los secretos de Supabase para traducir también los textos que no están en el diccionario.";
    const close = document.createElement("button");
    close.type = "button";
    close.textContent = "×";
    close.setAttribute("aria-label","Cerrar aviso");
    close.style.cssText = "float:right;border:0;background:transparent;color:inherit;font-size:20px;margin-left:10px";
    close.addEventListener("click",()=>note.remove());
    note.append(close,text);
    document.body.append(note);
    window.dispatchEvent(new CustomEvent("als:translation-provider-unavailable"));
  }

  async function translateTexts(values, language = targetLanguage()) {
    const texts = (Array.isArray(values) ? values : [values]).map(value=>String(value ?? ""));
    if (!texts.length || language === "es") return texts;
    const output = new Array(texts.length);
    const missing = new Map();
    texts.forEach((value,index)=>{
      if (!value.trim()) { output[index]=value; return; }
      const key=language+"\u0000"+value;
      if(cache.has(key)) output[index]=cache.get(key);
      else {
        if(!missing.has(key))missing.set(key,{value,indices:[]});
        missing.get(key).indices.push(index);
      }
    });
    const entries=[...missing.entries()];
    const batches=[];
    let currentBatch=[],currentChars=0;
    for(const entry of entries){
      const length=entry[1].value.length;
      if(currentBatch.length>=30 || currentChars+length>24000){
        if(currentBatch.length)batches.push(currentBatch);
        currentBatch=[];currentChars=0;
      }
      currentBatch.push(entry);currentChars+=length;
    }
    if(currentBatch.length)batches.push(currentBatch);
    for(const batch of batches){
      const c=client();
      if(!c?.functions?.invoke || providerUnavailable){
        batch.forEach(([key,item])=>item.indices.forEach(index=>output[index]=item.value));
        continue;
      }
      try{
        const {data,error}=await c.functions.invoke("translate-content",{
          body:{texts:batch.map(([,item])=>item.value),target:language}
        });
        if(error)throw error;
        if(!Array.isArray(data?.translations) || data.translations.length!==batch.length)
          throw new Error("Respuesta de traducción incompleta.");
        batch.forEach(([key,item],i)=>{
          const value=typeof data.translations[i]==="string"&&data.translations[i].trim()
            ? decodeEntities(data.translations[i]) : item.value;
          cache.set(key,value);
          item.indices.forEach(index=>output[index]=value);
        });
      }catch(error){
        if(error?.context?.status===503 || /TRANSLATION_PROVIDER_NOT_CONFIGURED|GOOGLE_TRANSLATE_API_KEY/i.test(error?.message||"")) {
          providerUnavailable=true;
          showProviderWarning();
        }
        console.warn("Traducción automática no disponible; se conserva el texto original.",error?.message||error);
        batch.forEach(([key,item])=>item.indices.forEach(index=>output[index]=item.value));
      }
    }
    persistCache();
    return output;
  }

  const forbidden = "script,style,textarea,input,code,pre,svg,[contenteditable='true'],[data-no-translate],[translate='no'],.quran-arabic,.quran-text,.arabic-text,.tasbih-count,[data-als-translate]";
  function canTranslateNode(node) {
    const parent=node.parentElement;
    if(!parent || parent.closest(forbidden))return false;
    const value=(node.nodeValue||"").trim();
    return value.length>=2 && value.length<=1200 && /[\p{L}]/u.test(value) && !/^[\d\s:.,/%+-]+$/.test(value);
  }

  function originalFor(node) {
    const state=nodeStates.get(node);
    const current=node.nodeValue||"";
    return state && current===state.rendered ? state.source : current;
  }

  async function scanTextNodes(root=document.body) {
    const language=targetLanguage();
    if(language==="es"){
      const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
      let node;
      while((node=walker.nextNode())){
        const state=nodeStates.get(node);
        if(state && node.nodeValue===state.rendered){
          node.nodeValue=state.source;
          if(state.parent?.dataset)delete state.parent.dataset.alsAutoTranslated;
        }
      }
      return;
    }
    const nodes=[];
    const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
    let node;
    while((node=walker.nextNode())){
      if(!canTranslateNode(node))continue;
      const source=originalFor(node);
      const trimmed=source.trim();
      if(!trimmed || node.parentElement.dataset.alsAutoTranslated==="1" || node.parentElement.dataset.alsDictionaryTranslated===language)continue;
      if(window.alsTranslateText && window.alsTranslateText(trimmed)!==trimmed)continue;
      const state=nodeStates.get(node);
      if(state?.language===language && state.attempted)continue;
      nodes.push({node,source,trimmed,leading:source.match(/^\s*/)?.[0]||"",trailing:source.match(/\s*$/)?.[0]||""});
    }
    for(let offset=0;offset<nodes.length;offset+=30){
      const batch=nodes.slice(offset,offset+30);
      const translated=await translateTexts(batch.map(x=>x.trimmed),language);
      batch.forEach((item,index)=>{
        if(!item.node.isConnected || originalFor(item.node)!==item.source)return;
        const value=translated[index];
        const parent=item.node.parentElement;
        if(value && value!==item.trimmed){
          const rendered=item.leading+value+item.trailing;
          nodeStates.set(item.node,{source:item.source,rendered,language,attempted:true,parent});
          if(parent)parent.dataset.alsAutoTranslated="1";
          item.node.nodeValue=rendered;
        }else{
          nodeStates.set(item.node,{source:item.source,rendered:item.source,language,attempted:true,parent});
        }
      });
    }
  }

  async function translateAttributes(root=document.body) {
    const language=targetLanguage();
    if(language==="es")return;
    const elements=[...root.querySelectorAll("[placeholder],[aria-label],[title]")];
    const tasks=[];
    for(const element of elements){
      if(element.closest(forbidden))continue;
      let state=attributeStates.get(element);
      if(!state){state={};attributeStates.set(element,state);}
      for(const attribute of ["placeholder","aria-label","title"]){
        if(!element.hasAttribute(attribute))continue;
        const current=element.getAttribute(attribute)||"";
        const previous=state[attribute];
        const source=previous&&current===previous.rendered?previous.source:current;
        if(!source.trim() || source.length>300 || (previous?.language===language&&previous.attempted))continue;
        if(window.alsTranslateText&&window.alsTranslateText(source.trim())!==source.trim())continue;
        tasks.push({element,attribute,source});
      }
    }
    for(let offset=0;offset<tasks.length;offset+=30){
      const batch=tasks.slice(offset,offset+30);
      const translated=await translateTexts(batch.map(x=>x.source),language);
      batch.forEach((item,index)=>{
        if(!item.element.isConnected)return;
        const current=item.element.getAttribute(item.attribute)||"";
        const previous=attributeStates.get(item.element)?.[item.attribute];
        if(current!==item.source && current!==previous?.rendered)return;
        const value=translated[index]||item.source;
        item.element.setAttribute(item.attribute,value);
        const state=attributeStates.get(item.element)||{};
        state[item.attribute]={source:item.source,rendered:value,language,attempted:true};
        attributeStates.set(item.element,state);
      });
    }
  }

  async function translateNodes(root) {
    if(!root)return;
    const nodes=[...root.querySelectorAll("[data-als-translate]")];
    if(root.matches?.("[data-als-translate]"))nodes.unshift(root);
    if(nodes.length){
      const sources=nodes.map(node=>{
        if(!node.dataset.alsSource)node.dataset.alsSource=node.textContent||"";
        return node.dataset.alsSource;
      });
      const translated=await translateTexts(sources);
      const language=targetLanguage();
      nodes.forEach((node,index)=>{
        if(node.isConnected&&node.dataset.alsSource===sources[index]){
          node.textContent=translated[index];
          node.dataset.alsTranslatedLanguage=language;
        }
      });
    }
    await scanTextNodes(root);
    await translateAttributes(root);
  }

  function scheduleScan(){
    clearTimeout(scanTimer);
    scanTimer=setTimeout(()=>void translateNodes(document.body),180);
  }

  window.alsTranslateDynamicTexts=translateTexts;
  window.alsTranslateDynamicNodes=translateNodes;
  window.alsTranslationProviderUnavailable=()=>providerUnavailable;

  window.addEventListener("als:language-changed",()=>{
    document.querySelectorAll("[data-als-translate]").forEach(node=>{
      if(node.dataset.alsSource)node.textContent=node.dataset.alsSource;
    });
    const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
    let node;
    while((node=walker.nextNode())){
      const state=nodeStates.get(node);
      if(state && node.nodeValue===state.rendered){
        node.nodeValue=state.source;
        if(state.parent?.dataset)delete state.parent.dataset.alsAutoTranslated;
        nodeStates.delete(node);
      }
    }
    document.querySelectorAll("[placeholder],[aria-label],[title]").forEach(element=>{
      const state=attributeStates.get(element);
      if(!state)return;
      for(const [attribute,item] of Object.entries(state)){
        if(element.getAttribute(attribute)===item.rendered)element.setAttribute(attribute,item.source);
      }
      attributeStates.delete(element);
    });
    scheduleScan();
  });

  const observer=new MutationObserver(records=>{
    if(records.some(record=>record.type==="childList"||record.type==="characterData"||record.type==="attributes"))
      scheduleScan();
  });
  const start=()=>{
    if(targetLanguage()!=="es")scheduleScan();
    observer.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:["placeholder","aria-label","title"]});
  };
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start,{once:true});
  else start();
})();