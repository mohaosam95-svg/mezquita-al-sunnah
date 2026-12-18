(() => {
  "use strict";
  if (window.__ALS_COMMUNITY_POLLS__) return;
  window.__ALS_COMMUNITY_POLLS__ = true;
  const db = () => window.mezquitaSupabase;
  const $ = id => document.getElementById(id);
  const t = value => window.alsTranslateText ? window.alsTranslateText(value) : value;
  const style = document.createElement("style");
  style.textContent = [
    ".als-polls{background:#fff;border:1px solid #dfe8e0;border-radius:16px;padding:14px;margin:14px 0}",
    ".als-polls h3{margin:0 0 10px;color:#164b30}",
    ".als-poll-card{border:1px solid #e4ebe5;border-radius:13px;padding:13px;margin:10px 0;background:#fff}",
    ".als-poll-question{font-weight:800;font-size:16px;margin:0 0 6px}",
    ".als-poll-meta{font-size:12px;color:#6b786e;margin:6px 0 10px}",
    ".als-poll-option{display:flex;align-items:center;gap:9px;padding:9px 10px;margin:6px 0;border:1px solid #e7ece8;border-radius:10px;background:#fbfcfb}",
    ".als-poll-option input{width:18px;height:18px;flex:none;accent-color:#176b43}",
    ".als-poll-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}",
    ".als-poll-actions button{border:0;border-radius:9px;padding:9px 12px;background:#0a4d2c;color:#fff;font-weight:650}",
    ".als-poll-actions button.secondary{background:#e8eee9;color:#244431}",
    ".als-poll-results{margin-top:12px;display:grid;gap:8px}",
    ".als-poll-result-row{display:grid;gap:4px;font-size:13px}",
    ".als-poll-result-track{height:8px;background:#edf2ed;border-radius:20px;overflow:hidden}",
    ".als-poll-result-track i{display:block;height:100%;background:#277b4d;border-radius:20px}",
    ".als-poll-form{background:#f7faf7;border:1px solid #e1e8e2;border-radius:13px;padding:13px;margin:12px 0}",
    ".als-poll-form label{display:block;font-size:13px;font-weight:650;margin:9px 0 4px}",
    ".als-poll-form input:not([type=checkbox]),.als-poll-form textarea,.als-poll-form select{display:block;width:100%;box-sizing:border-box;padding:10px;border:1px solid #d5e0d7;border-radius:9px;background:#fff;font:inherit}",
    ".als-poll-form textarea{min-height:90px}",
    ".als-poll-check{display:flex!important;align-items:center;gap:8px}",
    ".als-poll-status{font-size:12px;color:#68756b;min-height:18px}"
  ].join("");
  document.head.append(style);
  const el = (tag, text, cls) => { const node=document.createElement(tag); if(text!==undefined)node.textContent=text; if(cls)node.className=cls; return node; };
  const dateText = value => value ? new Intl.DateTimeFormat(
    localStorage.getItem("alsunnah_language")==="ar"?"ar":localStorage.getItem("alsunnah_language")==="en"?"en-GB":"es-ES",
    {dateStyle:"medium",timeStyle:"short"}
  ).format(new Date(value)) : "";
  const checked = (form,labelText,initial=false) => {
    const label=el("label",undefined,"als-poll-check"),input=document.createElement("input");
    input.type="checkbox";input.checked=initial;label.append(input,document.createTextNode(labelText));form.append(label);return input;
  };
  const field = (form,labelText,type,value,placeholder) => {
    form.append(el("label",labelText));
    const input=document.createElement(type==="textarea"?"textarea":type==="select"?"select":"input");
    if(type!=="textarea"&&type!=="select")input.type=type;
    if(value!==undefined)input.value=value;
    if(placeholder)input.placeholder=placeholder;
    form.append(input);return input;
  };
  async function currentContext() {
    const client=db();if(!client)throw Error("No hay conexión con la comunidad.");
    const {data,error}=await client.auth.getUser();if(error||!data?.user)throw Error("Inicia sesión para continuar.");
    const {data:profile,error:profileError}=await client.from("profiles").select("role").eq("id",data.user.id).maybeSingle();
    if(profileError)throw profileError;
    return {client,user:data.user,admin:["admin","superadmin"].includes(profile?.role)||data.user.app_metadata?.role==="superadmin"};
  }
  function buildAdminForm(host,context,target) {
    if(!context.admin||host.querySelector(".als-poll-form"))return;
    const form=el("form",undefined,"als-poll-form");form.append(el("h3","Crear votación"));
    const question=field(form,"Pregunta","text","","Escribe la pregunta");question.maxLength=240;question.required=true;
    const description=field(form,"Descripción (opcional)","textarea","","Contexto de la votación");description.maxLength=1200;
    const destination=field(form,"Dónde aparecerá","select");
    [["forum","Foro"],["announcements","Tablón de anuncios"],["both","Foro y tablón"]].forEach(([v,l])=>{const o=el("option",l);o.value=v;destination.append(o);});
    destination.value=target;
    const options=field(form,"Opciones (una por línea)","textarea","","Opción 1\nOpción 2");options.required=true;
    const allowMultiple=checked(form,"Permitir seleccionar varias opciones");
    const allowChange=checked(form,"Permitir cambiar el voto");
    const anonymous=checked(form,"Votación anónima",true);
    const resultsBefore=checked(form,"Mostrar resultados antes de votar");
    const start=field(form,"Inicio (opcional)","datetime-local","");
    const end=field(form,"Cierre (opcional)","datetime-local","");
    const published=checked(form,"Publicar al crear",true);
    const actions=el("div",undefined,"als-poll-actions"),save=el("button","Crear votación");save.type="submit";actions.append(save);form.append(actions);
    const status=el("p","","als-poll-status");status.setAttribute("role","status");form.append(status);
    form.addEventListener("submit",async event=>{
      event.preventDefault();
      const choices=[...new Set(options.value.split("\n").map(x=>x.trim()).filter(Boolean))];
      if(question.value.trim().length<3||choices.length<2||choices.length>10){status.textContent="Escribe una pregunta y entre 2 y 10 opciones diferentes.";return;}
      const startsAt=start.value?new Date(start.value):new Date();
      const endsAt=end.value?new Date(end.value):null;
      if(Number.isNaN(startsAt.getTime())||(endsAt&&(Number.isNaN(endsAt.getTime())||endsAt<=startsAt))){status.textContent="La fecha de cierre debe ser posterior al inicio.";return;}
      save.disabled=true;status.textContent="Guardando votación…";
      let pollId=null;
      try{
        const {data:poll,error}=await context.client.from("community_polls").insert({
          question:question.value.trim(),description:description.value.trim()||null,
          target_section:destination.value,published:published.checked,active:true,
          allow_multiple:allowMultiple.checked,allow_change_vote:allowChange.checked,
          anonymous:anonymous.checked,show_results_before_vote:resultsBefore.checked,
          starts_at:startsAt.toISOString(),ends_at:endsAt?endsAt.toISOString():null,created_by:context.user.id
        }).select("id").single();
        if(error)throw error;pollId=poll.id;
        const {error:optionsError}=await context.client.from("community_poll_options").insert(
          choices.map((option_text,sort_order)=>({poll_id:pollId,option_text,sort_order}))
        );
        if(optionsError)throw optionsError;
        await loadPolls(target);
      }catch(error){
        if(pollId)await context.client.from("community_polls").delete().eq("id",pollId);
        status.textContent="No se pudo crear la votación: "+(error.message||"Error desconocido.");
      }finally{save.disabled=false;}
    });
    host.append(form);
  }
  async function renderPollCard(poll,options,context,target) {
    const card=el("article",undefined,"als-poll-card");
    card.dataset.pollId=poll.id;
    const questionNode=el("h4",poll.question,"als-poll-question");questionNode.dataset.alsTranslate="true";card.append(questionNode);
    if(poll.description){const descriptionNode=el("p",poll.description,"als-content-body");descriptionNode.dataset.alsTranslate="true";card.append(descriptionNode);}
    const now=Date.now(),starts=new Date(poll.starts_at).getTime(),ends=poll.ends_at?new Date(poll.ends_at).getTime():Infinity;
    const open=!!poll.published&&!!poll.active&&starts<=now&&ends>now;
    const statusText=!poll.published?"Borrador":!poll.active||ends<=now?"Votación cerrada":starts>now?"Empieza el "+dateText(poll.starts_at):"Votación abierta";
    card.append(el("p",statusText+" · "+dateText(poll.starts_at)+(poll.ends_at?" – "+dateText(poll.ends_at):""),"als-poll-meta"));
    const {data:mine,error:mineError}=await context.client.from("community_poll_votes").select("selected_option_ids").eq("poll_id",poll.id).eq("user_id",context.user.id).maybeSingle();
    if(mineError)throw mineError;
    const myOptions=mine?.selected_option_ids||[];
    const group=el("div");
    const inputs=[];
    options.forEach(option=>{
      const label=el("label",undefined,"als-poll-option"),input=document.createElement("input");
      input.type=poll.allow_multiple?"checkbox":"radio";input.name="als-poll-"+poll.id;input.value=option.id;input.checked=myOptions.includes(option.id);
      input.disabled=!open||(!!mine&&!poll.allow_change_vote);
      const optionText=el("span",option.option_text);optionText.dataset.alsTranslate="true";label.append(input,optionText);group.append(label);inputs.push(input);
    });
    card.append(group);
    const actions=el("div",undefined,"als-poll-actions");
    if(open&&(!mine||poll.allow_change_vote)){
      const vote=el("button",mine?"Actualizar voto":"Votar");vote.type="button";
      vote.addEventListener("click",async()=>{
        const selected=inputs.filter(x=>x.checked).map(x=>x.value);
        if(!selected.length){alert(t("Selecciona al menos una opción."));return;}
        vote.disabled=true;
        const {error}=await context.client.rpc("cast_community_poll_vote",{p_poll_id:poll.id,p_option_ids:selected});
        if(error){alert(error.message);vote.disabled=false;return;}
        await loadPolls(target);
      });actions.append(vote);
    }
    if(context.admin){
      const expired=!!poll.ends_at&&ends<=now;
      const canClose=poll.active&&!expired;
      const toggle=el("button",canClose?"Cerrar votación":"Reabrir votación","secondary");toggle.type="button";
      toggle.addEventListener("click",async()=>{
        const patch={active:!canClose,updated_at:new Date().toISOString()};
        if(!canClose&&expired)patch.ends_at=null;
        const {error}=await context.client.from("community_polls").update(patch).eq("id",poll.id);
        if(error)alert(error.message);else await loadPolls(target);
      });
      const remove=el("button","Eliminar","secondary");remove.type="button";
      remove.addEventListener("click",async()=>{
        if(!confirm("¿Eliminar esta votación y sus votos?"))return;
        const {error}=await context.client.from("community_polls").delete().eq("id",poll.id);
        if(error)alert(error.message);else await loadPolls(target);
      });actions.append(toggle,remove);
    }
    if(actions.childNodes.length)card.append(actions);
    const resultsAllowed=poll.show_results_before_vote||!!mine||!open||context.admin;
    if(resultsAllowed){
      const {data:results,error}=await context.client.rpc("get_community_poll_results",{p_poll_id:poll.id});
      if(!error&&results){
        const resultBox=el("div",undefined,"als-poll-results");
        const total=Number(results[0]?.total_voters||0),max=Math.max(1,...results.map(x=>Number(x.vote_count||0)));
        results.forEach(result=>{
          const row=el("div",undefined,"als-poll-result-row");
          const pct=total?Math.round(Number(result.vote_count||0)/total*100):0;
          const resultLabel=el("div");const resultOption=el("span",result.option_text);resultOption.dataset.alsTranslate="true";resultLabel.append(resultOption,document.createTextNode(" · "+result.vote_count+" ("+pct+"%)"));row.append(resultLabel);
          const track=el("div",undefined,"als-poll-result-track"),bar=document.createElement("i");
          bar.style.width=Math.min(100,Number(result.vote_count||0)/max*100)+"%";track.append(bar);row.append(track);resultBox.append(row);
        });
        resultBox.append(el("p",total+" votos","als-poll-meta"));
        if(context.admin&&!poll.anonymous){
          const {data:voters,error:votersError}=await context.client.rpc("get_community_poll_voters",{p_poll_id:poll.id});
          if(!votersError&&voters?.length){
            const voterBox=el("div",undefined,"als-poll-meta");
            voterBox.append(el("strong","Detalle de participantes"));
            voters.forEach(voter=>{const voterRow=el("p");const voterOption=el("span",voter.option_text);voterOption.dataset.alsTranslate="true";voterRow.append(voterOption,document.createTextNode(": "+voter.voter_name));voterBox.append(voterRow);});
            resultBox.append(voterBox);
          }
        }
        card.append(resultBox);
      }
    }else card.append(el("p","Los resultados se mostrarán después de votar.","als-poll-meta"));
    if(context.admin)card.append(el("p","Configuración: "+(poll.allow_multiple?"varias respuestas":"una respuesta")+" · "+(poll.allow_change_vote?"voto modificable":"voto único")+" · "+(poll.anonymous?"anónima":"votos privados"),"als-poll-meta"));
    if(window.alsTranslateDynamicNodes)await window.alsTranslateDynamicNodes(card);
    return card;
  }
  const loading=new Map();
  async function loadPolls(target) {
    const host=$(target==="forum"?"alsForumPolls":"alsAnnouncementPolls");
    if(!host||loading.get(target))return;
    loading.set(target,true);host.replaceChildren(el("h3",target==="forum"?"🗳️ Votaciones del foro":"🗳️ Votaciones del tablón"));
    try{
      const context=await currentContext();
      if(context.admin)buildAdminForm(host,context,target);
      const {data,error}=await context.client.from("community_polls")
        .select("id,question,description,target_section,published,active,allow_multiple,allow_change_vote,anonymous,show_results_before_vote,starts_at,ends_at,created_at")
        .in("target_section",[target,"both"]).order("created_at",{ascending:false}).limit(50);
      if(error)throw error;
      const polls=(data||[]).filter(p=>p.published||context.admin);
      if(!polls.length)host.append(el("p","Todavía no hay votaciones.","als-poll-meta"));
      const ids=polls.map(p=>p.id);
      let optionRows=[];
      if(ids.length){
        const {data:opts,error:optsError}=await context.client.from("community_poll_options")
          .select("id,poll_id,option_text,sort_order").in("poll_id",ids).order("sort_order");
        if(optsError)throw optsError;optionRows=opts||[];
      }
      for(const poll of polls){
        const options=optionRows.filter(x=>x.poll_id===poll.id);
        if(options.length)host.append(await renderPollCard(poll,options,context,target));
      }
    }catch(error){host.append(el("p","No se pudieron cargar las votaciones: "+(error.message||"Error desconocido."),"als-poll-status"));}
    finally{loading.set(target,false);}
  }
  function mount(){
    const announcements=$("als-announcements-content");
    if(announcements&&!$("alsAnnouncementPolls")){
      const panel=el("section",undefined,"als-polls");panel.id="alsAnnouncementPolls";
      panel.append(el("h3","🗳️ Votaciones del tablón"));announcements.append(panel);void loadPolls("announcements");
    }
    const forum=$("alsCommunityExtras");
    if(forum&&!$("alsForumPolls")){
      const panel=el("section",undefined,"als-polls");panel.id="alsForumPolls";
      panel.append(el("h3","🗳️ Votaciones del foro"));forum.append(panel);void loadPolls("forum");
    }
  }
  const observer=new MutationObserver(mount);
  function start(){
    mount();
    if(document.body)observer.observe(document.body,{childList:true,subtree:true});
    const client=db();
    client?.auth?.onAuthStateChange(()=>{if($("alsAnnouncementPolls"))void loadPolls("announcements");if($("alsForumPolls"))void loadPolls("forum");});
    document.addEventListener("click",event=>{
      if(event.target.closest('[data-go="announcements"]'))setTimeout(()=>void loadPolls("announcements"),500);
      if(event.target.closest('[data-go="community"],[data-go="forum"]'))setTimeout(()=>void loadPolls("forum"),700);
    });
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start,{once:true});else start();
})();
