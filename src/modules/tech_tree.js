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

