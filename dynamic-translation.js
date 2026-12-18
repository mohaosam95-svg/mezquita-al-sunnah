(() => {
  "use strict";
  if (window.__ALS_DYNAMIC_TRANSLATION__) return;
  window.__ALS_DYNAMIC_TRANSLATION__ = true;
  const cache = new Map();
  const client = () => window.mezquitaSupabase;
  const targetLanguage = () => ["es","en","ar"].includes(localStorage.getItem("alsunnah_language"))
    ? localStorage.getItem("alsunnah_language") : "es";
  const decodeEntities = value => String(value || "")
    .replace(/&amp;/g,"&").replace(/&lt;/g,"<").replace(/&gt;/g,">")
    .replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'")
    .replace(/&#(\d+);/g,(_,n)=>String.fromCodePoint(Number(n)))
    .replace(/&#x([\da-f]+);/gi,(_,n)=>String.fromCodePoint(parseInt(n,16)));
  async function translateTexts(values, language = targetLanguage()) {
    const texts = (Array.isArray(values) ? values : [values]).map(value=>String(value ?? ""));
    if (!texts.length) return [];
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
    for(let offset=0;offset<entries.length;offset+=30){
      const batch=entries.slice(offset,offset+30);
      const c=client();
      if(!c?.functions?.invoke){
        batch.forEach(([key,item])=>item.indices.forEach(index=>output[index]=item.value));
        continue;
      }
      try{
        const {data,error}=await c.functions.invoke("translate-content",{
          body:{texts:batch.map(([,item])=>item.value),target:language}
        });
        if(error)throw error;
        const translated=Array.isArray(data?.translations)?data.translations:[];
        batch.forEach(([key,item],i)=>{
          const value=typeof translated[i]==="string"?decodeEntities(translated[i]):item.value;
          cache.set(key,value);
          item.indices.forEach(index=>output[index]=value);
        });
      }catch(error){
        console.warn("Traducción de contenido no disponible:",error?.message||error);
        batch.forEach(([key,item])=>item.indices.forEach(index=>output[index]=item.value));
      }
    }
    return output;
  }
  async function translateNodes(root) {
    if(!root)return;
    const nodes=[...root.querySelectorAll("[data-als-translate]")];
    if(root.matches?.("[data-als-translate]"))nodes.unshift(root);
    if(!nodes.length)return;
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
  window.alsTranslateDynamicTexts=translateTexts;
  window.alsTranslateDynamicNodes=translateNodes;
  document.getElementById("language")?.addEventListener("change",()=>{
    document.querySelectorAll("#als-announcements-content,#als-events-content,#alsForumPosts").forEach(root=>void translateNodes(root));
  });
  window.addEventListener("als:language-changed",()=>{
    document.querySelectorAll("[data-als-translate]").forEach(node=>{
      if(node.dataset.alsSource)node.textContent=node.dataset.alsSource;
    });
    document.querySelectorAll("#als-announcements-content,#als-events-content,#alsForumPosts").forEach(root=>void translateNodes(root));
  });
})();
