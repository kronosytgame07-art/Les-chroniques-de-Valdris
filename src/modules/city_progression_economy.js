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
  pv.prototype.setVillageMode=function(v,cb){oldMode.call(this,v,cb);this.buildings.forEach(b=>{if(b.obj)b.obj.visible=!!v});[this.floorMesh,this.gridPlane,this.gridLines,this.wallGroup].forEach(o=>{if(o)o.visible=!!v})};
  const oldInit=Sv;Sv=function(){oldInit();Ee.wallLevel=1;Ee.rebuildWalls();Ee.setVillageMode(false)};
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

