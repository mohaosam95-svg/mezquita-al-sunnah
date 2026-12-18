(() => {
  "use strict";
  if(window.__ALS_ADHKAR_FLOW__)return;
  window.__ALS_ADHKAR_FLOW__=true;
  const $=id=>document.getElementById(id);
  let category="morning",index=0,applying=false,loadingProgress=false;
  const style=document.createElement("style");
  style.textContent="#gAdhkarList .g-dua[hidden]{display:none!important}#als-adhkar-flow-nav{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:12px 0}#als-adhkar-flow-nav button{border:1px solid #dce7dc;border-radius:10px;padding:10px 12px;background:#fff;color:#14532d;font-weight:650}#als-adhkar-flow-nav button:disabled{opacity:.35}";
  document.head.append(style);
  function client(){return window.mezquitaSupabase;}
  function cards(){return [...document.querySelectorAll("#gAdhkarList .g-dua")];}
  function makeNav(){
    const list=$("gAdhkarList");if(!list)return;
    let nav=$("als-adhkar-flow-nav");
    if(!nav){nav=document.createElement("div");nav.id="als-adhkar-flow-nav";list.parentElement.insertBefore(nav,list);}
    const all=cards();if(!all.length){nav.replaceChildren();return;}
    index=Math.max(0,Math.min(index,all.length-1));
    all.forEach((card,i)=>card.hidden=i!==index);
    const prev=document.createElement("button");prev.type="button";prev.textContent="← Anterior";prev.disabled=index===0;prev.onclick=()=>{index=Math.max(0,index-1);makeNav();};
    const count=document.createElement("span");count.textContent=(index+1)+" / "+all.length;count.style.fontWeight="700";
    const next=document.createElement("button");next.type="button";next.textContent="Siguiente →";next.disabled=index===all.length-1;next.onclick=()=>{index=Math.min(all.length-1,index+1);makeNav();};
    nav.replaceChildren(prev,count,next);
  }
  async function saveProgress(card){
    const c=client();if(!c||!card)return;
    const id=card.dataset.adhkarCard;
    const count=Number(card.querySelector(".g-count")?.textContent||0);
    const goal=Number((card.querySelector(".g-row strong")?.textContent||"").split("/").pop())||count;
    try{
      const {data}=await c.auth.getUser();if(!data?.user)return;
      const progressDate=todayMadrid();
      const {error}=await c.from("adhkar_progress").upsert({user_id:data.user.id,category_id:category,item_id:id,count,completed:count>=goal,progress_date:progressDate,updated_at:new Date().toISOString()},{onConflict:"user_id,category_id,item_id"});
      if(error)throw error;
    }catch(error){console.warn("No se pudo sincronizar el contador de Adhkar:",error);}
  }
  function todayMadrid(){
    const parts=new Intl.DateTimeFormat("en-US",{timeZone:"Europe/Madrid",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date());
    const get=type=>parts.find(part=>part.type===type)?.value||"";
    return get("year")+"-"+get("month")+"-"+get("day");
  }
  async function loadProgress(){
    const c=client();if(!c||loadingProgress)return;
    loadingProgress=true;
    try{
      const {data}=await c.auth.getUser();if(!data?.user)return;
      const today=todayMadrid();
      const {data:rows,error}=await c.from("adhkar_progress").select("item_id,count").eq("user_id",data.user.id).eq("category_id",category).eq("progress_date",today);
      if(error)throw error;
      (rows||[]).forEach(row=>localStorage.setItem("adhkar_count_"+category+"_"+row.item_id+"_"+today,String(row.count)));
      const tab=document.querySelector('[data-adhkar-tab="'+category+'"]');if(tab)tab.click();
    }catch(error){console.warn("No se pudo recuperar el progreso de Adhkar:",error);}
    finally{loadingProgress=false;}
  }
  function bind(){
    const section=$("adhkar"),list=$("gAdhkarList");if(!section||!list)return;
    observeList();
    makeNav();
    if(!section.dataset.alsFlowTabs){
      section.dataset.alsFlowTabs="1";
      section.querySelectorAll("[data-adhkar-tab]").forEach(button=>button.addEventListener("click",()=>{
        category=button.dataset.adhkarTab;index=0;setTimeout(makeNav,20);
        if(!loadingProgress)void loadProgress();
      }));
    }
    if(!list.dataset.alsFlowEvents){
      list.dataset.alsFlowEvents="1";
      list.addEventListener("click",event=>{
        const countButton=event.target.closest("[data-adhkar-count]");
        const undo=event.target.closest("[data-adhkar-undo]");
        const reset=event.target.closest("[data-adhkar-reset]");
        if(!countButton&&!undo&&!reset)return;
        const id=(countButton||undo||reset).dataset.adhkarCount||(undo&&undo.dataset.adhkarUndo)||(reset&&reset.dataset.adhkarReset);
        setTimeout(()=>{
          const card=list.querySelector('[data-adhkar-card="'+CSS.escape(id)+'"]');
          void saveProgress(card);
          if(countButton&&card){
            const value=Number(card.querySelector(".g-count")?.textContent||0);
            const goal=Number((card.querySelector(".g-row strong")?.textContent||"").split("/").pop())||0;
            if(value>=goal&&index<cards().length-1)setTimeout(()=>{index++;makeNav();},550);
          }
        },80);
      });
      let startX=null;
      list.addEventListener("touchstart",event=>{startX=event.changedTouches?.[0]?.clientX??null;},{passive:true});
      list.addEventListener("touchend",event=>{if(startX===null)return;const delta=(event.changedTouches?.[0]?.clientX??startX)-startX;startX=null;if(Math.abs(delta)<45)return;index=delta<0?Math.min(cards().length-1,index+1):Math.max(0,index-1);makeNav();},{passive:true});
    }
  }
  let observedList=null;
  const observer=new MutationObserver(()=>{if(!applying)bind();});
  function observeList(){
    const list=$("gAdhkarList");
    if(list&&list!==observedList){observer.disconnect();observedList=list;observer.observe(list,{childList:true,subtree:true});}
  }
  const section=$("adhkar");
  if(section)new MutationObserver(()=>observeList()).observe(section,{childList:true,subtree:true});
  observeList();
  document.addEventListener("click",event=>{if(event.target.closest('[data-go="adhkar"]'))setTimeout(bind,250);});
  const c=client();c?.auth?.onAuthStateChange((event,session)=>{if(session&&["SIGNED_IN","INITIAL_SESSION"].includes(event))setTimeout(()=>{bind();void loadProgress();},300);});
  setTimeout(bind,800);
})();