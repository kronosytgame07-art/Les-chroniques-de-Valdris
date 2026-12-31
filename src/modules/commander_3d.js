/* VALDRIS COMMANDER 3D PREVIEW */
(()=>{
 const mounted=new WeakSet();
 const cmdModels={aldric:"hero_paladin",sylvara:"unit_archer",valkor:"hero_paladin",seraia:"hero_morwenna",gromm:"hero_malakor"};
 const cmdTints={aldric:0xe6c47b,sylvara:0x58bd8a,valkor:0x65bce0,seraia:0xb77be8,gromm:0xb88b63};
 function mountCommanderPreview(canvas,attempt=0){
  if(!canvas||!canvas.isConnected||mounted.has(canvas))return;
  const id=canvas.dataset.cmdId,model=cmdModels[id]||"hero_paladin";
  if(!ar.get(model)){if(attempt<40)setTimeout(()=>mountCommanderPreview(canvas,attempt+1),300);return}
  mounted.add(canvas);
  try{
   const width=Math.max(80,canvas.clientWidth||132),height=Math.max(110,canvas.clientHeight||172);
   const scene=new N_();scene.background=null;
   wn.children.filter(o=>o.isLight).forEach(light=>scene.add(light.clone()));
   const camera=new zt(32,width/height,.1,80);camera.position.set(0,2.15,8.6);camera.lookAt(0,1.82,0);
   const renderer=new D_({canvas,alpha:!0,antialias:!0,powerPreference:"low-power"});
   renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));renderer.setSize(width,height,!1);
   renderer.outputColorSpace=ei.outputColorSpace;renderer.toneMapping=ei.toneMapping;renderer.toneMappingExposure=ei.toneMappingExposure;
   const tint=cmdTints[id]||0xe6c47b,weapon=id==="sylvara"?{model:"wpn_bow_gold",length:1.9,rot:[0,0,Math.PI*.5],pos:[0,.04,.06]}:id==="gromm"?{model:"wpn_axe",length:2,rot:[Math.PI*.5,0,0],pos:[0,.08,.06]}:{model:"wpn_sword_gold",length:2,rot:[Math.PI*.5,0,0],pos:[0,.08,.06]};
   const rig=Tn(model,3.8,{tintMainHex:tint,castShadow:!0,rightWeapon:weapon,leftWeapon:{model:"wpn_shield_gold",length:1.25,rot:[0,Math.PI*.5,0],pos:[0,.04,.08]}});
   rig.group.position.set(0,0,0);scene.add(rig.group);
   const stars=canvas.closest(".cmd-hero-header")?.querySelector(".chh-stars")?.textContent.match(/★/g)?.length||1;
   const aura=new Ve(new xi(1.45,1.78,48),new bt({color:0xf7da88,transparent:!0,opacity:.2+.035*stars,side:Tt,depthWrite:!1}));
   aura.rotation.x=-Math.PI/2;aura.position.y=.035;scene.add(aura);
   let last=0;
   function draw(now){if(!canvas.isConnected){renderer.dispose();return}const dt=Math.min(.05,(now-last)/1000||.016);last=now;if(rig.mixer)rig.mixer.update(dt);rig.group.rotation.y=Math.sin(now*.00045)*.13;renderer.render(scene,camera);requestAnimationFrame(draw)}
   requestAnimationFrame(draw);canvas.dataset.mounted="1";
  }catch(err){mounted.delete(canvas);console.warn("Aperçu 3D du commandant indisponible",err)}
 }
 const scan=()=>document.querySelectorAll(".cmd-3d-preview").forEach(c=>mountCommanderPreview(c));
 const observer=new MutationObserver(scan);observer.observe(document.body,{childList:!0,subtree:!0});scan();
})();
