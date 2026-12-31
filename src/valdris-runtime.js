/*
 * Les Chroniques de Valdris — runtime source sections.
 * Generated from the canonical audited blocks; edit here, then run build_valdris.py.
 * The Three.js r170 bundle and the 40 embedded GLB assets remain in the HTML shell.
 */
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


/* VALDRIS COMMANDER 3D PREVIEW */

(()=>{
 const mounted=new WeakSet();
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
})()

/* VALDRIS CITY PROGRESSION */
(()=>{
  El.archery.unlockLevel=2;El.stables.unlockLevel=2;El.hospital.unlockLevel=3;
  const add=(k,v)=>{if(!El[k])El[k]=v};
  add("blacksmith",{type:"blacksmith",name:"Forge des Gardes",icon:"⚒️",wCells:2,dCells:2,maxH:5.8,model:"bld_barracks",tint:0x9b6542,unlockLevel:2,desc:"Débloque les Lanciers et renforce l'infanterie.",cost:{food:260,wood:300,gold:220},unlocksLegion:"legion_spe",bonusType:"atk"});
  add("market",{type:"market",name:"Grand Marché Royal",icon:"🏪",wCells:2,dCells:2,maxH:4.4,model:"bld_windmill",tint:0xb98a42,unlockLevel:2,desc:"Développe le commerce et les revenus du royaume.",cost:{food:230,wood:260,gold:180},bonusType:"wood"});
  add("crossbow_range",{type:"crossbow_range",name:"Arsenal des Arbalétriers",icon:"🎯",wCells:2,dCells:2,maxH:5.5,model:"bld_archery",tint:0x527f9b,unlockLevel:3,desc:"Débloque les Arbalétriers à longue portée.",cost:{food:320,wood:340,gold:280},unlocksLegion:"legion_cross",bonusType:"rage"});
  add("mage_tower",{type:"mage_tower",name:"Tour des Arcanes",icon:"🔮",wCells:2,dCells:2,maxH:7.2,model:"bld_tower",tint:0x7656b5,unlockLevel:3,desc:"Débloque les Mages de bataille.",cost:{food:340,wood:280,gold:360},unlocksLegion:"legion_mage",bonusType:"power"});
  add("siege_workshop",{type:"siege_workshop",name:"Atelier de Siège",icon:"🛠️",wCells:2,dCells:2,maxH:5.8,model:"bld_barracks",tint:0x6f7782,unlockLevel:4,desc:"Atelier militaire avancé pour préparer les machines de siège.",cost:{food:480,wood:520,gold:400},bonusType:"power"});
  add("academy",{type:"academy",name:"Académie Royale",icon:"📚",wCells:2,dCells:2,maxH:6.5,model:"bld_sanctuary",tint:0xc2a65c,unlockLevel:5,desc:"Centre d'excellence qui renforce les légions.",cost:{food:650,wood:600,gold:700},bonusType:"power"});
  uu.spearmen=[[0,1.9],[-2.4,-.4],[2.4,-.4],[-1.4,-2.5],[1.4,-2.5]];
  uu.crossbowmen=[[0,1.8],[-2.6,-.5],[2.6,-.5],[-1.4,-2.4],[1.4,-2.4]];
  oa.push(
    {id:"legion_spe",key:"4",unlocked:false,unlockHint:"Construire la Forge des Gardes",name:"Lanciers",commanderName:"Capitaine des Lanciers",faction:"player",unitType:"spearmen",soldierModel:"unit_infantry",soldierWeapon:"wpn_spear",badge:"🔱",color:0xd19a48,hex:"#d19a48",tintHex:0xb87936,startTroops:1800,maxTroops:5200,atkPerSec:790,range:3.4,speed:7.1,ultName:"Mur de Piques",x:-10,z:35,yaw:Math.PI*.45},
    {id:"legion_cross",key:"5",unlocked:false,unlockHint:"Construire l'Arsenal des Arbalétriers",name:"Arbalétriers",commanderName:"Capitaine des Arbalétriers",faction:"player",unitType:"crossbowmen",soldierModel:"unit_archer",soldierWeapon:"wpn_bow",badge:"🎯",color:0x72a9c8,hex:"#72a9c8",tintHex:0x527f9b,startTroops:1600,maxTroops:4800,atkPerSec:980,range:15,speed:6.8,ultName:"Salve Perforante",x:-18,z:31,yaw:Math.PI*.4},
    {id:"legion_mage",key:"6",unlocked:false,unlockHint:"Construire la Tour des Arcanes",name:"Mages de bataille",commanderName:"Cercle des Arcanes",faction:"player",unitType:"mages",badge:"🔮",color:0xa78bfa,hex:"#a78bfa",tintHex:0x7656b5,startTroops:1200,maxTroops:4200,atkPerSec:1120,range:12.8,speed:7.2,ultName:"Éclat Arcanique",x:-20,z:38,yaw:Math.PI*.4}
  );
  pv.prototype.applyBuildingVisualLevel=function(b){
    if(!b||!b.modelGroup)return;
    (b.upgradeDecorations||[]).forEach(o=>{b.modelGroup.remove(o);if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose()});
    b.upgradeDecorations=[];const l=b.lvl||1,w=b.wCells*Et*.78,d=b.dCells*Et*.78;
    b.modelGroup.scale.set(1+(l-1)*.025,1+(l-1)*.08,1+(l-1)*.025);
    const part=(x,y,z,px,py,pz,c)=>{const m=new Ve(new qt(x,y,z),new Vt({color:c,roughness:.48,metalness:.28}));m.position.set(px,py,pz);m.castShadow=true;b.modelGroup.add(m);b.upgradeDecorations.push(m)};
    if(l>=2){part(w,.12,d,0,1.15,0,l>=4?0xf0cf78:0xb98a42);part(.22,1.05,.22,-w*.38,1.55,-d*.38,0x6d7785);part(.22,1.05,.22,w*.38,1.55,-d*.38,0x6d7785)}
    if(l>=3){part(.24,1.45,.24,-w*.38,2.2,d*.38,0x8c9aaa);part(.24,1.45,.24,w*.38,2.2,d*.38,0x8c9aaa);part(w*.46,.16,.18,0,2.8,-d*.42,0xc49b50)}
    if(l>=4){part(.18,1.65,.18,-w*.42,2.7,0,0xe0bd66);part(.18,1.65,.18,w*.42,2.7,0,0xe0bd66);part(w*.7,.12,.16,0,3.55,d*.42,0xe0bd66)}
    if(l>=5){part(.28,1.8,.28,0,3.9,0,0xf5df9a);part(.16,1.15,.16,-w*.28,3.35,-d*.28,0x8b6bc4);part(.16,1.15,.16,w*.28,3.35,-d*.28,0x8b6bc4)}
  };
  const oldUp=pv.prototype.upgradeBuilding;
  pv.prototype.upgradeBuilding=function(b){const ok=oldUp.call(this,b);if(ok)this.applyBuildingVisualLevel(b);return ok};
  const oldSpawn=pv.prototype._spawnBuildingAtCell;
  pv.prototype._spawnBuildingAtCell=function(s,c,r){const b=oldSpawn.call(this,s,c,r);if(b&&b.lvl>1)this.applyBuildingVisualLevel(b);return b};
  pv.prototype.rebuildWalls=function(){
    if(this.wallGroup){this.scene.remove(this.wallGroup);this.wallGroup.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>m&&m.dispose&&m.dispose())})}
    const colors=[0x858d98,0x9b7049,0x587d9e,0xc1a052,0x65518e],c=colors[Math.max(0,Math.min(4,(this.wallLevel||1)-1))],g=new At(),L=zs,R=zs+nn*Et,T=Hs,B=Hs+sn*Et;
    const add=(model,x,z,rot,w,d,h)=>{const p=lu(model,w,d,h,{tintMainHex:c,castShadow:true});p.position.set(x,this.floorY+.05,z);p.rotation.y=rot;g.add(p)};
    for(let i=0;i<nn;i++){const x=L+(i+.5)*Et;add("bld_wall",x,T+.08,0,Et*.98,.62,2.7+(this.wallLevel||1)*.24);if(i!==Math.floor(nn/2))add("bld_wall",x,B-.08,0,Et*.98,.62,2.7+(this.wallLevel||1)*.24)}
    for(let i=0;i<sn;i++){const z=T+(i+.5)*Et;add("bld_wall",L+.08,z,Math.PI/2,Et*.98,.62,2.7+(this.wallLevel||1)*.24);add("bld_wall",R-.08,z,Math.PI/2,Et*.98,.62,2.7+(this.wallLevel||1)*.24)}
    add("bld_wall_gate",L+nn*Et/2,B-.08,0,Et*1.25,.9,3.8+(this.wallLevel||1)*.3);
    [[L,T],[R,T],[L,B],[R,B]].forEach(([x,z])=>add("bld_wall_tower",x,z,0,1.65,1.65,4.1+(this.wallLevel||1)*.35));
    this.wallGroup=g;this.scene.add(g);g.visible=!!this.villageMode;
  };
  pv.prototype.upgradeWalls=function(){
    if((this.wallLevel||1)>=5)return false;
    [this.floorMesh,this.gridPlane,this.gridLines].forEach(o=>{if(!o)return;this.scene.remove(o);if(o.geometry)o.geometry.dispose();if(o.material){const a=Array.isArray(o.material)?o.material:[o.material];a.forEach(m=>{if(m.map)m.map.dispose();m.dispose()})}});
    nn+=2;sn+=2;zs=di.x-nn*Et/2;Hs=di.z-sn*Et/2;this.grid=Array.from({length:sn},()=>Array(nn).fill(null));
    this.buildings.forEach(b=>{b.col++;b.row++;const p=this.cellToWorldCenter(b.col,b.row,b.wCells,b.dCells);b.x=p.x;b.z=p.z;b.pos.set(p.x,b.y,p.z);b.obj.position.set(p.x,b.y,p.z);this._markGrid(b,true)});
    this.wallLevel=(this.wallLevel||1)+1;this._buildFlatSquareFloorAndGrid();this.gridLines.visible=!!this.villageMode;this.rebuildWalls();return true;
  };
  const oldMode=pv.prototype.setVillageMode;
  pv.prototype.setVillageMode=function(v,cb){oldMode.call(this,v,cb);if(this.wallGroup)this.wallGroup.visible=!!v};
  const oldInit=Sv;Sv=function(){oldInit();Ee.wallLevel=1;Ee.rebuildWalls()};
  ki=function(b){
    if(!b)return;O.selectedBuilding=b;const c=Ee.getUpgradeCost(b),n=b.type==="citadel"?b.lvl+1:null,u=n?Object.values(El).filter(x=>x.unlockLevel===n).map(x=>x.name):[];
    document.getElementById("vh-bld-title").textContent=b.icon+" "+b.name+" · Niv."+b.lvl+"/"+b.maxLvl+" ("+b.wCells+"×"+b.dCells+")";
    let d=b.lvl>=b.maxLvl?b.desc+" (Niveau maximum atteint !)":b.desc+" · Amélioration : "+c.food+" Nourr., "+c.wood+" Bois, "+c.gold+" Or";
    if(b.type==="citadel"){d+=" · Hôtel de ville niv."+b.lvl+" · Remparts niv."+(Ee.wallLevel||1)+" · Terrain "+nn+"×"+sn+".";if(u.length)d+=" Prochain niveau : débloque "+u.join(", ")+". "}
    document.getElementById("vh-bld-desc").textContent=d;const up=document.getElementById("vact-upgrade");up.disabled=b.lvl>=b.maxLvl;up.textContent=b.lvl>=b.maxLvl?"✓ Max":"⬆ Améliorer Niv."+(b.lvl+1);
    const wall=document.getElementById("vact-wall");if(wall){wall.textContent="🧱 Remparts "+(Ee.wallLevel||1)+"/5";wall.disabled=(Ee.wallLevel||1)>=5}
  };
  la=function(cell=null){
    const free=Ee.getFreeCellCount(),level=Ee.citadel.lvl||1;
    const cards=Object.values(El).map(item=>{
      const locked=(item.unlockLevel||1)>level,affordable=O.resources.food>=item.cost.food&&O.resources.wood>=item.cost.wood&&O.resources.gold>=item.cost.gold,spot=!!Ee.findFirstFreeSpot(item.wCells,item.dCells);
      return '<div class="sub-card '+(item.unlocksLegion?"highlight":"")+'" style="'+(locked?"opacity:.78;border-style:dashed":"")+'"><div style="display:flex;justify-content:space-between;align-items:center;gap:6px"><strong>'+item.icon+" "+item.name+'</strong><span class="cell-badge">'+item.wCells+"×"+item.dCells+'</span></div>'+
      (locked?'<div style="color:#aab5c5;font-size:10px;font-weight:800">🔒 Débloqué à l’hôtel de ville niveau '+item.unlockLevel+'</div>':(item.unlocksLegion?'<div style="color:#f7da88;font-size:10px;font-weight:800">★ Débloque une nouvelle légion 3D</div>':""))+
      '<div style="font-size:11px;color:var(--text-muted)">'+item.desc+'</div>'+
      (locked?"":'<div style="font-size:11px;color:var(--gold-bright)">Coût : '+item.cost.food+" Nourr. · "+item.cost.wood+" Bois · "+item.cost.gold+" Or</div>")+
      (locked?'<button class="btn btn-ghost" disabled>Améliorer l’hôtel de ville</button>':'<button class="btn btn-primary btn-do-build" data-type="'+item.type+'" '+(affordable&&spot?"":"disabled")+'>'+(spot?"📍 Choisir l’emplacement":"Pas assez de cases")+'</button>')+'</div>';
    }).join("");
    const suffix=cell?" · Case [C"+(cell.col+1)+", L"+(cell.row+1)+"]":"";
    ws("Bâtiments · Terrain "+nn+"×"+sn+" ("+free+"/"+(nn*sn)+" cases libres"+suffix+")",'<div class="grid-2">'+cards+'</div>');
    document.querySelectorAll(".btn-do-build").forEach(b=>b.onclick=()=>Ev(b.dataset.type,cell));
  };
  Ev=function(type,cell=null){
    const s=El[type];if(!s)return;if((s.unlockLevel||1)>(Ee.citadel.lvl||1)){Ge("Améliorez d’abord l’hôtel de ville au niveau "+s.unlockLevel+".","warn");return}
    if(O.resources.food<s.cost.food||O.resources.wood<s.cost.wood||O.resources.gold<s.cost.gold){Ge("Ressources insuffisantes pour construire "+s.name+".","warn");return}
    if(O.viewMode!=="village")pt("village");if(!Ee.startBuildPlacement(type)){Ge("Plus de place sur le terrain "+nn+"×"+sn+". Améliorez les remparts ou déplacez un bâtiment.","warn");return}
    if(cell){const c=Math.min(cell.col,nn-s.wCells),r=Math.min(cell.row,sn-s.dCells);if(Ee.canPlaceAt(c,r,s.wCells,s.dCells))Ee.updatePlacementCell(c,r)}
    $t();Hi();Ge("Choisissez une case libre pour "+s.name+".","good");
  };
  const wall=document.getElementById("vact-wall");
  if(wall)wall.onclick=()=>{
    if(!Ee)return;const l=Ee.wallLevel||1;if(l>=5){Ge("Les remparts sont au niveau maximum.","good");return}
    const f=Math.pow(1.75,l-1),c={food:Math.round(420*f),wood:Math.round(520*f),gold:Math.round(280*f)};
    if(O.resources.food<c.food||O.resources.wood<c.wood||O.resources.gold<c.gold){Ge("Coût des remparts : "+c.food+" nourriture, "+c.wood+" bois, "+c.gold+" or.","warn");return}
    O.resources.food-=c.food;O.resources.wood-=c.wood;O.resources.gold-=c.gold;
    if(Ee.upgradeWalls()){Ge("🧱 Remparts niveau "+Ee.wallLevel+" ! La cité s’agrandit en "+nn+"×"+sn+" cases et son apparence évolue.","good");ki(O.selectedBuilding||Ee.citadel)}
  };

/* VALDRIS ECONOMY & REAL-TIME BUILD QUEUE */
  Object.values(El).forEach(v=>{if(v.cost){v.cost.food=Math.round(v.cost.food*2.35);v.cost.wood=Math.round(v.cost.wood*2.35);v.cost.gold=Math.round(v.cost.gold*2.35)}});
  const baseUpgradeCost=Ee.getUpgradeCost.bind(Ee);
  Ee.getUpgradeCost=function(b){const c=baseUpgradeCost(b),tier=Math.max(0,(b.lvl||1)-1),scale=1.65*Math.pow(1.9,tier)/Math.pow(1.55,tier);return{food:Math.round(c.food*scale),wood:Math.round(c.wood*scale),gold:Math.round(c.gold*scale)}};
  const oldResourceTick=Dv;
  Dv=function(dt){
    const before={food:O.resources.food,wood:O.resources.wood,gold:O.resources.gold,mana:O.resources.mana};
    oldResourceTick(dt);
    const buildings=(Ee&&Ee.buildings)||[];
    const count=fn=>buildings.reduce((n,b)=>n+(fn(b)?(b.lvl||1):0),0);
    const farms=count(b=>b.bonusType==="food"||/ferme|farm/i.test(b.type+" "+b.name));
    const woodworks=count(b=>b.bonusType==="wood"||/scierie|sawmill/i.test(b.type+" "+b.name));
    const mines=count(b=>/mine|extract|forge|blacksmith/i.test(b.type+" "+b.name));
    const arcane=count(b=>b.bonusType==="power"||/arcane|sanctuaire|academy/i.test(b.type+" "+b.name));
    const rates={food:.035+farms*.085,wood:.018+woodworks*.075,gold:.008+mines*.045,mana:.004+arcane*.025};
    Object.keys(rates).forEach(k=>{O.resources[k]=before[k]+rates[k]*dt});
  };
  let valdrisBuildBusy=false;
  const oldPlace=rd;
  rd=function(){
    const p=Ee&&Ee.placement;
    if(!p||p.mode!=="build"||valdrisBuildBusy)return oldPlace();
    const spec=p.spec,cell={col:p.col,row:p.row};
    const engineering=1+(()=>{try{return Math.min(5,Math.max(0,Number(JSON.parse(localStorage.getItem("valdris-unit-technologies-v1")||"{}").levels?.buildTech)||0))*.12}catch(e){return 0}})();const duration=Math.max(30,Math.round(Math.min(360,Math.max(60,Math.round(60+(spec.cost.food+spec.cost.wood+spec.cost.gold)/20)))/engineering));
    const cost={food:spec.cost.food,wood:spec.cost.wood,gold:spec.cost.gold};
    if(O.resources.food<cost.food||O.resources.wood<cost.wood||O.resources.gold<cost.gold)return oldPlace();
    O.resources.food-=cost.food;O.resources.wood-=cost.wood;O.resources.gold-=cost.gold;
    Ee.cancelPlacement();valdrisBuildBusy=true;
    const status=document.getElementById("pl-status"),title=document.getElementById("pl-title"),confirm=document.getElementById("pl-confirm");
    if(title)title.textContent="🏗️ Construction en cours : "+spec.name;
    if(confirm)confirm.disabled=true;
    let left=duration;
    const show=()=>{if(status)status.textContent="Chantier : "+spec.name+" · "+left+" s restantes. Ressources réservées.";};
    show();Ge("🏗️ Chantier lancé : "+spec.name+" ("+duration+" secondes).","good");
    const clock=setInterval(()=>{left--;show();if(left<=0){
      clearInterval(clock);valdrisBuildBusy=false;
      if(Ee.startBuildPlacement(spec.type)){
        const c=Math.min(cell.col,nn-spec.wCells),r=Math.min(cell.row,sn-spec.dCells);
        if(Ee.canPlaceAt(c,r,spec.wCells,spec.dCells))Ee.updatePlacementCell(c,r);
        O.resources.food+=cost.food;O.resources.wood+=cost.wood;O.resources.gold+=cost.gold;oldPlace();
      }else{O.resources.food+=cost.food;O.resources.wood+=cost.wood;O.resources.gold+=cost.gold;Ge("Chantier interrompu : aucune case libre. Ressources remboursées.","warn")}
      if(confirm)confirm.disabled=false;if(title)title.textContent="📍 Placement 3D";if(status)status.textContent="Construction terminée.";
      Hi();ca();
    }},1000);
  };
  const placeButton=document.getElementById("pl-confirm");
  if(placeButton)placeButton.onclick=()=>rd();
  const upgradeButton=document.getElementById("vact-upgrade");
  if(upgradeButton){
    const instantUpgrade=upgradeButton.onclick;
    upgradeButton.onclick=()=>{
      if(valdrisBuildBusy){Ge("Un chantier est déjà en cours dans le royaume.","warn");return}
      const b=O.selectedBuilding||Ee.citadel;if(!b||b.lvl>=b.maxLvl)return;
      const c=Ee.getUpgradeCost(b);
      if(O.resources.food<c.food||O.resources.wood<c.wood||O.resources.gold<c.gold){instantUpgrade&&instantUpgrade();return}
      const duration=Math.min(480,Math.max(90,Math.round(90+(c.food+c.wood+c.gold)/20)));
      O.resources.food-=c.food;O.resources.wood-=c.wood;O.resources.gold-=c.gold;
      valdrisBuildBusy=true;upgradeButton.disabled=true;
      const desc=document.getElementById("vh-bld-desc");let left=duration;
      if(desc)desc.textContent="Amélioration de "+b.name+" en cours : "+left+" secondes restantes.";
      Ge("⚒️ Amélioration lancée : "+b.name+" ("+duration+" secondes).","good");
      const clock=setInterval(()=>{left--;if(desc)desc.textContent="Amélioration de "+b.name+" en cours : "+left+" secondes restantes.";if(left<=0){
        clearInterval(clock);valdrisBuildBusy=false;upgradeButton.disabled=false;
        O.resources.food+=c.food;O.resources.wood+=c.wood;O.resources.gold+=c.gold;
        if(instantUpgrade)instantUpgrade();
      }},1000);
    };
  }
})();

/* VALDRIS REQUIRED BUILDINGS: town-hall milestones and army training */
(()=>{
  const requiredByTownHall={
    1:[["barracks","Caserne d'Infanterie"],["farm","Ferme de Blé Doré"],["windmill","Moulin & Scierie"]],
    2:[["archery","Champ de Tir Elfe"],["stables","Écuries Royales"]],
    3:[["hospital","Sanctuaire-Hôpital"],["blacksmith","Forge des Gardes"],["market","Grand Marché Royal"]],
    4:[["crossbow_range","Arsenal des Arbalétriers"],["mage_tower","Tour des Arcanes"],["siege_workshop","Atelier de Siège"]]
  };
  const existingTypes=()=>new Set((Ee&&Ee.buildings||[]).map(b=>b.type));
  const missingFor=(level)=>(requiredByTownHall[level]||[]).filter(([type])=>!existingTypes().has(type));
  const upgrade=document.getElementById("vact-upgrade");
  if(upgrade){
    const previous=upgrade.onclick;
    upgrade.onclick=()=>{
      const b=O.selectedBuilding||Ee.citadel;
      if(b&&b.type==="citadel"){
        const missing=missingFor(b.lvl||1);
        if(missing.length){
          Ge("Hôtel de ville niveau "+(b.lvl+1)+" bloqué. Construisez d’abord : "+missing.map(x=>x[1]).join(", ")+".","warn");
          return;
        }
      }
      if(previous)previous();
    };
  }
  const buildGateStyle=document.createElement("style");
  buildGateStyle.textContent=".v-army-row.is-locked{opacity:.48;filter:grayscale(.6)}.v-army-row small{font-weight:800}";
  document.head.appendChild(buildGateStyle);
})();

/* VALDRIS MIXED ARMIES AND COMMANDER-LED FORMATIONS */
(()=>{
  Pe.splice(0).forEach(a=>{const i=cn.indexOf(a);if(i>=0)cn.splice(i,1);a.group&&wn.remove(a.group);a.ring&&wn.remove(a.ring);a.tag&&a.tag.remove()});
  rt=[];lr();
  const cmdModels={aldric:"hero_paladin",sylvara:"unit_archer",valkor:"hero_paladin",seraia:"hero_morwenna",gromm:"hero_malakor"};
  const cmdTints={aldric:0xe6c47b,sylvara:0x58bd8a,valkor:0x65bce0,seraia:0xb77be8,gromm:0xb88b63};
  const troops={
    infantry:{model:"unit_infantry",badge:"🛡",color:0x4c9bd8,atk:680,range:3,speed:7.6,weapon:"wpn_sword"},
    archers:{model:"unit_archer",badge:"🏹",color:0x43cc7e,atk:860,range:13.5,speed:8.2,weapon:"wpn_bow"},
    cavalry:{model:"unit_infantry",badge:"🐎",color:0x4dd4f0,atk:880,range:3.5,speed:11.4,weapon:"wpn_spear"},
    spearmen:{model:"unit_infantry",badge:"🔱",color:0xd19a48,atk:790,range:3.4,speed:7.1,weapon:"wpn_spear"},
    crossbowmen:{model:"unit_archer",badge:"🎯",color:0x72a9c8,atk:980,range:15,speed:6.8,weapon:"wpn_bow"},
    mages:{model:"unit_archer",badge:"🔮",color:0xa78bfa,atk:1120,range:12.8,speed:7.2,weapon:"wpn_sword_gold"}
  };
  /* dynamic modal IDs: id="v-army-cmd" id="v-army-cost" id="v-army-create" */
  const oldUnlockLegion=sd;sd=function(id){const def=oa.find(a=>a.id===id);if(def){def.unlocked=true;Ge("Nouvelle unité disponible : "+def.name+". Elle peut maintenant rejoindre une armée mixte.","good");return null}return oldUnlockLegion(id)};
  const oldSquad=Ui.prototype._buildSquad;
  Ui.prototype._buildSquad=function(data){
    if(!data.composition)return oldSquad.call(this,data);
    const leader=data.commanderId==="valkor"?ov("hero_paladin","horse_white",3.8,{tintMainHex:cmdTints.valkor,rightWeapon:{model:"wpn_spear",length:3,rot:[Math.PI*.36,0,0],pos:[0,.08,.05]}}):Tn(cmdModels[data.commanderId]||"hero_paladin",3.8,{tintMainHex:cmdTints[data.commanderId]||data.color,castShadow:true,rightWeapon:{model:data.commanderId==="sylvara"?"wpn_bow_gold":data.commanderId==="gromm"?"wpn_axe":"wpn_sword_gold",length:2,rot:[Math.PI*.5,0,0],pos:[0,.08,.06]}});
    const add=(rig,x,z,isCmd,kind)=>{const y=Ut(this.pos.x+x,this.pos.z+z);rig.group.position.set(this.pos.x+x,y,this.pos.z+z);rig.group.rotation.y=this.yaw;this.group.add(rig.group);this.soldiers.push({rig,isCmd,ox:x,oz:z,fallRatio:isCmd?0:this.soldiers.length/18,fallen:false,isFlying:false,pos:new I(this.pos.x+x,y,this.pos.z+z),yaw:this.yaw,unitClass:kind})};
    add(leader,0,4.8,true,"commander");
    const slots=[[-3.4,1.7],[0,1.7],[3.4,1.7],[-3.4,-1.2],[0,-1.2],[3.4,-1.2],[-3.4,-4.1],[0,-4.1],[3.4,-4.1],[-1.7,-6.8],[1.7,-6.8]];
    Object.entries(data.composition).filter(([,n])=>n>0).forEach(([kind,count],index)=>{
      const d=troops[kind];if(!d)return;const qty=Math.min(3,Math.max(1,Math.ceil(count/1200)));
      for(let k=0;k<qty;k++){const slot=slots[(index*2+k)%slots.length],x=slot[0],z=slot[1];const rig=kind==="cavalry"?ov("unit_infantry","horse_brown",2.9,{tintMainHex:d.color,rightWeapon:{model:"wpn_spear",length:2.4,rot:[Math.PI*.36,0,0],pos:[0,.08,.05]}}):Tn(d.model,2.9,{tintMainHex:d.color,castShadow:true,rightWeapon:{model:d.weapon,length:1.8,rot:[Math.PI*.5,0,0],pos:[0,.08,.06]},leftWeapon:kind==="infantry"||kind==="spearmen"?{model:"wpn_shield",length:1.2,rot:[0,Math.PI*.5,0],pos:[0,.04,.08]}:null});add(rig,x,z,false,kind)}
    });
    this.composition={...data.composition};this.commanderId=data.commanderId;
  };
  function openFormation(x,z){
    const builtTypes=new Set((Ee&&Ee.buildings||[]).map(b=>b.type));
    if(!builtTypes.has("barracks")){Ge("Formation impossible : construisez d’abord la Caserne d’Infanterie dans votre village.","warn");return}
    const commanders=ft.getAll().map(c=>"<option value=\""+c.id+"\">"+c.avatar+" "+c.name+" · "+c.stars+"★ "+(c.unlocked?"":"(déblocage requis)")+"</option>").join("");
    const buildingFor={infantry:"barracks",archers:"archery",cavalry:"stables",spearmen:"blacksmith",crossbowmen:"crossbow_range",mages:"mage_tower"};const rows=Object.entries(troops).map(([k,d])=>{const def=oa.find(a=>a.unitType===k),hasBuilding=builtTypes.has(buildingFor[k]),ok=hasBuilding&&(k==="infantry"||!!(def&&def.unlocked)),label={infantry:"Infanterie",archers:"Archers",cavalry:"Cavalerie",spearmen:"Lanciers",crossbowmen:"Arbalétriers",mages:"Mages"}[k];return "<label class=\"v-army-row "+(ok?"":"is-locked")+"\"><span>"+d.badge+" "+label+"</span><input type=\"number\" min=\"0\" max=\"8000\" step=\"100\" value=\"0\" data-kind=\""+k+"\" "+(ok?"":"disabled")+" /><small>"+(ok?"Disponible":"🔒 Construisez : "+({infantry:"Caserne",archers:"Champ de Tir",cavalry:"Écuries",spearmen:"Forge des Gardes",crossbowmen:"Arsenal des Arbalétriers",mages:"Tour des Arcanes"}[k]))+"</small></label>"}).join("");
    ws("⚔ Former une armée","<div class=\"sub-card\"><strong>Point de rassemblement</strong><div>Coordonnées : X "+x.toFixed(1)+" · Z "+z.toFixed(1)+"</div></div><label class=\"v-army-label\">Commandant</label><select id=\"v-army-cmd\">"+commanders+"</select><div class=\"v-army-grid\">"+rows+"</div><div class=\"sub-card\" id=\"v-army-cost\">Composition et coût</div><button class=\"btn btn-success\" id=\"v-army-create\" style=\"width:100%\">Lancer la formation</button>");
    if(!document.getElementById("v-army-style")){const st=document.createElement("style");st.id="v-army-style";st.textContent=".v-army-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px;margin:9px 0}.v-army-row{display:grid;grid-template-columns:1fr auto;gap:3px 6px;padding:8px;border:1px solid #53677d;border-radius:8px;background:#142236;font-size:12px}.v-army-row input{width:75px;min-width:0;background:#101b29;color:white;border:1px solid #71869b;border-radius:5px;padding:5px}.v-army-row small{grid-column:1/-1;color:#9eb0c3}.v-army-label{display:block;margin:8px 0;font-weight:800}#v-army-cmd{width:100%;padding:8px;background:#17283b;color:white;border:1px solid #61778e;border-radius:7px}@media(max-width:700px){.v-army-grid{grid-template-columns:1fr}}";document.head.appendChild(st)}
    const inputs=[...document.querySelectorAll("#modal-body [data-kind]")],preview=document.getElementById("v-army-cost");
    const calc=()=>{const comp={};inputs.forEach(i=>comp[i.dataset.kind]=Math.max(0,Math.floor(+i.value||0)));const total=Object.values(comp).reduce((a,b)=>a+b,0),cost={food:Math.ceil(total*.12),wood:Math.ceil(total*.05),gold:Math.ceil(total*.08)},seconds=Math.min(1800,Math.max(120,Math.round(120+total/8)));preview.textContent=total.toLocaleString("fr-FR")+" soldats · "+cost.food+" nourriture · "+cost.wood+" bois · "+cost.gold+" or · "+Math.floor(seconds/60)+" min "+seconds%60+" s";return{comp,total,cost,seconds}};
    inputs.forEach(i=>i.addEventListener("input",calc));calc();
    document.getElementById("v-army-create").onclick=()=>{const v=calc(),cmdId=document.getElementById("v-army-cmd").value,cmd=ft.get(cmdId);if(v.total<100)return Ge("Une armée doit compter au moins 100 soldats.","warn");if(Object.entries(v.comp).some(([k,n])=>n>0&&k!=="infantry"&&!((oa.find(a=>a.unitType===k)||{}).unlocked)))return Ge("Certaines unités sont verrouillées : construisez leurs bâtiments militaires.","warn");if(!cmd.unlocked){const u=ft.unlockCommander(cmdId);if(!u.ok)return Ge(u.msg,"warn");Ge(u.msg,"good")}if(O.resources.food<v.cost.food||O.resources.wood<v.cost.wood||O.resources.gold<v.cost.gold)return Ge("Ressources insuffisantes pour cette formation.","warn");O.resources.food-=v.cost.food;O.resources.wood-=v.cost.wood;O.resources.gold-=v.cost.gold;const btn=document.getElementById("v-army-create");btn.disabled=true;let left=v.seconds;const tick=()=>{if(btn.isConnected)btn.textContent="⏳ Formation · "+Math.floor(left/60)+":"+String(left%60).padStart(2,"0")};tick();Ge("Formation de "+v.total.toLocaleString("fr-FR")+" soldats sous "+cmd.name+" lancée.","good");const timer=setInterval(()=>{left--;tick();if(left<=0){clearInterval(timer);const active=Object.entries(v.comp).filter(([,n])=>n>0),main=active.sort((a,b)=>b[1]-a[1])[0][0],hex=cmd.color||"#d6b36a",tint=parseInt(hex.slice(1),16),id="valdris_army_"+Math.floor(O.time)+"_"+Pe.length;const army=new Ui(wn,Ht,Di,{id,name:"Armée de "+cmd.name,commanderName:cmd.name+" "+cmd.stars+"★",commanderId:cmdId,faction:"player",unitType:main==="spearmen"||main==="crossbowmen"?"infantry":main,badge:"⚔",color:tint,hex,tintHex:tint,maxTroops:v.total,atkPerSec:Math.round(active.reduce((sum,[k,n])=>sum+n*troops[k].atk,0)/v.total),range:Math.max(...active.map(([k])=>troops[k].range)),speed:Math.min(...active.map(([k])=>troops[k].speed)),ultName:cmd.skills[0].name,x,z,composition:v.comp});army.troops=v.total;army.home.set(x,Ut(x,z),z);Pe.push(army);cn.push(army);ft.assignments[id]={primary:cmdId,secondary:null};O.stats.troopsTrained+=v.total;un([army],true);Z.freePan.set(x,1.5,z);Ge(army.name+" est prête : "+v.total.toLocaleString("fr-FR")+" soldats sous le commandement de "+cmd.name+".","good");yi();lr();$t()}},1000)};
  }
  const oldUd=ud;
  ud=function(px,py){if(O.viewMode==="world"&&Ln){wl(px,py);const ground=on.intersectObject(Ln.terrainMesh),occupied=cn.some(a=>a.alive&&on.intersectObject(a.group,true).length>0)||Ln.resourceNodes.some(n=>n.amount>0&&on.intersectObject(n.mesh,true).length>0)||Ln.interactables.some(o=>o.obj&&on.intersectObject(o.obj,true).length>0);if(ground.length&&!occupied&&(!rt||rt.length===0)){const p=ground[0].point;if(Math.max(Math.abs(p.x+34),Math.abs(p.z-32))>=13.5){openFormation(p.x,p.z);return}}}oldUd(px,py)};
  bl=function(){openFormation(-14,29)};
  lr=function(){const root=document.getElementById("legion-list");if(!root)return;root.innerHTML=Pe.map(a=>"<div class=\"legion-card\" data-id=\""+a.id+"\"><div class=\"lc-top\"><span style=\"color:"+a.hex+"\">⚔ "+a.name+"</span><span class=\"lc-state\">"+(a.alive?a.state==="fighting"?"⚔ Combat":a.state==="marching"?"🚩 Marche":"Prête":"Défaite")+"</span></div><div class=\"lc-mid\"><span>👑 "+a.commanderName+"</span><strong>"+a.troops.toLocaleString("fr-FR")+" / "+a.maxTroops.toLocaleString("fr-FR")+"</strong></div><div class=\"lc-hp\"><div class=\"lc-hp-fill\" style=\"width:"+(a.troops/a.maxTroops*100)+"%\"></div></div><small>"+Object.entries(a.composition||{}).filter(([,n])=>n>0).map(([k,n])=>k+" "+n).join(" · ")+"</small></div>").join("");root.querySelectorAll("[data-id]").forEach(el=>el.onclick=()=>{const a=Pe.find(x=>x.id===el.dataset.id);a&&un([a],true)})};
})();

/* VALDRIS RECURRING WORLD EVENTS, SANCTUARY PURPOSE AND 3D QUALITY */
(()=>{
  const oldDefeated=od.onDefeated;
  od.onDefeated=function(enemy,killer){
    if(typeof oldDefeated==="function")oldDefeated.call(this,enemy,killer);
    if(enemy&&enemy.isTimedValdrisEvent&&killer&&killer.faction==="player"){
      const reward=enemy.eventReward||{food:450,wood:350,gold:300,gems:25};
      Object.keys(reward).forEach(k=>O.resources[k]=(O.resources[k]||0)+reward[k]);
      Ge("🏆 "+enemy.name+" vaincu ! +"+(reward.food||0)+" nourriture · +"+(reward.wood||0)+" bois · +"+(reward.gold||0)+" or · +"+(reward.gems||0)+" gemmes.","good");
      Rn("world","Chroniques de Valdris","#f7da88",enemy.name+" a été vaincu. Les récompenses ont été distribuées.");
      enemy.isTimedValdrisEvent=false;yi();
    }
  };
  let timedEvent=null,eventIndex=0,nextEventAt=O.time+720;
  const eventPool=[
    {name:"Raid des Pillards de Cendre",commander:"Krag le Dévastateur",type:"barbarians",x:26,z:-18,troops:7600,atk:720,range:3.2,speed:6.4,badge:"☠",color:0xb94a43,reward:{food:520,wood:420,gold:360,gems:30}},
    {name:"Garde des Ruines Anciennes",commander:"Sentinelle Oubliée",type:"infantry",x:-43,z:8,troops:9200,atk:810,range:4,speed:5.8,badge:"🗿",color:0x9b9b8b,reward:{food:600,wood:600,gold:520,gems:45}},
    {name:"Béhémoth des Brumes",commander:"Givre-Croc",type:"mammoth",x:-32,z:-42,troops:14000,atk:880,range:4.5,speed:5.5,badge:"🐘",color:0x6bbbd0,reward:{food:900,wood:420,gold:650,gems:65}}
  ];
  function launchWorldEvent(){
    const e=eventPool[eventIndex%eventPool.length];eventIndex++;
    const army=new Ui(wn,Ht,Di,{id:"valdris_event_"+eventIndex,name:e.name,commanderName:e.commander,faction:"event",unitType:e.type,badge:e.badge,color:e.color,hex:"#d8c49a",tintHex:e.color,cmdModel:e.type==="mammoth"?"event_mammoth":"hero_malakor",soldierModel:e.type==="mammoth"?"event_mammoth":"unit_infantry",soldierWeapon:"wpn_axe",maxTroops:e.troops,atkPerSec:e.atk,range:e.range,speed:e.speed,x:e.x,z:e.z});
    army.isTimedValdrisEvent=true;army.eventReward=e.reward;Oi.push(army);cn.push(army);timedEvent=army;
    Ge("🌍 ÉVÉNEMENT MONDIAL : "+e.name+" apparaît sur la carte ! Envoyez une armée pour le vaincre.","good");
    Rn("world","Chroniques de Valdris","#f7da88","Nouvel événement : "+e.name+". Récompenses : "+e.reward.food+" nourriture, "+e.reward.wood+" bois, "+e.reward.gold+" or et "+e.reward.gems+" gemmes.");
  }
  setInterval(()=>{if(O.time>=nextEventAt){launchWorldEvent();nextEventAt=O.time+720}},1000);
  /* valdris_continuous_roaming_v2: roaming groups continuously cross the whole world. */
  (()=>{
    const roamingGroups=[];
    function chooseWildlifeDestination(army){
      let x=0,z=0,tries=0;
      do{x=-580+Math.random()*1160;z=-580+Math.random()*1160;tries++}
      while((valdrisIsWater(x,z)||Math.hypot(x-army.pos.x,z-army.pos.z)<110)&&tries<60);
      if(!valdrisIsWater(x,z))army.orderMove(x,z);
    }
    function spawnWildlife(kind,index){
      const mammoth=kind==="mammoth",boss=kind==="behemoth";
      let x=-560+Math.random()*1120,z=-560+Math.random()*1120,tries=0;
      while(valdrisIsWater(x,z)&&tries++<60){x=-560+Math.random()*1120;z=-560+Math.random()*1120}
      if(valdrisIsWater(x,z))return;
      const color=mammoth?0x72b8c8:boss?0x8c65ad:0xb94a43;
      const army=new Ui(wn,Ht,Di,{
        id:"valdris_roamer_v2_"+index,
        name:mammoth?"Harde de Mammouths "+(index+1):boss?"Béhémoth Errant "+(index+1):"Horde des Confins "+(index+1),
        commanderName:mammoth?"Ancien Mammouth":boss?"Titan des Terres":"Chef de Horde",
        faction:"wildlife",unitType:mammoth?"mammoth":boss?"boss":"barbarians",
        badge:mammoth?"🐘":boss?"🦖":"☠",color,hex:"#"+color.toString(16).padStart(6,"0"),tintHex:color,
        cmdModel:mammoth?"event_mammoth":boss?"Dragon":"hero_malakor",
        maxTroops:mammoth?5200:boss?7800:6400,atkPerSec:mammoth?420:boss?980:520,
        range:mammoth?5:boss?12:3.5,speed:mammoth?4.1:boss?5.8:5.4,x,z
      });
      army.isRoamingWildlife=true;
      roamingGroups.push(army);Oi.push(army);cn.push(army);
      chooseWildlifeDestination(army);
    }
    for(let i=0;i<24;i++)spawnWildlife(i<8?"mammoth":i<16?"behemoth":"horde",i);
    setInterval(()=>{
      roamingGroups.forEach(army=>{
        if(!army.alive||army.state==="defeated"||army.attackTarget)return;
        if(!army.moveTarget)chooseWildlifeDestination(army);
      });
    },900);
  })();
  
  const oldEventsPanel=ad;
  const sanctuaryCard="<div class=\"sub-card\"><strong>🏛️ Sanctuaire de l'Aube — bonus de territoire</strong><div style=\"font-size:11px;color:var(--text-muted)\">Tant que Valdris le contrôle : +15% dégâts d'attaque pour toutes vos armées, +20% production passive de nourriture, bois, or et mana, et +20% rendement d'extraction sur les gisements. Si un ennemi le reprend, ces bonus disparaissent.</div></div>";
  ad=function(){oldEventsPanel();const body=document.getElementById("modal-body");if(body){body.insertAdjacentHTML("afterbegin",sanctuaryCard);const active=timedEvent&&timedEvent.alive;body.insertAdjacentHTML("beforeend","<div class=\"sub-card highlight\"><strong>🌍 Événements tournants — tous les 3 jours de jeu (4 minutes par jour)</strong><div style=\"font-size:11px;color:var(--text-muted)\">Raids de pillards, gardiens des ruines et béhémoths des brumes. Chaque événement apparaît sur la carte, peut être combattu et rapporte des ressources et des gemmes.</div><div style=\"margin-top:5px;color:var(--gold-bright)\">"+(active?"En cours : "+timedEvent.name+" · "+timedEvent.troops.toLocaleString("fr-FR")+" soldats":"Prochain événement après 12 minutes de jeu (3 jours du calendrier du royaume).")+"</div></div>")}};
  const baseResourceTick=Dv;
  Dv=function(dt){const before={food:O.resources.food,wood:O.resources.wood,gold:O.resources.gold,mana:O.resources.mana};baseResourceTick(dt);if(O.sanctuaryOwner==="player")["food","wood","gold","mana"].forEach(k=>{O.resources[k]=before[k]+(O.resources[k]-before[k])*1.2})};
  const baseGather=od.onGather;
  od.onGather=function(army,node,amount){if(baseGather)baseGather.call(this,army,node,amount*(O.sanctuaryOwner==="player"?1.2:1))};
  ei.setPixelRatio(Math.min(window.devicePixelRatio||1,1.65));ei.shadowMap.enabled=true;
  wn.traverse(o=>{if(o.isLight&&o.castShadow&&o.shadow){o.shadow.mapSize.set(2048,2048);o.shadow.bias=-.00035;o.shadow.camera.updateProjectionMatrix()}if(o.isMesh)o.receiveShadow=true});
  const detail=[
    ["env_tree_pine1",54,-42,6.5,6.5,10],["env_tree_pine2",59,-34,6.2,6.2,9.5],["env_tree_oak",55,-24,7,7,9],
    ["env_tree_pine1",-57,42,6.5,6.5,10],["env_tree_pine2",-61,32,6.2,6.2,9.5],["env_tree_oak",-55,22,7,7,9],
    ["env_rock",48,48,5,4,3.2],["env_rock",-48,-48,5,4,3.2],["env_rock",62,8,4,3.5,2.8],["env_rock",-62,-8,4,3.5,2.8]
  ];
  detail.forEach(([model,x,z,w,d,h])=>{const prop=lu(model,w,d,h,{rotY:(Math.abs(x+z)%6)*.35,castShadow:true,receiveShadow:true});prop.position.set(x,Ut(x,z),z);wn.add(prop)});
  ei.shadowMap.needsUpdate=true;
})();

/* VALDRIS CARTOON FANTASY ART PASS — retain original GLB maps and rigs */
(()=>{
  const cartoonMaterial=(material)=>{
    if(!material||!material.isMeshStandardMaterial||material.userData.valdrisCartoon)return;
    material.userData.valdrisCartoon=true;
    material.roughness=Math.max(.72,material.roughness||0);
    material.metalness=Math.min(.12,material.metalness||0);
    material.envMapIntensity=Math.min(.45,material.envMapIntensity||0);
    material.flatShading=false;
    const previous=material.onBeforeCompile;
    material.onBeforeCompile=(shader,renderer)=>{
      if(previous)previous.call(material,shader,renderer);
      if(shader.fragmentShader.includes("#include <map_fragment>")){
        shader.fragmentShader=shader.fragmentShader.replace("#include <map_fragment>","#include <map_fragment>\n#ifdef USE_UV\n  float valdrisBrush = 0.94 + 0.06 * sin(vUv.x * 47.0 + sin(vUv.y * 31.0)) * sin(vUv.y * 39.0);\n  diffuseColor.rgb *= valdrisBrush;\n#endif");
      }
      if(shader.fragmentShader.includes("#include <opaque_fragment>")){
        shader.fragmentShader=shader.fragmentShader.replace("#include <opaque_fragment>","#include <opaque_fragment>\ngl_FragColor.rgb = floor(gl_FragColor.rgb * 4.0 + 0.5) / 4.0;");
      }
    };
    material.customProgramCacheKey=()=>"valdris-cartoon-fantasy-v1";
    material.needsUpdate=true;
  };
  wn.traverse(obj=>{
    if(!obj.isMesh)return;
    obj.castShadow=true;
    obj.receiveShadow=true;
    const mats=Array.isArray(obj.material)?obj.material:[obj.material];
    mats.forEach(cartoonMaterial);
    obj.userData.valdrisCartoonMesh=true;
  });
  const stylizedLights=[];
  wn.traverse(obj=>{
    if(obj.isLight&&obj.intensity>0)stylizedLights.push({light:obj,base:obj.intensity});
  });
  /* Gentle idle life: banners, troops, foliage and magical accents keep moving. */
  const animatedProps=[];
  wn.traverse(obj=>{
    if(!obj.isMesh)return;
    const n=(obj.name||"").toLowerCase();
    if(/tree|foliage|leaf|banner|flag|crystal|rune|torch|fire|lantern/.test(n)){
      animatedProps.push({obj,base:obj.rotation.z,phase:Math.random()*6.28,kind:/tree|foliage|leaf/.test(n)?"foliage":"accent"});
    }
  });
  let last=0;
  const animateCartoon=(now)=>{
    requestAnimationFrame(animateCartoon);
    if(now-last<33)return;
    const t=now*.001;last=now;
    animatedProps.forEach(p=>{
      if(!p.obj.parent)return;
      p.obj.rotation.z=p.base+Math.sin(t*(p.kind==="foliage"?.7:1.8)+p.phase)*(p.kind==="foliage"?.025:.045);
    });
    cn.forEach((army,index)=>{
      if(!army||!army.alive||army.state!=="idle"&&army.state!=="guarding")return;
      (army.soldiers||[]).forEach((soldier,j)=>{
        if(!soldier||soldier.fallen||!soldier.rig||!soldier.rig.group)return;
        const g=soldier.rig.group;
        g.position.y=soldier.pos.y+Math.sin(t*1.7+index*1.3+j*.9)*.035;
      });
    });
    stylizedLights.forEach(p=>{if(p.light.parent)p.light.intensity=p.base*(.97+.03*Math.sin(t*1.5))});
  };
  requestAnimationFrame(animateCartoon);
  /* Brighter, richer presentation without replacing the authored GLB textures. */
  if(Cn&&Cn.background&&Cn.background.isColor)Cn.background.set(0x8db7d2);
  if(ei.toneMappingExposure!==undefined)ei.toneMappingExposure=1.12;
})();

/* VALDRIS TECHNOLOGY TREE — five permanent unit upgrade levels */
(()=>{
 const defs={
  foodTech:{name:"Agriculture",icon:"🌾",building:"farm",buildingName:"Ferme",damage:1,speed:1,effect:"Production de nourriture +12% par niveau"},
  woodTech:{name:"Sylviculture",icon:"🪵",building:"windmill",buildingName:"Scierie",damage:1,speed:1,effect:"Production de bois +12% par niveau"},
  goldTech:{name:"Métallurgie",icon:"🪙",building:"market",buildingName:"Marché",damage:1,speed:1,effect:"Production d’or +12% par niveau"},
  harvestTech:{name:"Techniques de récolte",icon:"⛏️",building:"market",buildingName:"Marché",damage:1,speed:1,effect:"Récolte sur la carte +12% par niveau"},
  buildTech:{name:"Ingénierie",icon:"🏗️",building:"blacksmith",buildingName:"Forge des Gardes",damage:1,speed:1,effect:"Vitesse de construction +12% par niveau"},
  infantry:{name:"Infanterie",icon:"🛡️",building:"barracks",buildingName:"Caserne",damage:1.12,speed:1.015},
  archers:{name:"Archers",icon:"🏹",building:"archery",buildingName:"Champ de Tir",damage:1.13,speed:1.02},
  cavalry:{name:"Cavalerie",icon:"🐎",building:"stables",buildingName:"Écuries",damage:1.105,speed:1.055},
  spearmen:{name:"Lanciers",icon:"🔱",building:"blacksmith",buildingName:"Forge des Gardes",damage:1.12,speed:1.015},
  crossbowmen:{name:"Arbalétriers",icon:"🎯",building:"crossbow_range",buildingName:"Arsenal des Arbalétriers",damage:1.14,speed:1.01},
  mages:{name:"Mages",icon:"🔮",building:"mage_tower",buildingName:"Tour des Arcanes",damage:1.16,speed:1.01}
 };
 const key="valdris-unit-technologies-v1";
 let saved={levels:{},active:null};
 try{saved=Object.assign(saved,JSON.parse(localStorage.getItem(key)||"{}"))}catch(e){}
 saved.levels=saved.levels||{};
 const levels=saved.levels;window.__VALDRIS_TECH_LEVELS__=levels;
 let active=saved.active||null;
 let remaining=0,timer=null;
 const save=()=>{window.__VALDRIS_TECH_LEVELS__=levels;saved.levels=levels;saved.active=active;saved.remainingMs=active?remaining*1000:0;try{localStorage.setItem(key,JSON.stringify(saved))}catch(e){}};
 const built=type=>(Ee&&Ee.buildings||[]).some(b=>b.type===type);
 const hall=()=>Ee&&Ee.citadel?Ee.citadel.lvl||1:1;
 const level=k=>Math.min(5,Math.max(0,Number(levels[k])||0));
 const costFor=n=>({food:Math.round(260*Math.pow(1.62,n)),wood:Math.round(220*Math.pow(1.58,n)),gold:Math.round(180*Math.pow(1.66,n))});
 const durationFor=n=>Math.round(150*Math.pow(1.7,n));
 const armyTypes=a=>{const comp=a.composition||{};return Object.keys(defs).filter(k=>(comp[k]||0)>0||(!a.composition&&a.unitType===k))};
 function refreshArmies(){
  Pe.forEach(a=>{
   const kinds=armyTypes(a);if(!kinds.length)return;
   if(a.__valdrisTechBase===undefined){a.__valdrisTechBase={atk:a.atkPerSec,speed:a.speed,max:a.maxTroops}}
   const base=a.__valdrisTechBase;
   let total=0,damage=0,speed=0;
   kinds.forEach(k=>{const n=a.composition?(a.composition[k]||0):1;if(!n)return;const lv=level(k),d=defs[k];total+=n;damage+=n*Math.pow(d.damage,lv);speed=Math.max(speed,Math.pow(d.speed,lv))});
   const multiplier=total?damage/total:1;
   a.atkPerSec=Math.round(base.atk*multiplier);
   a.speed=base.speed*speed;
   const armor=level("infantry")*.012+level("spearmen")*.012;
   a.maxTroops=Math.round(base.max*(1+armor));a.troops=Math.min(a.maxTroops,Math.round(a.troops));
  });
 }
 function render(){
  const root=document.getElementById("valdris-tech-modal");if(!root)return;
  const cards=Object.entries(defs).map(([k,d])=>{
   const lv=level(k),next=lv+1,ok=built(d.building),hallOk=hall()>=Math.min(5,next),cost=costFor(lv);
   const affordable=O.resources.food>=cost.food&&O.resources.wood>=cost.wood&&O.resources.gold>=cost.gold;
   const locked=!ok||!hallOk||lv>=5||!!active;
   let why=lv>=5?"Niveau maximal atteint":!ok?"Construisez : "+d.buildingName:!hallOk?"Hôtel de ville niveau "+Math.min(5,next)+" requis":active?"Une recherche est déjà en cours":!affordable?"Ressources insuffisantes":"Améliorer au niveau "+next;
   return '<article class="v-tech-card"><div class="v-tech-head"><strong>'+d.icon+" "+d.name+'</strong><span class="v-tech-level">Niv. '+lv+'/5</span></div><div class="v-tech-track"><i style="width:'+(lv*20)+'%"></i></div><p>'+(d.effect||('Attaque +'+Math.round((Math.pow(d.damage,lv)-1)*100)+'% · Vitesse +'+Math.round((Math.pow(d.speed,lv)-1)*100)+'%'))+'</p><button class="btn btn-primary v-tech-research" data-tech="'+k+'" '+(locked||!affordable?"disabled":"")+'> '+(lv>=5?"✓ Maîtrisé":active&&active.kind===k?"⏳ Recherche en cours":why)+'</button>'+(lv<5&&ok&&hallOk?'<small>Coût : '+cost.food+' nourriture · '+cost.wood+' bois · '+cost.gold+' or · '+Math.ceil(durationFor(lv)/60)+' min</small>':'')+'</article>';
  }).join("");
  const progress=active?'<div class="v-tech-progress"><strong>🔬 Recherche en cours : '+defs[active.kind].name+' niveau '+(level(active.kind)+1)+'</strong><span id="v-tech-countdown">'+Math.ceil(remaining/60)+' min restantes</span></div>':"";
  root.innerHTML='<div class="v-tech-backdrop"><section class="v-tech-window"><header><div><h2>🔬 Académie des technologies</h2><p>Développez chaque corps d’armée séparément. Les recherches renforcent aussi les armées déjà levées.</p></div><button id="v-tech-close" class="btn btn-ghost">✕</button></header>'+progress+'<div class="v-tech-grid">'+cards+'</div><footer>Chaque unité possède 5 niveaux de technologie. Les bâtiments militaires et l’hôtel de ville déterminent les recherches accessibles.</footer></section></div>';
  root.querySelector("#v-tech-close").onclick=()=>root.remove();
  root.querySelectorAll(".v-tech-research").forEach(btn=>btn.onclick=()=>start(btn.dataset.tech));
 }
 function start(k){
  if(active||!defs[k])return;
  const d=defs[k],lv=level(k),cost=costFor(lv);
  if(lv>=5||!built(d.building)||hall()<Math.min(5,lv+1))return;
  if(O.resources.food<cost.food||O.resources.wood<cost.wood||O.resources.gold<cost.gold){Ge("Ressources insuffisantes pour cette recherche.","warn");return}
  O.resources.food-=cost.food;O.resources.wood-=cost.wood;O.resources.gold-=cost.gold;
  active={kind:k};remaining=durationFor(lv);save();
  Ge("🔬 Recherche lancée : "+d.name+" niveau "+(lv+1)+".","good");render();
  timer=setInterval(()=>{
   remaining--;save();
   const label=document.getElementById("v-tech-countdown");if(label)label.textContent=Math.ceil(remaining/60)+" min restantes";
   if(remaining<=0){clearInterval(timer);timer=null;levels[k]=lv+1;active=null;remaining=0;save();refreshArmies();Ge("✨ Technologie maîtrisée : "+d.name+" niveau "+levels[k]+" ! Vos armées sont renforcées.","good");render();yi();lr()}
  },1000);
 }
 function open(){
  let root=document.getElementById("valdris-tech-modal");if(!root){root=document.createElement("div");root.id="valdris-tech-modal";document.body.appendChild(root)}
  render();
 }
 const style=document.createElement("style");style.textContent="#valdris-tech-button{position:fixed;z-index:8500;left:16px;bottom:18px;border:1px solid #e3c16e;border-radius:12px;padding:11px 15px;background:linear-gradient(145deg,#263f5b,#111d30);color:#ffe7a4;font-weight:900;box-shadow:0 5px 18px #0009}#valdris-tech-modal .v-tech-backdrop{position:fixed;inset:0;z-index:9500;background:#050b14d9;display:grid;place-items:center;padding:12px}#valdris-tech-modal .v-tech-window{width:min(920px,96vw);max-height:92dvh;overflow:auto;background:linear-gradient(145deg,#1d3048,#0b1421);color:#edf3fa;border:1px solid #b99550;border-radius:16px;padding:18px;box-shadow:0 22px 80px #000d}#valdris-tech-modal header{display:flex;justify-content:space-between;gap:12px;align-items:flex-start}#valdris-tech-modal h2{margin:0;color:#ffdf91}#valdris-tech-modal header p,#valdris-tech-modal footer{color:#afc0d2;font-size:12px;line-height:1.45}#valdris-tech-modal .v-tech-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin:14px 0}#valdris-tech-modal .v-tech-card{padding:12px;border:1px solid #536a84;border-radius:10px;background:linear-gradient(145deg,#263d58,#142237)}#valdris-tech-modal .v-tech-head{display:flex;justify-content:space-between;gap:8px}#valdris-tech-modal .v-tech-level{color:#f4d17c;font-weight:900}#valdris-tech-modal .v-tech-track{height:7px;background:#0a1422;border-radius:8px;overflow:hidden;margin:9px 0}#valdris-tech-modal .v-tech-track i{display:block;height:100%;background:linear-gradient(90deg,#4dbb8b,#e5c16e)}#valdris-tech-modal .v-tech-card p,#valdris-tech-modal .v-tech-card small{display:block;color:#bdcadd;font-size:11px;margin:6px 0}#valdris-tech-modal .v-tech-card .btn{width:100%;font-size:11px;padding:8px}#valdris-tech-modal .v-tech-progress{display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;background:#304b60;padding:10px;border-radius:8px;color:#ffe4a0}#valdris-tech-modal footer{border-top:1px solid #52657a;padding-top:10px}@media(max-width:620px){#valdris-tech-button{left:8px;bottom:8px;padding:8px 10px;font-size:11px}#valdris-tech-modal .v-tech-grid{grid-template-columns:1fr}#valdris-tech-modal .v-tech-window{padding:12px;max-height:90dvh}}";document.head.appendChild(style);
 const button=document.createElement("button");button.id="valdris-tech-button";button.type="button";button.textContent="🔬 Technologies";button.onclick=open;document.body.appendChild(button);
 if(active&&defs[active.kind]){const remainingMs=Number(saved.remainingMs)||durationFor(level(active.kind))*1000;remaining=Math.max(1,Math.ceil(remainingMs/1000));if(remaining){const started=Date.now();timer=setInterval(()=>{remaining--;save();if(remaining<=0){clearInterval(timer);timer=null;levels[active.kind]=level(active.kind)+1;const name=defs[active.kind].name;active=null;remaining=0;save();refreshArmies();Ge("✨ Technologie maîtrisée : "+name+" !","good");yi();lr();if(document.getElementById("valdris-tech-modal"))render()}},1000)}}
 setInterval(()=>{if(!active)refreshArmies()},5000);
 refreshArmies();
})();
