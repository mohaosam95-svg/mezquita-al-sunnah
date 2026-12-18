(() => {
  "use strict";
  if (window.__ALS_IOS_SETTINGS_SWITCHES__) return;
  window.__ALS_IOS_SETTINGS_SWITCHES__ = true;
  const style = document.createElement("style");
  style.textContent = [
    "#settings input.als-ios-switch{appearance:none;-webkit-appearance:none;position:relative;display:inline-block;flex:none;width:44px!important;height:27px!important;min-width:44px;margin:0 8px 0 0;padding:0!important;border:0!important;border-radius:999px!important;background:#c7c7cc;vertical-align:middle;cursor:pointer;transition:background .18s ease;box-shadow:inset 0 0 0 1px #0000000a}",
    "#settings input.als-ios-switch::before{content:'';position:absolute;top:2px;left:2px;width:23px;height:23px;border-radius:50%;background:#fff;box-shadow:0 1px 3px #0003;transition:transform .18s ease}",
    "#settings input.als-ios-switch:checked{background:#34c759}",
    "#settings input.als-ios-switch:checked::before{transform:translateX(17px)}",
    "#settings input.als-ios-switch:focus-visible{outline:3px solid #0a84ff;outline-offset:2px}",
    "#settings input.als-ios-switch:disabled{opacity:.45;cursor:not-allowed}",
    "#settings input.als-ios-switch+span{vertical-align:middle}"
  ].join("");
  document.head.append(style);
  function apply() {
    document.querySelectorAll("#settings input[type='checkbox']")
      .forEach(input=>{if(!input.closest(".als-notif-switch"))input.classList.add("als-ios-switch");});
  }
  function start() {
    apply();
    if(document.body&&!window.__ALS_IOS_SWITCH_OBSERVER__){
      window.__ALS_IOS_SWITCH_OBSERVER__=new MutationObserver(apply);
      window.__ALS_IOS_SWITCH_OBSERVER__.observe(document.body,{childList:true,subtree:true});
    }
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start,{once:true});else start();
})();
