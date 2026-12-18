(() => {
  "use strict";
  if (window.__ALS_COMMUNITY_POLLS__) return;
  window.__ALS_COMMUNITY_POLLS__ = true;
  const db=()=>window.mezquitaSupabase;
  const $=id=>document.getElementById(id);
  const el=(tag,text,cls)=>{const node=document.createElement(tag);if(text!==undefined)node.textContent=text;if(cls)node.className=cls;return node;};
  const dateText=value=>value?new Intl.DateTimeFormat(localStorage.getItem("alsunnah_language")==="ar"?"ar":localStorage.getItem("alsunnah_language")==="en"?"en-GB":"es-ES",{dateStyle:"medium",timeStyle:"short"}).format(new Date(value)):"";
  const style=document.createElement("style");
  style.textContent=[
    ".als-poll-composer{margin:12px 0;padding:11px;border:1px dashed #b8cdbb;border-radius:13px;background:#f7faf7}",
    ".als-poll-toggle{display:flex;align-items:center;gap:8px;width:100%;padding:11px 12px;border:1px solid #d7e4d8;border-radius:11px;background:#fff;color:#164b30;font-weight:750;text-align:left}",
    ".als-poll-toggle:before{content:'▦';display:grid;place-items:center;width:34px;height:34px;border-radius:9px;background:#e8f1e9;font-size:19px}",
    ".als-poll-fields{display:grid;gap:8px;margin-top:10px}.als-poll-fields[hidden]{display:none}",
    ".als-poll-fields input:not([type=checkbox]),.als-poll-fields textarea{width:100%;box-sizing:border-box;padding:11px;border:1px solid #d5e0d7;border-radius:9px;background:#fff;font:inherit}",
    ".als-poll-fields textarea{min-height:84px;resize:vertical}",
    ".als-poll-check{display:flex;align-items:center;gap:8px;font-size:13px;font-weight:600}.als-poll-check input{width:18px;height:18px;accent-color:#176b43}",
    ".als-poll-mini-preview{display:flex;align-items:center;gap:10px;margin-top:9px;padding:10px;border:1px solid #e3ebe4;border-radius:11px;background:#fff}",
    ".als-poll-mini-preview[hidden]{display:none!important}",
    ".als-poll-mini-icon{display:grid;place-items:center;flex:none;width:42px;height:42px;border-radius:10px;background:#e8f1e9;color:#164b30;font-size:22px}",
    ".als-poll-mini-copy{min-width:0;flex:1}.als-poll-mini-copy strong{display:block;overflow-wrap:anywhere;font-size:13px}.als-poll-mini-copy small{display:block;color:#718075;font-size:11px;margin-top:3px}",
    ".als-poll-card{border:1px solid #dce8de;border-radius:15px;padding:14px;margin:12px 0;background:#f9fcf9;box-shadow:0 2px 9px #163c240a}",
    ".als-poll-question{font-weight:800;font-size:16px;margin:0 0 6px;color:#164b30}.als-poll-meta{font-size:12px;color:#6b786e;margin:7px 0 10px}",
    ".als-poll-option{display:flex;align-items:center;gap:9px;padding:10px;margin:7px 0;border:1px solid #e1e9e2;border-radius:10px;background:#fff;font-size:14px}.als-poll-option input{width:18px;height:18px;flex:none;accent-color:#176b43}",
    ".als-poll-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}.als-poll-actions button{border:0;border-radius:9px;padding:10px 13px;background:#0a4d2c;color:#fff;font-weight:700}.als-poll-actions button.secondary{background:#e8eee9;color:#244431}",
    ".als-poll-results{margin-top:12px;display:grid;gap:8px}.als-poll-result-row{display:grid;gap:5px;font-size:13px}.als-poll-result-track{height:9px;background:#edf2ed;border-radius:20px;overflow:hidden}.als-poll-result-track i{display:block;height:100%;background:#277b4d;border-radius:20px}.als-poll-status{font-size:12px;color:#68756b;min-height:18px}"
  ].join("");
  document.head.append(style);

  async function currentContext(){
    const client=db();if(!client)throw Error("No hay conexión con la comunidad.");
    const {data,error}=await client.auth.getUser();if(error||!data?.user)throw Error("Inicia sesión para continuar.");
    const {data:profile,error:profileError}=await client.from("profiles").select("role").eq("id",data.user.id).maybeSingle();
    if(profileError)throw profileError;
    return {client,user:data.user,admin:["admin","superadmin"].includes(profile?.role)||data.user.app_metadata?.role==="superadmin"};
  }

  function mountComposer(form,target){
    if(!form||form.dataset.pollComposer||!["forum","announcements","events"].includes(target))return;
    form.dataset.pollComposer="checking";
    void currentContext().then(context=>{
      if(!context.admin){form.dataset.pollComposer="checked";return;}
      if(!form.isConnected)return;
      const composer=el("div",undefined,"als-poll-composer"),toggle=el("button","Añadir votación","als-poll-toggle");
      toggle.type="button";const preview=el("div",undefined,"als-poll-mini-preview");preview.hidden=true;
      preview.append(el("span","▦","als-poll-mini-icon"));
      const copy=el("div",undefined,"als-poll-mini-copy"),previewQuestion=el("strong","Tu votación aparecerá aquí"),previewOptions=el("small","Añade una pregunta y al menos dos opciones");
      copy.append(previewQuestion,previewOptions);preview.append(copy);
      const fields=el("div",undefined,"als-poll-fields");fields.hidden=true;
      const question=document.createElement("input");question.type="text";question.maxLength=240;question.placeholder="Pregunta de la votación";question.dataset.pollQuestion="1";
      const options=document.createElement("textarea");options.maxLength=1800;options.placeholder="Una opción por línea\nOpción 1\nOpción 2";options.dataset.pollOptions="1";
      const multiLabel=el("label",undefined,"als-poll-check"),multi=document.createElement("input");multi.type="checkbox";multi.dataset.pollMultiple="1";multiLabel.append(multi,document.createTextNode("Permitir seleccionar varias opciones"));
      const anonLabel=el("label",undefined,"als-poll-check"),anonymous=document.createElement("input");anonymous.type="checkbox";anonymous.checked=true;anonymous.dataset.pollAnonymous="1";anonLabel.append(anonymous,document.createTextNode("Votación anónima"));
      fields.append(question,options,multiLabel,anonLabel);
      const update=()=>{const q=question.value.trim(),choices=options.value.split("\n").map(x=>x.trim()).filter(Boolean);previewQuestion.textContent=q||"Tu votación aparecerá aquí";previewOptions.textContent=choices.length?choices.slice(0,3).join(" · ")+(choices.length>3?" …":""):"Añade una pregunta y al menos dos opciones";preview.hidden=!(q||options.value.trim());toggle.textContent=q?"Editar votación":"Añadir votación";};
      question.addEventListener("input",update);options.addEventListener("input",update);
      toggle.addEventListener("click",()=>{fields.hidden=!fields.hidden;toggle.setAttribute("aria-expanded",String(!fields.hidden));});
      composer.append(toggle,preview,fields);
      const before=form.querySelector(".als-content-actions,.als-chat-actions");if(before)form.insertBefore(composer,before);else form.append(composer);
      form.dataset.pollComposer="mounted";
    }).catch(error=>{form.dataset.pollComposer="checked";console.warn("No se pudo preparar el adjunto de votación:",error);});
  }

  async function saveAttached(target,itemId,form,settings={}){
    const composer=form?.querySelector(".als-poll-composer");if(!composer)return null;
    const question=composer.querySelector("[data-poll-question]")?.value.trim()||"";
    const raw=composer.querySelector("[data-poll-options]")?.value||"";
    const choices=[...new Set(raw.split("\n").map(x=>x.trim()).filter(Boolean))];
    if(!question&&!raw.trim())return null;
    if(question.length<3||choices.length<2||choices.length>10)throw Error("La votación necesita una pregunta y entre 2 y 10 opciones diferentes.");
    if(choices.some(x=>x.length>180))throw Error("Cada opción puede tener un máximo de 180 caracteres.");
    const context=await currentContext();if(!context.admin)throw Error("Solo la administración puede publicar votaciones.");
    const {data:existing,error:existingError}=await context.client.from("community_polls").select("id").eq("linked_item_type",target).eq("linked_item_id",itemId).maybeSingle();
    if(existingError)throw existingError;if(existing)throw Error("Este contenido ya tiene una votación adjunta.");
    const multiple=!!composer.querySelector("[data-poll-multiple]")?.checked,anonymous=!!composer.querySelector("[data-poll-anonymous]")?.checked;
    const {data:poll,error}=await context.client.from("community_polls").insert({
      question,description:null,target_section:target,linked_item_type:target,linked_item_id:itemId,
      published:settings.published!==false,active:true,allow_multiple:multiple,allow_change_vote:false,
      anonymous,show_results_before_vote:false,starts_at:new Date().toISOString(),ends_at:null,created_by:context.user.id
    }).select("id").single();
    if(error)throw error;
    const {error:optionsError}=await context.client.from("community_poll_options").insert(choices.map((option_text,sort_order)=>({poll_id:poll.id,option_text,sort_order})));
    if(optionsError){await context.client.from("community_polls").delete().eq("id",poll.id);throw optionsError;}
    return poll.id;
  }

  async function renderPollCard(poll,options,context,refresh){
    const card=el("article",undefined,"als-poll-card");card.dataset.pollId=poll.id;
    const questionNode=el("h4",poll.question,"als-poll-question");questionNode.dataset.alsTranslate="true";card.append(questionNode);
    if(poll.description){const descriptionNode=el("p",poll.description,"als-content-body");descriptionNode.dataset.alsTranslate="true";card.append(descriptionNode);}
    const now=Date.now(),starts=new Date(poll.starts_at).getTime(),ends=poll.ends_at?new Date(poll.ends_at).getTime():Infinity;
    const open=!!poll.published&&!!poll.active&&starts<=now&&ends>now;
    const statusText=!poll.published?"Borrador":!poll.active||ends<=now?"Votación cerrada":starts>now?"Empieza el "+dateText(poll.starts_at):"Votación abierta";
    card.append(el("p",statusText+" · "+dateText(poll.starts_at)+(poll.ends_at?" – "+dateText(poll.ends_at):""),"als-poll-meta"));
    const {data:mine,error:mineError}=await context.client.from("community_poll_votes").select("selected_option_ids").eq("poll_id",poll.id).eq("user_id",context.user.id).maybeSingle();
    if(mineError)throw mineError;const myOptions=mine?.selected_option_ids||[],group=el("div"),inputs=[];
    options.forEach(option=>{const label=el("label",undefined,"als-poll-option"),input=document.createElement("input");input.type=poll.allow_multiple?"checkbox":"radio";input.name="als-poll-"+poll.id;input.value=option.id;input.checked=myOptions.includes(option.id);input.disabled=!open||(!!mine&&!poll.allow_change_vote);const optionText=el("span",option.option_text);optionText.dataset.alsTranslate="true";label.append(input,optionText);group.append(label);inputs.push(input);});
    card.append(group);const actions=el("div",undefined,"als-poll-actions");
    if(open&&(!mine||poll.allow_change_vote)){
      const vote=el("button",mine?"Actualizar voto":"Votar");vote.type="button";
      vote.addEventListener("click",async()=>{const selected=inputs.filter(x=>x.checked).map(x=>x.value);if(!selected.length){alert("Selecciona al menos una opción.");return;}vote.disabled=true;const {error}=await context.client.rpc("cast_community_poll_vote",{p_poll_id:poll.id,p_option_ids:selected});if(error){alert(error.message);vote.disabled=false;return;}await refresh();});actions.append(vote);
    }
    if(context.admin){
      const expired=!!poll.ends_at&&ends<=now,canClose=poll.active&&!expired;
      const toggle=el("button",canClose?"Cerrar votación":"Reabrir votación","secondary");toggle.type="button";
      toggle.addEventListener("click",async()=>{const patch={active:!canClose,updated_at:new Date().toISOString()};if(!canClose&&expired)patch.ends_at=null;const {error}=await context.client.from("community_polls").update(patch).eq("id",poll.id);if(error)alert(error.message);else await refresh();});
      const remove=el("button","Eliminar votación","secondary");remove.type="button";
      remove.addEventListener("click",async()=>{if(!confirm("¿Eliminar esta votación y sus votos?"))return;const {error}=await context.client.from("community_polls").delete().eq("id",poll.id);if(error)alert(error.message);else await refresh();});
      actions.append(toggle,remove);
    }
    if(actions.childNodes.length)card.append(actions);
    const resultsAllowed=poll.show_results_before_vote||!!mine||!open||context.admin;
    if(resultsAllowed){
      const {data:results,error}=await context.client.rpc("get_community_poll_results",{p_poll_id:poll.id});
      if(!error&&results){const resultBox=el("div",undefined,"als-poll-results"),total=Number(results[0]?.total_voters||0),max=Math.max(1,...results.map(x=>Number(x.vote_count||0)));
        results.forEach(result=>{const row=el("div",undefined,"als-poll-result-row"),pct=total?Math.round(Number(result.vote_count||0)/total*100):0;const resultLabel=el("div"),resultOption=el("span",result.option_text);resultOption.dataset.alsTranslate="true";resultLabel.append(resultOption,document.createTextNode(" · "+result.vote_count+" ("+pct+"%)"));row.append(resultLabel);const track=el("div",undefined,"als-poll-result-track"),bar=document.createElement("i");bar.style.width=Math.min(100,Number(result.vote_count||0)/max*100)+"%";track.append(bar);row.append(track);resultBox.append(row);});
        resultBox.append(el("p",total+" votos","als-poll-meta"));
        if(context.admin&&!poll.anonymous){const {data:voters,error:votersError}=await context.client.rpc("get_community_poll_voters",{p_poll_id:poll.id});if(!votersError&&voters?.length){const voterBox=el("div",undefined,"als-poll-meta");voterBox.append(el("strong","Detalle de participantes"));voters.forEach(voter=>voterBox.append(el("p",voter.option_text+": "+voter.voter_name)));resultBox.append(voterBox);}}
        card.append(resultBox);
      }
    }else card.append(el("p","Los resultados se mostrarán después de votar.","als-poll-meta"));
    if(window.alsTranslateDynamicNodes)await window.alsTranslateDynamicNodes(card);
    return card;
  }

  async function renderAttachments(target,records){
    if(!Array.isArray(records)||!records.length)return;
    const valid=records.filter(record=>record?.id&&record?.element?.isConnected);if(!valid.length)return;
    valid.forEach(record=>record.element.querySelectorAll(".als-poll-card").forEach(card=>card.remove()));
    try{
      const context=await currentContext(),ids=valid.map(record=>record.id);
      const {data,error}=await context.client.from("community_polls").select("id,question,description,target_section,published,active,allow_multiple,allow_change_vote,anonymous,show_results_before_vote,starts_at,ends_at,created_at,linked_item_id").eq("linked_item_type",target).in("linked_item_id",ids).order("created_at",{ascending:true});
      if(error)throw error;
      const visible=(data||[]).filter(p=>p.published||context.admin);if(!visible.length)return;
      const pollIds=visible.map(p=>p.id),{data:options,error:optionsError}=await context.client.from("community_poll_options").select("id,poll_id,option_text,sort_order").in("poll_id",pollIds).order("sort_order");
      if(optionsError)throw optionsError;
      const byId=new Map(valid.map(record=>[String(record.id),record]));
      for(const poll of visible){const record=byId.get(String(poll.linked_item_id));if(!record?.element?.isConnected)continue;const refresh=()=>renderAttachments(target,[record]);const card=await renderPollCard(poll,(options||[]).filter(option=>option.poll_id===poll.id),context,refresh);record.element.append(card);}
      if(window.alsTranslateDynamicNodes)for(const record of valid)await window.alsTranslateDynamicNodes(record.element);
    }catch(error){console.warn("No se pudieron cargar las votaciones adjuntas:",error);}
  }

  async function removeAttached(target,itemId){
    const client=db();if(!client||!itemId)return;
    const {error}=await client.from("community_polls").delete().eq("linked_item_type",target).eq("linked_item_id",itemId);
    if(error)throw error;
  }

  async function mountAll(){
    const forum=$("alsForumForm");if(forum)mountComposer(forum,"forum");
    document.querySelectorAll("#als-announcements-content form[data-poll-target='announcements']").forEach(form=>mountComposer(form,"announcements"));
    document.querySelectorAll("#als-events-content form[data-poll-target='events']").forEach(form=>mountComposer(form,"events"));
  }
  window.ALSCommunityPolls={saveAttached,renderAttachments,removeAttached};
  const observer=new MutationObserver(()=>{void mountAll();});
  function start(){
    void mountAll();if(document.body)observer.observe(document.body,{childList:true,subtree:true});
    db()?.auth?.onAuthStateChange(()=>{document.querySelectorAll("form[data-poll-composer]").forEach(form=>delete form.dataset.pollComposer);void mountAll();});
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start,{once:true});else start();
})();