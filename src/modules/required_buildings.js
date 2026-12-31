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

