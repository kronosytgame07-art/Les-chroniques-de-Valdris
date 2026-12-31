/* VALDRIS LANDSCAPE-ONLY ORIENTATION GATE */
(()=>{
  const gate=document.getElementById("orientation-lock-screen");
  const button=document.getElementById("orientation-enable");
  if(!gate||!button)return;
  const isLandscape=()=>window.matchMedia("(orientation: landscape)").matches;
  const refresh=()=>{gate.setAttribute("aria-hidden",isLandscape()?"true":"false");};
  const requestLandscape=async()=>{
    try{
      if(!document.fullscreenElement&&document.documentElement.requestFullscreen)
        await document.documentElement.requestFullscreen();
    }catch(_){}
    try{
      if(screen.orientation&&typeof screen.orientation.lock==="function")
        await screen.orientation.lock("landscape");
    }catch(_){}
    refresh();
  };
  button.addEventListener("click",requestLandscape);
  window.addEventListener("orientationchange",refresh,{passive:true});
  window.addEventListener("resize",refresh,{passive:true});
  refresh();
})();


















