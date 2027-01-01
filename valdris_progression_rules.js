/* VALDRIS PROGRESSION RULES: building limits, tech gates, reserve and creature wounds */
(()=>{try{
 const hall=()=>Ee&&Ee.citadel?Number(Ee.citadel.lvl)||1:1;
 const caps={farm:3,windmill:3,market:2,hospital:2};
 const unlockFallback={barracks:1,farm:1,windmill:1,archery:2,stables:2,hospital:3,blacksmith:3,market:3,crossbow_range:4,mage_tower:4,siege_workshop:4,academy:5};
 const requiredLevel=def=>Number(def.unlockLevel)||unlockFallback[def.type]||2;
 const limitFor=type=>{const level=hall();if(type==="farm"||type==="windmill")return Math.min(caps[type],1+Math.floor((level-1)/2));if(type==="market")return level>=4?2:1;if(type==="hospital")return level>=5?2:1;return 1};
 const oldPlacement=pv.prototype.startBuildPlacement;
 pv.prototype.startBuildPlacement=function(type){
  const def=El[type];if(!def)return oldPlacement.call(this,type);
  const required=requiredLevel(def),count=this.buildings.filter(b=>b.type===type).length,limit=limitFor(type);
  if(required>hall()){Ge("🔒 "+def.name+" se débloque à l’hôtel de ville niveau "+required+".","warn");return null}
  if(count>=limit){Ge("Limite atteinte : "+def.name+" ("+count+"/"+limit+"). Améliorez l’hôtel de ville pour débloquer de nouveaux exemplaires.","warn");return null}
  return oldPlacement.call(this,type);
 };
 const oldSpawn=pv.prototype._spawnBuildingAtCell;
 pv.prototype._spawnBuildingAtCell=function(def,col,row){
  if(def&&def.type!=="citadel"){
   const required=requiredLevel(def),count=this.buildings.filter(b=>b.type===def.type).length,limit=limitFor(def.type);
   if(required>hall()||count>=limit){Ge("Construction refusée : prérequis HDV ou limite d’exemplaires atteinte.","warn");return null}
  }
  return oldSpawn.call(this,def,col,row);
 };
 const techReq={foodTech:1,woodTech:1,goldTech:2,harvestTech:2,buildTech:2,infantry:1,archers:2,cavalry:2,spearmen:3,crossbowmen:4,mages:4};
 const techNames={foodTech:"Économie",woodTech:"Économie",goldTech:"Commerce",harvestTech:"Ressources",buildTech:"Construction",infantry:"Infanterie",archers:"Tir à distance",cavalry:"Cavalerie",spearmen:"Défense",crossbowmen:"Arsenal",mages:"Arcanes"};
 const gateTech=()=>{
  document.querySelectorAll("#valdris-tech-modal [data-tech]").forEach(btn=>{
   const key=btn.dataset.tech,need=techReq[key]||1,card=btn.closest(".v-tech-card");
   if(card){
    let tag=card.querySelector(".v-tech-branch");
    if(!tag){tag=document.createElement("small");tag.className="v-tech-branch";tag.style.cssText="display:inline-block;margin:4px 0;padding:3px 7px;border-radius:6px;background:#24374b;color:#e5ca8a;font-weight:800";card.querySelector(".v-tech-head")?.appendChild(tag)}
    const label="Arbre · "+(techNames[key]||"Spécialisation")+" · HDV "+need+(hall()<need?" · VERROUILLÉ":"");
    if(tag.textContent!==label)tag.textContent=label;
   }
  });
 };
 document.addEventListener("click",event=>{
  const btn=event.target?.closest?.("#valdris-tech-modal [data-tech]");
  if(btn&&hall()<(techReq[btn.dataset.tech]||1)){event.preventDefault();event.stopImmediatePropagation();Ge("🔒 Cette technologie nécessite l’hôtel de ville niveau "+techReq[btn.dataset.tech]+".","warn")}
 },true);
 gateTech();setInterval(gateTech,1200);
 const oldDamage=Ui.prototype.takeDamage;
 Ui.prototype.takeDamage=function(amount,attacker,manager){
  const creature=attacker&&(attacker.isBoss||attacker.isMammoth||attacker.isTimedValdrisEvent||["event","creature","horde","monster","barbarians","neutral"].includes(attacker.faction));
  if(this.faction!=="player"||!creature)return oldDamage.call(this,amount,attacker,manager);
  const before=this.troops,nonlethal=Math.min(Math.max(0,amount),Math.max(0,before-1));
  const result=oldDamage.call(this,nonlethal,attacker,manager),lost=Math.max(0,before-this.troops);
  if(lost){this.wounded=(this.wounded||0)+lost;this.tag?.querySelector(".ab-count")?.setAttribute("title","Blessés à soigner : "+this.wounded.toLocaleString("fr-FR"));this.tag?.classList.add("army-wounded")}
  return result;
 };
 const oldHeal=Ui.prototype.healTroops;
 Ui.prototype.healTroops=function(amount){
  const before=this.troops,result=oldHeal.call(this,amount),healed=Math.max(0,this.troops-before);
  this.wounded=Math.max(0,(this.wounded||0)-healed);
  if(!this.wounded)this.tag?.classList.remove("army-wounded");
  return result;
 };
 const style=document.createElement("style");
 style.textContent=".army-wounded .ab-count:after{content:' · blessés';font-size:9px;color:#e8a56d}.v-tech-branch{letter-spacing:.2px}";
 document.head.appendChild(style);
 document.addEventListener("click",event=>{
  if(event.target?.id!=="v-army-create")return;
  const building=O?.selectedBuilding||Ee?.buildings?.find(item=>["barracks","archery","stables","blacksmith","crossbow_range","mage_tower"].includes(item.type));
  if(!building?.modelGroup)return;
  building.modelGroup.scale.setScalar(1.06);let pulse=0;
  const timer=setInterval(()=>{
   if(!building.modelGroup?.parent||pulse++>12){clearInterval(timer);if(building.modelGroup)building.modelGroup.scale.set(1,1,1);return}
   const scale=1+Math.sin(pulse*.8)*.055;building.modelGroup.scale.set(scale,scale,scale);
  },160);
 },true);
 const oldBuildingSelect=ki;
 ki=function(building){
  oldBuildingSelect(building);
  const military=["barracks","archery","stables","blacksmith","crossbow_range","mage_tower"];
  const anchor=document.getElementById("vact-upgrade");
  if(!anchor)return;
  let train=document.getElementById("vact-train-army");
  if(!train){train=document.createElement("button");train.id="vact-train-army";train.className=anchor.className;train.style.marginTop="6px";train.style.width="100%";anchor.insertAdjacentElement("afterend",train)}
  train.textContent="⚔ Former des troupes";
  train.hidden=!military.includes(building.type);
  train.onclick=()=>{if(typeof window.valdrisOpenFormation==="function")window.valdrisOpenFormation(building.x,building.z);else Ge("Le centre de formation n’est pas encore prêt.","warn")};
 };
 window.ValdrisProgressionRules={buildingCaps:caps,technologyRequirements:techReq,reserveKey:"valdris-military-reserve-v1"};
}catch(error){console.error("Valdris progression rules",error)}})();
