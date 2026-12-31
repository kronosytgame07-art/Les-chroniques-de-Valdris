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

