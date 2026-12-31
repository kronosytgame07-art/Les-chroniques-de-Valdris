from pathlib import Path
import re
import json

path = Path("chroniques_de_valdris_3d.html")
html = path.read_text(encoding="utf-8")
original = html

def replace_once(old, new, label):
    global html
    count = html.count(old)
    if count == 0 and html.count(new) >= 1:
        return
    if count != 1:
        raise SystemExit(f"{label}: occurrence attendue 1, trouvée {count}")
    html = html.replace(old, new, 1)

# Dispose the cloned geometry/materials used by the placement preview.
replace_once(
    'this.scene.remove(this.placement.ghostGroup),this.placement=null',
    'this.scene.remove(this.placement.ghostGroup),this.placement.ghostGroup.traverse(e=>{if(e.geometry)e.geometry.dispose();if(e.material)(Array.isArray(e.material)?e.material:[e.material]).forEach(t=>t&&t.dispose&&t.dispose())}),this.placement=null',
    "placement ghost disposal"
)

# Ambush raiders must never enter the normal defeated-army respawn queue.
replace_once(
    'this.respawnTimer=this.isBoss?35:this.faction==="player"?12:24',
    'this.respawnTimer=this.isCaravanRaider?Infinity:this.isBoss?35:this.faction==="player"?12:24',
    "ambush respawn"
)

replace_once('[X:-2, Z:-26]', '[X:-14, Z:-28]', "mammoth coordinates")

replace_once(
    '_cleanupCaravan(){if(!this.caravan)return;const e=this.caravan;e.active=!1,this.scene.remove(e.rig.group),this.scene.remove(e.ring),this.scene.remove(e.routeLine),e.tag.remove(),this.caravan=null}',
    '_cleanupCaravan(){if(!this.caravan)return;const e=this.caravan;e.active=!1,this.scene.remove(e.rig.group),this.scene.remove(e.ring),this.scene.remove(e.routeLine),e.tag&&e.tag.remove&&e.tag.remove(),(e.ambushers||[]).forEach(t=>{t.alive=!1,t.respawnTimer=Infinity,t.attackTarget=null,t.moveTarget=null,t.gatherTarget=null,t.marchLine&&t.marchLine.group&&this.scene.remove(t.marchLine.group),t.rig&&t.rig.group&&this.scene.remove(t.rig.group),t.ring&&this.scene.remove(t.ring),t.tag&&t.tag.remove&&t.tag.remove()}),this.enemyArmies=this.enemyArmies.filter(t=>!(e.ambushers||[]).includes(t)),this.allArmies=this.allArmies.filter(t=>!(e.ambushers||[]).includes(t)),this.caravan=null}',
    "ambush cleanup"
)



# Eight-times larger overworld, with traversable land separated from water.
# Keep the enlarged terrain and existing river/lake collision mask idempotent.
replace_once('const yn=160,ja=yn/2;', 'const yn=1280,ja=yn/2;', "eight-times overworld width and depth")
replace_once('const u=72,d=new Zn(yn,yn,u,u);', 'const u=288,d=new Zn(yn,yn,u,u);', "expanded terrain tessellation")
replace_once('l>62&&(a+=Math.pow((l-62)/14,1.75)*9.5)', 'l>570&&(a+=Math.pow((l-570)/95,1.75)*18)', "distant mountain boundary")
replace_once('this.moveTarget=new I(ct.clamp(e,-68,68),Ut(e,t),ct.clamp(t,-68,68)),this.state="marching"', 'this.moveTarget=new I(ct.clamp(e,-608,608),Ut(e,t),ct.clamp(t,-608,608)),this.state="marching"', "full-map movement orders")
replace_once('this.pos.x=ct.clamp(this.pos.x+A/R*T,-68,68),this.pos.z=ct.clamp(this.pos.z+w/R*T,-68,68),u=!0', 'const nx=ct.clamp(this.pos.x+A/R*T,-608,608),nz=ct.clamp(this.pos.z+w/R*T,-608,608);if(!valdrisIsWater(nx,nz))this.pos.x=nx,this.pos.z=nz,u=!0;else{this.moveTarget=null;this.state="idle";this.marchLine.hide()}', "armies stop at riverbanks and lakes")
replace_once(
'const duration=Math.min(480,Math.max(90,Math.round(90+(c.food+c.wood+c.gold)/20)));',
'const buildBonus=1+(()=>{try{return Math.min(5,Math.max(0,Number(JSON.parse(localStorage.getItem("valdris-unit-technologies-v1")||"{}").levels?.buildTech)||0))}catch(e){return 0}})()*.12;const duration=Math.max(45,Math.round(Math.min(480,Math.max(90,Math.round(90+(c.food+c.wood+c.gold)/20)))/buildBonus));',
"apply engineering research to upgrade time"
)
replace_once(
'const rates={food:.035+farms*.085,wood:.018+woodworks*.075,gold:.008+mines*.045,mana:.004+arcane*.025};',
'const tech=k=>1+(()=>{try{return Math.min(5,Math.max(0,Number(JSON.parse(localStorage.getItem("valdris-unit-technologies-v1")||"{}").levels?.[k])||0))}catch(e){return 0}})()*.12;const rates={food:(.035+farms*.085)*tech("foodTech"),wood:(.018+woodworks*.075)*tech("woodTech"),gold:(.008+mines*.045)*tech("goldTech"),mana:.004+arcane*.025};',
"apply economic research to passive production"
)
old_harvest="amount*(O.sanctuaryOwner===\"player\"?1.2:1)"
new_harvest="amount*(O.sanctuaryOwner===\"player\"?1.2:1)*(1+(()=>{try{return Math.min(5,Math.max(0,Number(JSON.parse(localStorage.getItem(\"valdris-unit-technologies-v1\")||\"{}\").levels?.harvestTech)||0))}catch(e){return 0}})()*.12)"
if html.count(old_harvest)==0 and html.count(new_harvest)==0: raise SystemExit("Harvest multiplier insertion point missing")
html=html.replace(old_harvest,new_harvest)
# Mountain chains and a lake basin on the enlarged continent.
replace_once(
'let a=Math.sin(s*.045)*Math.cos(e*.045)*1.15+Math.sin((s+e)*.025)*.65;const o=Math.abs(s-Ni(e));',
'let a=Math.sin(s*.045)*Math.cos(e*.045)*1.15+Math.sin((s+e)*.025)*.65;const ridge=Math.pow(Math.max(0,Math.sin(s*.013+Math.sin(e*.008)*2)*Math.cos(e*.011)),2)*13;a+=ridge;const lake=Math.hypot(s-210,e+250);if(lake<39)a-=Math.pow(1-lake/39,1.7)*5.5;const o=Math.abs(s-Ni(e));',
"add mountain ranges and lake basin"
)
# Add roaming mammoth herds, behemoths and a barbarian horde across the full map.
old_roaming="  const oldEventsPanel=ad;"
new_roaming="  const valdrisWildlifeGroups_2026=[];let valdrisWildlifeIndex_2026=0;function spawnRoamingGroup(kind,index){const mammoth=kind===\"mammoth\",boss=kind===\"behemoth\",x=-500+(index*197%1000),z=-480+(index*311%960);if(valdrisIsWater(x,z))return;const army=new Ui(wn,Ht,Di,{id:\"valdris_roamer_\"+index,name:mammoth?\"Harde de Mammouths \"+(index+1):boss?\"Béhémoth Errant \"+(index+1):\"Horde des Confins \"+(index+1),commanderName:mammoth?\"Ancien Mammouth\":boss?\"Titan des Terres\":\"Chef de Horde\",faction:\"wildlife\",unitType:mammoth?\"mammoth\":boss?\"boss\":\"barbarians\",badge:mammoth?\"🐘\":boss?\"🦖\":\"☠\",color:mammoth?0x72b8c8:boss?0x8c65ad:0xb94a43,hex:mammoth?\"#72b8c8\":boss?\"#8c65ad\":\"#b94a43\",tintHex:mammoth?0x72b8c8:boss?0x8c65ad:0xb94a43,cmdModel:mammoth?\"event_mammoth\":boss?\"Dragon\":\"hero_malakor\",maxTroops:mammoth?5200:boss?7800:6400,atkPerSec:mammoth?420:boss?980:520,range:mammoth?5:boss?12:3.5,speed:mammoth?4.1:boss?5.8:5.4,x,z});army.isRoamingWildlife=true;valdrisWildlifeGroups_2026.push(army);Oi.push(army);cn.push(army);return army}for(let i=0;i<15;i++)spawnRoamingGroup(i<6?\"mammoth\":i<10?\"behemoth\":\"horde\",i);setInterval(()=>{valdrisWildlifeGroups_2026.forEach(army=>{if(!army.alive||army.state===\"defeated\")return;if(!army.moveTarget&&!army.attackTarget){let x=-520+Math.random()*1040,z=-520+Math.random()*1040,tries=0;while(valdrisIsWater(x,z)&&tries++<12){x=-520+Math.random()*1040;z=-520+Math.random()*1040}army.orderMove(x,z)}})},18000);\n  const oldEventsPanel=ad;"
old_roam_count='for(let i=0;i<7;i++)spawnRoamingGroup(i<3?';new_roam_count='for(let i=0;i<15;i++)spawnRoamingGroup(i<6?';
if "valdrisWildlifeGroups_2026" not in html:
    if html.count(old_roaming)==0: raise SystemExit("Wildlife insertion point missing")
    html=html.replace(old_roaming,new_roaming,1)
if old_roam_count in html: html=html.replace(old_roam_count,new_roam_count,1)
elif new_roam_count not in html: raise SystemExit("Roaming group count anchor missing")
old_behemoth='i<5?"behemoth"';new_behemoth='i<10?"behemoth"'
if old_behemoth in html: html=html.replace(old_behemoth,new_behemoth,1)
elif new_behemoth not in html: raise SystemExit("Roaming behemoth anchor missing")


# Rival lords must begin from the same empty town-hall state and resource stock as the player.
aiSpawnPattern = r'const e=O\.aiLords\.rival1,t=new Ui\(wn,Ht,Di,\{id:"ai_malakor_1".*?Oi\.push\(i\),cn\.push\(i\),';
aiSpawnReplacement = 'const e=O.aiLords.rival1,n=O.aiLords.rival2;';
html, aiSpawnCount = re.subn(aiSpawnPattern, aiSpawnReplacement, html, count=1, flags=re.S)
if aiSpawnCount != 1 and aiSpawnReplacement not in html: raise SystemExit("Could not equalize rival starting armies")
replace_once('power:14800,home:{x:40,z:30}', 'power:0,resources:{food:550,wood:550,gold:400},home:{x:40,z:30}', "Malakor equal starting stock")
replace_once('power:13900,home:{x:-38,z:-34}', 'power:0,resources:{food:550,wood:550,gold:400},home:{x:-38,z:-34}', "Morwenna equal starting stock")
replace_once('R("bld_barracks",44,24,5.6,{tintMainHex:x,rotY:-1.1,castShadow:!1}),R("bld_tower",34,24,6.6,{tintMainHex:x,castShadow:!1}),R("bld_house",45,35,4.2,{tintMainHex:x,rotY:2.2,castShadow:!1});', ';', "remove Malakor's prebuilt military and economy")
replace_once('R("bld_archery",-33,-28,5.6,{tintMainHex:T,rotY:.6,castShadow:!1}),R("bld_tower",-44,-28,6.6,{tintMainHex:T,castShadow:!1}),R("bld_windmill",-44,-39,6.8,{tintMainHex:T,castShadow:!1});', ';', "remove Morwenna's prebuilt military and economy")
ai_scheduler_old="Ne.spawnMammothHunt(!1)}function pt(s)"
ai_scheduler_new="Ne.spawnMammothHunt(!1);const rivalStarts=[e,n].map(lord=>({lord,resources:{food:550,wood:550,gold:400},buildings:new Set(),buildLeft:0,trainingLeft:0,army:null,order:[\"farm\",\"windmill\",\"barracks\"]}));setInterval(()=>{rivalStarts.forEach(st=>{const r=st.resources,b=st.buildings;r.food+=.035+(b.has(\"farm\")?.085:0);r.wood+=.018+(b.has(\"windmill\")?.075:0);r.gold+=.008+(b.has(\"market\")?.045:0);if(st.buildLeft>0){st.buildLeft--;if(st.buildLeft===0&&st.building){b.add(st.building);st.building=null}return}if(st.trainingLeft>0){st.trainingLeft--;if(st.trainingLeft===0&&!st.army){const l=st.lord,army=new Ui(wn,Ht,Di,{id:\"ai_\"+l.id+\"_first_army\",name:\"[\"+l.tag.replace(/[\\\\[\\\\]]/g,\"\")+\"] Garnison de départ\",commanderName:l.name,faction:l.id,lordId:l.id,unitType:l.id===\"rival1\"?\"infantry\":\"mages\",badge:\"⚔\",cmdModel:l.id===\"rival1\"?\"hero_malakor\":\"hero_morwenna\",color:l.color,hex:l.hex,tintHex:l.color,maxTroops:1200,atkPerSec:180,range:l.id===\"rival1\"?3.2:10,speed:6.5,x:l.spawn.x,z:l.spawn.z});st.army=army;Oi.push(army);cn.push(army)}return}if(st.order.length){const type=st.order[0],spec=El[type],cost=spec&&spec.cost;if(cost&&r.food>=cost.food&&r.wood>=cost.wood&&r.gold>=cost.gold){r.food-=cost.food;r.wood-=cost.wood;r.gold-=cost.gold;st.order.shift();st.building=type;st.buildLeft=45}return}if(!st.army&&b.has(\"barracks\")&&r.food>=220&&r.wood>=180&&r.gold>=100){r.food-=220;r.wood-=180;r.gold-=100;st.trainingLeft=60}})},1000)}function pt(s)"
if ai_scheduler_old in html: html=html.replace(ai_scheduler_old,ai_scheduler_new,1)
elif "const rivalStarts=[e,n]" not in html: raise SystemExit("AI scheduler insertion point missing")


# Waterways are impassable except at the two existing stone bridges.
replace_once('return river<5.8||lake<31}', 'const bridge=(Math.abs(e-12)<2.35||Math.abs(e+12)<2.35)&&Math.abs(s-Ni(e))<7.25;return river<5.8&&!bridge||lake<31}', "allow safe river crossings only on bridges")

mobile_css = "\n@media(max-width:760px){.hud-top{top:max(5px,env(safe-area-inset-top));left:5px;right:5px;gap:4px;align-items:flex-start}.lord-badge{padding:4px 6px;min-width:34px;min-height:34px;justify-content:center}.lord-meta{display:none}.avatar-emblem{width:26px;height:26px;font-size:13px}.res-bar{gap:3px;padding:5px 6px;border-radius:12px;flex:1;min-width:0;justify-content:space-around}.res-pill{gap:3px;font-size:10px;padding:0}.res-pill small{display:none}.dot{width:6px;height:6px}.top-actions{gap:3px}.hud-btn{width:32px;height:32px;padding:0;justify-content:center;border-radius:8px;font-size:14px}.cmd-badge{position:absolute;top:-5px;right:-5px;min-width:13px;height:13px;font-size:8px;padding:0 3px}.left-stack{top:48px;left:5px;width:min(210px,55vw);gap:4px}.tutorial-card{padding:6px 8px}.tutorial-card .tut-text,.tutorial-card .tut-desc{font-size:10px}}\n"
if mobile_css.strip() not in html:
    idx = html.rfind('</style>')
    if idx < 0: raise SystemExit("style closing tag missing for mobile HUD")
    html = html[:idx] + mobile_css + html[idx:]

# Further reduce mobile overlay footprint while keeping tutorial actions available.
map_css = "\n@media(max-width:760px){.left-stack{width:min(190px,45vw)}.tutorial-card .tut-speaker{display:none}.tutorial-card .tut-text{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}.legion-panel{max-height:30vh;overflow-y:auto}}\n"
if map_css.strip() not in html:
    idx = html.rfind("</style>")
    if idx < 0: raise SystemExit("style closing tag missing for map layout")
    html = html[:idx] + map_css + html[idx:]

# Next safe gameplay/mobile fixes.
replace_once('touchez une dalle lumineuse « + » (ou le bouton « Construire »)','touchez une case vide de la grille 8×8 (ou le bouton « Construire »)',"tutorial grid instruction")
replace_once('window.addEventListener("pointerup",s=>{if(Ss){Ss=!1;return}if(!Z.dragging)return;const e=Z.dragMoved;Z.dragging=!1,!(e||s.button===2||!Ln)&&ud(s.clientX,s.clientY)});Cs.addEventListener("touchstart"',
'window.addEventListener("pointerup",s=>{if(Ss){Ss=!1;return}if(!Z.dragging)return;const e=Z.dragMoved;Z.dragging=!1,!(e||s.button===2||!Ln)&&ud(s.clientX,s.clientY)});window.addEventListener("pointercancel",()=>{Z.dragging=!1,Ss=!1,Z.pinchDist=0});Cs.addEventListener("touchcancel",()=>{Z.dragging=!1,Ss=!1,Z.pinchDist=0},{passive:!0});Cs.addEventListener("touchstart"', "touch cancellation")
replace_once('i.shadow.mapSize.set(512,512)','i.shadow.mapSize.set(1024,1024)',"shadow map resolution")
replace_once('ei.shadowMap.type=el;','ei.shadowMap.type=_d;',"soft shadow filtering")
replace_once('Ee.update(Cn,O.time)','Ee.update(Cn,O.time,i)',"building update delta")
replace_once('update(e){const t=window.innerWidth,n=window.innerHeight;this.buildings.forEach','update(e,elapsed=0,delta=0){const t=window.innerWidth,n=window.innerHeight;this.buildings.forEach',"building update signature")

# Do not close the WebAudio context immediately after starting the prologue transition tone.
replace_once(
    'tone(660,.16);if(audio&&audio.state==="running")audio.close().catch(()=>{});Ge(',
    'tone(660,.16);Ge(',
    "prologue transition audio"
)

# The comic prologue and its styles already exist in the source; preserve them unchanged.

# Put the mobile chat trigger directly below the Events action; keep the drawer on the upper-right edge.
if 'id="chat-edge-toggle"' not in html:
    replace_once(
        '<button class="hud-btn panel event-glow" id="btn-events" title="Événements" aria-label="Événements">⚑<span class="notif-dot"></span></button>',
        '<button class="hud-btn panel event-glow" id="btn-events" title="Événements" aria-label="Événements">⚑<span class="notif-dot"></span></button><button class="chat-edge-toggle" id="chat-edge-toggle" type="button" aria-label="Ouvrir le chat" title="Ouvrir le chat">⌄</button>',
        "move chat trigger below events"
    )
replace_once(
    '<button class="chat-edge-toggle" id="chat-edge-toggle" type="button" aria-label="Ouvrir le chat" title="Ouvrir le chat">›</button>',
    '',
    "remove chat trigger from bottom dock"
)
old_chat_handlers = 'document.getElementById("chat-edge-toggle").onclick=()=>{const w=document.getElementById("chat-widget"),opening=!w.classList.contains("chat-drawer-open");w.classList.toggle("chat-drawer-open",opening);document.getElementById("chat-edge-toggle").textContent=opening?"‹":"›";document.getElementById("chat-edge-toggle").setAttribute("aria-label",opening?"Fermer le chat":"Ouvrir le chat");if(opening){O.chat.collapsed=!1;O.chat.unread=0;or()}};document.getElementById("chat-edge-toggle").onclick=()=>{const w=document.getElementById("chat-widget"),opening=!w.classList.contains("chat-drawer-open");w.classList.toggle("chat-drawer-open",opening);document.getElementById("chat-edge-toggle").textContent=opening?"‹":"›";document.getElementById("chat-edge-toggle").setAttribute("aria-label",opening?"Fermer le chat":"Ouvrir le chat");if(opening){O.chat.collapsed=!1;O.chat.unread=0}else{O.chat.collapsed=!0}or()};'
new_chat_handler = 'document.getElementById("chat-edge-toggle").onclick=()=>{const w=document.getElementById("chat-widget"),b=document.getElementById("chat-edge-toggle"),opening=!w.classList.contains("chat-drawer-open");w.classList.toggle("chat-drawer-open",opening);b.textContent=opening?"⌃":"⌄";b.setAttribute("aria-label",opening?"Fermer le chat":"Ouvrir le chat");b.title=opening?"Fermer le chat":"Ouvrir le chat";O.chat.collapsed=!opening;if(opening)O.chat.unread=0;or()};'
if old_chat_handlers in html:
    html = html.replace(old_chat_handlers, new_chat_handler, 1)
elif new_chat_handler not in html:
    raise SystemExit("chat toggle handler not found")
chat_top_right_css = '''
/* Keep the chat launcher below Events and the drawer clear of the build controls. */
@media(max-width:760px){
  .chat-edge-toggle{display:flex;position:fixed;top:44px;right:70px;z-index:45;width:32px;height:32px;padding:0;align-items:center;justify-content:center;border:1px solid var(--gold-bright);border-radius:8px;background:linear-gradient(180deg,#ebd07f,#b98f35);color:#161004;font-size:20px;font-weight:900;line-height:1;box-shadow:0 3px 12px #0008;cursor:pointer}
  .chat-widget{display:flex;position:fixed;top:84px;right:5px;left:auto;bottom:auto;z-index:44;width:min(280px,82vw);max-width:82vw;overflow:hidden;border-radius:12px;transform:translateX(calc(100% + 12px));transition:transform .24s ease;box-shadow:0 8px 26px #000000a8;max-height:calc(100dvh - 110px)}
  .chat-widget.chat-drawer-open{transform:translateX(0)}
  .chat-widget .chat-header,.chat-widget .chat-preview,.chat-widget .chat-body,.chat-widget .chat-quick,.chat-widget .chat-input-row{background-color:#101a29}
  .chat-widget .chat-body{height:clamp(100px,22vh,170px);min-height:90px}
}
@media(min-width:761px){.chat-edge-toggle{display:none}}
'''
if chat_top_right_css.strip() not in html:
    idx = html.rfind('</style>')
    if idx < 0: raise SystemExit("style closing tag missing for chat positioning")
    html = html[:idx] + chat_top_right_css + html[idx:]

# Collapse any legacy duplicate click bindings to one authoritative drawer handler.
dedup_handler = 'document.getElementById("chat-edge-toggle").onclick=()=>{const w=document.getElementById("chat-widget"),b=document.getElementById("chat-edge-toggle"),opening=!w.classList.contains("chat-drawer-open");w.classList.toggle("chat-drawer-open",opening);b.textContent=opening?"⌃":"⌄";b.setAttribute("aria-label",opening?"Fermer le chat":"Ouvrir le chat");b.title=opening?"Fermer le chat":"Ouvrir le chat";O.chat.collapsed=!opening;if(opening)O.chat.unread=0;or()};'
html, handler_count = re.subn(r'document.getElementById\("chat-edge-toggle"\)\.onclick=.*?;document.getElementById\("chat-header"\)\.onclick=', dedup_handler + 'document.getElementById("chat-header").onclick=', html, count=1)
if handler_count != 1 and html.count('document.getElementById("chat-edge-toggle").onclick=') != 1:
    raise SystemExit("Impossible de normaliser le gestionnaire du chat")


# The game is landscape-only: tune the actual phone landscape viewport (wide + short),
# not portrait-width media queries. Keep the chat drawer in the upper-right, away from Build.
landscape_css = '''
/* Landscape phone/tablet layout: preserve map area and keep Build unobstructed. */
@media (orientation:landscape) and (max-height:600px) and (pointer:coarse) {
  .hud-top{top:max(4px,env(safe-area-inset-top));left:6px;right:6px;gap:5px;align-items:flex-start}
  .res-bar{gap:4px;padding:4px 6px;min-width:0;flex:1}
  .res-pill{font-size:10px;gap:3px}
  .res-pill small{display:none}
  .top-actions{gap:4px}
  .hud-btn{width:30px;height:30px;min-width:30px;padding:0;justify-content:center;border-radius:7px;font-size:13px}
  .chat-edge-toggle{display:flex;position:fixed;top:42px;right:70px;z-index:45;width:30px;height:30px;padding:0;align-items:center;justify-content:center;border:1px solid var(--gold-bright);border-radius:7px;background:linear-gradient(180deg,#ebd07f,#b98f35);color:#161004;font-size:19px;font-weight:900;line-height:1;box-shadow:0 3px 12px #0008;cursor:pointer}
  .chat-widget{display:flex;position:fixed;top:80px;right:6px;left:auto;bottom:auto;z-index:44;width:min(270px,34vw);max-width:34vw;overflow:hidden;border-radius:10px;transform:translateX(calc(100% + 12px));transition:transform .24s ease;box-shadow:0 8px 26px #000000a8;max-height:calc(100dvh - 92px)}
  .chat-widget.chat-drawer-open{transform:translateX(0)}
  .chat-widget .chat-header,.chat-widget .chat-preview,.chat-widget .chat-body,.chat-widget .chat-quick,.chat-widget .chat-input-row{background-color:#101a29}
  .chat-widget .chat-body{height:clamp(76px,24dvh,130px);min-height:70px}
  .left-stack{top:44px;left:6px;width:clamp(145px,22vw,190px);gap:4px}
  .tutorial-card{padding:5px 7px}
  .tutorial-card .tut-text,.tutorial-card .tut-desc{font-size:9.5px;line-height:1.2}
  .right-stack{top:44px;right:6px}
  .village-hud{bottom:max(6px,env(safe-area-inset-bottom));max-width:min(520px,58vw);padding:5px 8px;gap:4px}
  .vh-title{font-size:11px}
  .vh-desc{font-size:9.5px;line-height:1.2}
  .vh-actions{gap:4px}
  .vh-actions .btn{padding:5px 8px;font-size:10.5px}
  .combat-hud{bottom:max(6px,env(safe-area-inset-bottom));padding:5px 8px;gap:6px}
  .toast-container{top:44px}
}
'''
if landscape_css.strip() not in html:
    idx = html.rfind('</style>')
    if idx < 0: raise SystemExit("style closing tag missing for landscape layout")
    html = html[:idx] + landscape_css + html[idx:]



# Enforce a single playable orientation. On portrait screens, block the game and
# offer the browser's native orientation lock where supported; otherwise ask the
# player to rotate the device. CSS alone cannot rotate iOS Safari's viewport.
orientation_markup = '''
<div class="orientation-lock-screen" id="orientation-lock-screen" role="dialog" aria-modal="true" aria-labelledby="orientation-title">
  <div class="orientation-lock-card panel">
    <div class="orientation-device" aria-hidden="true">↻</div>
    <h1 id="orientation-title">VALDRIS SE JOUE EN PAYSAGE</h1>
    <p>Tournez votre téléphone à l’horizontale pour accéder au royaume. Le jeu ne fonctionne pas en mode portrait.</p>
    <button class="btn btn-primary" id="orientation-enable" type="button">Activer le mode paysage</button>
    <small>Si l’écran ne pivote pas, désactivez le verrouillage de rotation de votre appareil.</small>
  </div>
</div>
'''
if 'id="orientation-lock-screen"' not in html:
    replace_once('<body>', '<body>\n  ' + orientation_markup, "landscape orientation gate")

orientation_css = '''
/* VALDRIS: one orientation only. Portrait is a blocking state, never a playable layout. */
.orientation-lock-screen{display:none}
@media (orientation:portrait){
  html,body{width:100%;height:100%;overflow:hidden!important}
  .orientation-lock-screen{position:fixed;inset:0;z-index:100000;display:flex;align-items:center;justify-content:center;padding:22px;background:radial-gradient(ellipse at 50% 35%,#263d5b 0%,#0a111d 72%);color:#f7e7bd;text-align:center}
}
.orientation-lock-card{width:min(440px,92vw);padding:26px 24px;border:1px solid #d5ad5d;border-radius:18px;background:linear-gradient(145deg,#17263a,#0b1421);box-shadow:0 20px 70px #000b}
.orientation-device{font-size:58px;line-height:1;margin-bottom:12px;color:#f7da88;transform:rotate(-45deg)}
.orientation-lock-card h1{margin:0 0 12px;font-size:clamp(18px,4vw,25px);letter-spacing:1px;color:#f7da88}
.orientation-lock-card p{margin:0 auto 18px;max-width:340px;font-size:14px;line-height:1.5;color:#d4deeb}
.orientation-lock-card .btn{min-height:42px;padding:10px 18px;font-size:13px}
.orientation-lock-card small{display:block;margin-top:14px;color:#9eafc3;font-size:11px;line-height:1.4}
/* Full HUD composition for landscape: clear top resource rail, slim side stacks,
   bottom action dock and a minimap that never collides with Build. */
@media (orientation:landscape){
  .hud-top{position:absolute;top:max(7px,env(safe-area-inset-top));left:9px;right:9px;display:grid;grid-template-columns:minmax(118px,190px) minmax(190px,1fr) auto;align-items:center;gap:8px;z-index:24;pointer-events:none}
  .lord-badge{min-width:0;max-width:190px;padding:4px 8px 4px 5px;gap:6px;border-radius:10px}
  .avatar-emblem{width:30px;height:30px;flex:0 0 30px;font-size:16px}
  .lord-meta{min-width:0}
  .lord-name{font-size:11px}
  .lord-power{font-size:9px;white-space:nowrap}
  .res-bar{min-width:0;max-width:600px;width:100%;justify-self:center;display:flex;flex-wrap:nowrap;justify-content:space-evenly;gap:clamp(5px,1vw,12px);padding:5px 10px;border-radius:12px}
  .res-pill{gap:4px;font-size:11px;white-space:nowrap}
  .res-pill small{display:inline;font-size:9px}
  .top-actions{justify-self:end;display:flex;gap:5px}
  .hud-btn{width:34px;height:34px;min-width:34px;padding:0;justify-content:center;border-radius:8px;font-size:15px}
  .left-stack{top:55px;left:9px;width:clamp(170px,21vw,235px);max-height:calc(100dvh - 125px);gap:5px;overflow-y:auto;pointer-events:auto}
  .tutorial-card{padding:7px 9px;border-radius:10px}
  .tutorial-card .tut-head{gap:5px}
  .tutorial-card .tut-speaker{display:none}
  .tutorial-card .tut-title{font-size:11px;margin:2px 0}
  .tutorial-card .tut-text{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;overflow:hidden;font-size:10px;line-height:1.3}
  .tutorial-card .tut-foot{margin-top:5px}
  .tutorial-card .btn{padding:5px 8px;font-size:10px}
  .quest-banner{padding:6px 8px;border-radius:9px}
  .right-stack{top:55px;right:9px;width:clamp(150px,19vw,210px);max-height:calc(100dvh - 170px);gap:5px;overflow-y:auto}
  .legion-panel{width:100%;padding:6px;gap:4px}
  .bottom-left-dock{left:9px;bottom:max(8px,env(safe-area-inset-bottom));gap:7px;align-items:flex-end}
  .village-orb-btn{width:54px;height:54px;border-width:2px}
  .vob-icon{font-size:19px}
  .vob-lbl{font-size:8px}
  .chat-edge-toggle{display:flex;position:fixed;top:48px;right:82px;z-index:46;width:31px;height:29px;padding:0;align-items:center;justify-content:center;border:1px solid var(--gold-bright);border-radius:0 0 8px 8px;background:linear-gradient(180deg,#ebd07f,#b98f35);color:#161004;font-size:19px;font-weight:900;line-height:1;box-shadow:0 3px 12px #0008;cursor:pointer}
  .chat-widget{display:flex;position:fixed;top:82px;right:9px;left:auto;bottom:auto;z-index:45;width:min(290px,32vw);max-width:32vw;max-height:calc(100dvh - 96px);overflow:hidden;border-radius:11px;transform:translateX(calc(100% + 14px));transition:transform .22s ease;box-shadow:0 8px 26px #000000a8}
  .chat-widget.chat-drawer-open{transform:translateX(0)}
  .chat-widget .chat-body{height:clamp(72px,24dvh,145px);min-height:65px}
  .bottom-right-wrap{right:9px;bottom:max(8px,env(safe-area-inset-bottom));z-index:21}
  .minimap-wrap{padding:3px;border-radius:9px;gap:1px}
  #minimap{width:clamp(82px,12vh,112px);height:clamp(82px,12vh,112px)}
  .minimap-foot{font-size:8px}
  .village-hud{bottom:max(8px,env(safe-area-inset-bottom));max-width:min(58vw,650px);padding:6px 9px;gap:6px;border-radius:11px}
  .vh-title{font-size:11px}
  .vh-desc{font-size:9.5px;line-height:1.25}
  .vh-actions{gap:4px;flex-wrap:nowrap}
  .vh-actions .btn{padding:5px 8px;font-size:10px;white-space:nowrap}
  #placement-bar{max-width:min(54vw,590px)}
  .combat-hud{bottom:max(8px,env(safe-area-inset-bottom));max-width:min(60vw,650px);padding:5px 8px;gap:7px;border-radius:11px}
  .vitals-col{width:clamp(100px,14vw,145px)}
  .skill-btn{width:clamp(43px,6vh,56px);height:clamp(39px,6vh,48px);border-radius:8px}
  .sk-key{font-size:13px}
  .sk-name{font-size:8px}
  .zoom-controls{right:9px;top:50%;transform:translateY(-50%);gap:3px;padding:3px}
  .zoom-btn{width:29px;height:29px}
  .toast-container{top:48px;max-width:55vw}
  .modal-card{max-height:90dvh}
}
@media (orientation:landscape) and (max-height:620px) and (pointer:coarse){
  .hud-top{top:max(4px,env(safe-area-inset-top));left:6px;right:6px;grid-template-columns:minmax(104px,145px) minmax(155px,1fr) auto;gap:5px}
  .lord-badge{padding:3px 5px}
  .avatar-emblem{width:26px;height:26px;flex-basis:26px;font-size:14px}
  .lord-name{font-size:10px}
  .lord-power{font-size:8px}
  .res-bar{gap:5px;padding:4px 6px}
  .res-pill{font-size:9px;gap:3px}
  .res-pill small{display:none}
  .hud-btn{width:29px;height:29px;min-width:29px;font-size:13px}
  .top-actions{gap:3px}
  .left-stack{top:43px;left:6px;width:clamp(145px,20vw,185px);max-height:calc(100dvh - 98px);gap:3px}
  .tutorial-card{padding:5px 7px}
  .tutorial-card .tut-title{font-size:10px}
  .tutorial-card .tut-text{-webkit-line-clamp:2;font-size:9px}
  .tutorial-card .btn{padding:4px 6px;font-size:9px}
  .right-stack{top:43px;right:6px;width:clamp(130px,17vw,170px);max-height:calc(100dvh - 130px)}
  .legion-panel{padding:4px;gap:3px}
  .bottom-left-dock{left:6px;bottom:5px}
  .village-orb-btn{width:45px;height:45px}
  .vob-icon{font-size:16px}
  .vob-lbl{font-size:7px}
  .chat-edge-toggle{top:39px;right:66px;width:28px;height:26px;font-size:17px}
  .chat-widget{top:70px;right:6px;width:min(245px,31vw);max-width:31vw;max-height:calc(100dvh - 78px)}
  .chat-widget .chat-body{height:clamp(58px,22dvh,105px);min-height:52px}
  .bottom-right-wrap{right:6px;bottom:5px}
  #minimap{width:clamp(68px,11vh,90px);height:clamp(68px,11vh,90px)}
  .minimap-foot{font-size:7px}
  .village-hud{bottom:5px;max-width:min(61vw,520px);padding:4px 6px;gap:4px}
  .vh-title{font-size:9.5px}
  .vh-desc{font-size:8px}
  .vh-actions{gap:3px}
  .vh-actions .btn{padding:4px 6px;font-size:9px}
  .combat-hud{bottom:5px;max-width:min(63vw,540px);padding:4px 6px;gap:5px}
  .vitals-col{width:95px;gap:2px}
  .sel-title{font-size:9px}
  .vital-row{font-size:8px}
  .skill-btn{width:42px;height:36px}
  .sk-key{font-size:11px}
  .sk-name{font-size:7px}
  .zoom-controls{right:6px}
  .zoom-btn{width:25px;height:25px}
  .toast-container{top:40px}
}
'''
if orientation_css.strip() not in html:
    idx = html.rfind('</style>')
    if idx < 0: raise SystemExit("style closing tag missing for landscape HUD")
    html = html[:idx] + orientation_css + html[idx:]

orientation_js = '''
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
'''
if "VALDRIS LANDSCAPE-ONLY ORIENTATION GATE" not in html:
    script_end = html.rfind('</script>')
    if script_end < 0: raise SystemExit("application script closing tag missing")
    html = html[:script_end] + orientation_js + html[script_end:]


# Expand the town grid, add a dedicated wall control and load the progression layer after the game script.
replace_once(
    'const Za=2454744,di={x:-34,z:32},nn=8,sn=8,Et=3,zs=di.x-nn*Et/2,Hs=di.z-sn*Et/2,El={',
    'const Za=2454744,di={x:-34,z:32},Et=3;let nn=8,sn=8,zs=di.x-nn*Et/2,Hs=di.z-sn*Et/2;const El={',
    "expandable village grid constants"
)
replace_once('new Zn(25.5,25.5)','new Zn(nn*Et+1.5,sn*Et+1.5)',"dynamic village ground size")
replace_once('t.receiveShadow=!0,this.scene.add(t);const n=fv()','t.receiveShadow=!0,this.scene.add(t),this.floorMesh=t;const n=fv()',"retain village ground mesh")
if 'id="vact-wall"' not in html:
    replace_once('<button class="btn btn-success" id="vact-upgrade">⬆ Améliorer</button>','<button class="btn btn-success" id="vact-upgrade">⬆ Améliorer</button><button class="btn btn-ghost" id="vact-wall">🧱 Remparts</button>',"add wall upgrade action")
progression_css = """
#vact-wall{border-color:#9cabbc;background:linear-gradient(180deg,#394b60,#1b2a3c);color:#e8edf5}
@media(orientation:landscape){#vact-wall{white-space:nowrap}}
"""
if progression_css.strip() not in html:
    idx=html.rfind("</style>")
    if idx<0: raise SystemExit("style closing tag missing for progression UI")
    html=html[:idx]+progression_css+html[idx:]

replace_once(
    '38*R*e',
    '1.9*R*e',
    "slow map resource extraction"
)


replace_once(
    'const s=sd("legion_inf");un([s],!1);',
    'rt=[];',
    "remove the automatically pre-formed starter army"
)
replace_once(
    """Ge("Sanctuaire de l'Aube capturé ! (+15% Attaque globale)","good")""",
    """Ge("Sanctuaire de l'Aube capturé ! +15% Attaque, +20% production passive et +20% récolte sur la carte.","good")""",
    "show the sanctuary's actual benefits"
)

gameplay_js = "/* VALDRIS CITY PROGRESSION */\n(()=>{\n  El.archery.unlockLevel=2;El.stables.unlockLevel=2;El.hospital.unlockLevel=3;\n  const add=(k,v)=>{if(!El[k])El[k]=v};\n  add(\"blacksmith\",{type:\"blacksmith\",name:\"Forge des Gardes\",icon:\"⚒️\",wCells:2,dCells:2,maxH:5.8,model:\"bld_barracks\",tint:0x9b6542,unlockLevel:2,desc:\"Débloque les Lanciers et renforce l'infanterie.\",cost:{food:260,wood:300,gold:220},unlocksLegion:\"legion_spe\",bonusType:\"atk\"});\n  add(\"market\",{type:\"market\",name:\"Grand Marché Royal\",icon:\"🏪\",wCells:2,dCells:1,maxH:4.4,model:\"bld_windmill\",tint:0xb98a42,unlockLevel:2,desc:\"Développe le commerce et les revenus du royaume.\",cost:{food:230,wood:260,gold:180},bonusType:\"wood\"});\n  add(\"crossbow_range\",{type:\"crossbow_range\",name:\"Arsenal des Arbalétriers\",icon:\"🎯\",wCells:2,dCells:2,maxH:5.5,model:\"bld_archery\",tint:0x527f9b,unlockLevel:3,desc:\"Débloque les Arbalétriers à longue portée.\",cost:{food:320,wood:340,gold:280},unlocksLegion:\"legion_cross\",bonusType:\"rage\"});\n  add(\"mage_tower\",{type:\"mage_tower\",name:\"Tour des Arcanes\",icon:\"🔮\",wCells:1,dCells:2,maxH:7.2,model:\"bld_tower\",tint:0x7656b5,unlockLevel:3,desc:\"Débloque les Mages de bataille.\",cost:{food:340,wood:280,gold:360},unlocksLegion:\"legion_mage\",bonusType:\"power\"});\n  add(\"siege_workshop\",{type:\"siege_workshop\",name:\"Atelier de Siège\",icon:\"🛠️\",wCells:2,dCells:2,maxH:5.8,model:\"bld_barracks\",tint:0x6f7782,unlockLevel:4,desc:\"Atelier militaire avancé pour préparer les machines de siège.\",cost:{food:480,wood:520,gold:400},bonusType:\"power\"});\n  add(\"academy\",{type:\"academy\",name:\"Académie Royale\",icon:\"📚\",wCells:2,dCells:2,maxH:6.5,model:\"bld_sanctuary\",tint:0xc2a65c,unlockLevel:5,desc:\"Centre d'excellence qui renforce les légions.\",cost:{food:650,wood:600,gold:700},bonusType:\"power\"});\n  uu.spearmen=[[0,1.9],[-2.4,-.4],[2.4,-.4],[-1.4,-2.5],[1.4,-2.5]];\n  uu.crossbowmen=[[0,1.8],[-2.6,-.5],[2.6,-.5],[-1.4,-2.4],[1.4,-2.4]];\n  oa.push(\n    {id:\"legion_spe\",key:\"4\",unlocked:false,unlockHint:\"Construire la Forge des Gardes\",name:\"Lanciers\",commanderName:\"Capitaine des Lanciers\",faction:\"player\",unitType:\"spearmen\",soldierModel:\"unit_infantry\",soldierWeapon:\"wpn_spear\",badge:\"🔱\",color:0xd19a48,hex:\"#d19a48\",tintHex:0xb87936,startTroops:1800,maxTroops:5200,atkPerSec:790,range:3.4,speed:7.1,ultName:\"Mur de Piques\",x:-10,z:35,yaw:Math.PI*.45},\n    {id:\"legion_cross\",key:\"5\",unlocked:false,unlockHint:\"Construire l'Arsenal des Arbalétriers\",name:\"Arbalétriers\",commanderName:\"Capitaine des Arbalétriers\",faction:\"player\",unitType:\"crossbowmen\",soldierModel:\"unit_archer\",soldierWeapon:\"wpn_bow\",badge:\"🎯\",color:0x72a9c8,hex:\"#72a9c8\",tintHex:0x527f9b,startTroops:1600,maxTroops:4800,atkPerSec:980,range:15,speed:6.8,ultName:\"Salve Perforante\",x:-18,z:31,yaw:Math.PI*.4},\n    {id:\"legion_mage\",key:\"6\",unlocked:false,unlockHint:\"Construire la Tour des Arcanes\",name:\"Mages de bataille\",commanderName:\"Cercle des Arcanes\",faction:\"player\",unitType:\"mages\",badge:\"🔮\",color:0xa78bfa,hex:\"#a78bfa\",tintHex:0x7656b5,startTroops:1200,maxTroops:4200,atkPerSec:1120,range:12.8,speed:7.2,ultName:\"Éclat Arcanique\",x:-20,z:38,yaw:Math.PI*.4}\n  );\n  pv.prototype.applyBuildingVisualLevel=function(b){\n    if(!b||!b.modelGroup)return;\n    (b.upgradeDecorations||[]).forEach(o=>{b.modelGroup.remove(o);if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose()});\n    b.upgradeDecorations=[];const l=b.lvl||1,w=b.wCells*Et*.78,d=b.dCells*Et*.78;\n    b.modelGroup.scale.set(1+(l-1)*.025,1+(l-1)*.08,1+(l-1)*.025);\n    const part=(x,y,z,px,py,pz,c)=>{const m=new Ve(new qt(x,y,z),new Vt({color:c,roughness:.48,metalness:.28}));m.position.set(px,py,pz);m.castShadow=true;b.modelGroup.add(m);b.upgradeDecorations.push(m)};\n    if(l>=2){part(w,.12,d,0,1.15,0,l>=4?0xf0cf78:0xb98a42);part(.22,1.05,.22,-w*.38,1.55,-d*.38,0x6d7785);part(.22,1.05,.22,w*.38,1.55,-d*.38,0x6d7785)}\n    if(l>=3){part(.24,1.45,.24,-w*.38,2.2,d*.38,0x8c9aaa);part(.24,1.45,.24,w*.38,2.2,d*.38,0x8c9aaa);part(w*.46,.16,.18,0,2.8,-d*.42,0xc49b50)}\n    if(l>=4){part(.18,1.65,.18,-w*.42,2.7,0,0xe0bd66);part(.18,1.65,.18,w*.42,2.7,0,0xe0bd66);part(w*.7,.12,.16,0,3.55,d*.42,0xe0bd66)}\n    if(l>=5){part(.28,1.8,.28,0,3.9,0,0xf5df9a);part(.16,1.15,.16,-w*.28,3.35,-d*.28,0x8b6bc4);part(.16,1.15,.16,w*.28,3.35,-d*.28,0x8b6bc4)}\n  };\n  const oldUp=pv.prototype.upgradeBuilding;\n  pv.prototype.upgradeBuilding=function(b){const ok=oldUp.call(this,b);if(ok)this.applyBuildingVisualLevel(b);return ok};\n  const oldSpawn=pv.prototype._spawnBuildingAtCell;\n  pv.prototype._spawnBuildingAtCell=function(s,c,r){const b=oldSpawn.call(this,s,c,r);if(b&&b.lvl>1)this.applyBuildingVisualLevel(b);return b};\n  pv.prototype.rebuildWalls=function(){\n    if(this.wallGroup){this.scene.remove(this.wallGroup);this.wallGroup.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>m&&m.dispose&&m.dispose())})}\n    const colors=[0x858d98,0x9b7049,0x587d9e,0xc1a052,0x65518e],c=colors[Math.max(0,Math.min(4,(this.wallLevel||1)-1))],g=new At(),L=zs,R=zs+nn*Et,T=Hs,B=Hs+sn*Et;\n    const add=(model,x,z,rot,w,d,h)=>{const p=lu(model,w,d,h,{tintMainHex:c,castShadow:true});p.position.set(x,this.floorY+.05,z);p.rotation.y=rot;g.add(p)};\n    for(let i=0;i<nn;i++){const x=L+(i+.5)*Et;add(\"bld_wall\",x,T+.08,0,Et*.98,.62,2.7+(this.wallLevel||1)*.24);if(i!==Math.floor(nn/2))add(\"bld_wall\",x,B-.08,0,Et*.98,.62,2.7+(this.wallLevel||1)*.24)}\n    for(let i=0;i<sn;i++){const z=T+(i+.5)*Et;add(\"bld_wall\",L+.08,z,Math.PI/2,Et*.98,.62,2.7+(this.wallLevel||1)*.24);add(\"bld_wall\",R-.08,z,Math.PI/2,Et*.98,.62,2.7+(this.wallLevel||1)*.24)}\n    add(\"bld_wall_gate\",L+nn*Et/2,B-.08,0,Et*1.25,.9,3.8+(this.wallLevel||1)*.3);\n    [[L,T],[R,T],[L,B],[R,B]].forEach(([x,z])=>add(\"bld_wall_tower\",x,z,0,1.65,1.65,4.1+(this.wallLevel||1)*.35));\n    this.wallGroup=g;this.scene.add(g);g.visible=!!this.villageMode;\n  };\n  pv.prototype.upgradeWalls=function(){\n    if((this.wallLevel||1)>=5)return false;\n    [this.floorMesh,this.gridPlane,this.gridLines].forEach(o=>{if(!o)return;this.scene.remove(o);if(o.geometry)o.geometry.dispose();if(o.material){const a=Array.isArray(o.material)?o.material:[o.material];a.forEach(m=>{if(m.map)m.map.dispose();m.dispose()})}});\n    nn+=2;sn+=2;zs=di.x-nn*Et/2;Hs=di.z-sn*Et/2;this.grid=Array.from({length:sn},()=>Array(nn).fill(null));\n    this.buildings.forEach(b=>{b.col++;b.row++;const p=this.cellToWorldCenter(b.col,b.row,b.wCells,b.dCells);b.x=p.x;b.z=p.z;b.pos.set(p.x,b.y,p.z);b.obj.position.set(p.x,b.y,p.z);this._markGrid(b,true)});\n    this.wallLevel=(this.wallLevel||1)+1;this._buildFlatSquareFloorAndGrid();this.gridLines.visible=!!this.villageMode;this.rebuildWalls();return true;\n  };\n  const oldMode=pv.prototype.setVillageMode;\n  pv.prototype.setVillageMode=function(v,cb){oldMode.call(this,v,cb);if(this.wallGroup)this.wallGroup.visible=!!v};\n  const oldInit=Sv;Sv=function(){oldInit();Ee.wallLevel=1;Ee.rebuildWalls()};\n  ki=function(b){\n    if(!b)return;O.selectedBuilding=b;const c=Ee.getUpgradeCost(b),n=b.type===\"citadel\"?b.lvl+1:null,u=n?Object.values(El).filter(x=>x.unlockLevel===n).map(x=>x.name):[];\n    document.getElementById(\"vh-bld-title\").textContent=b.icon+\" \"+b.name+\" · Niv.\"+b.lvl+\"/\"+b.maxLvl+\" (\"+b.wCells+\"×\"+b.dCells+\")\";\n    let d=b.lvl>=b.maxLvl?b.desc+\" (Niveau maximum atteint !)\":b.desc+\" · Amélioration : \"+c.food+\" Nourr., \"+c.wood+\" Bois, \"+c.gold+\" Or\";\n    if(b.type===\"citadel\"){d+=\" · Hôtel de ville niv.\"+b.lvl+\" · Remparts niv.\"+(Ee.wallLevel||1)+\" · Terrain \"+nn+\"×\"+sn+\".\";if(u.length)d+=\" Prochain niveau : débloque \"+u.join(\", \")+\". \"}\n    document.getElementById(\"vh-bld-desc\").textContent=d;const up=document.getElementById(\"vact-upgrade\");up.disabled=b.lvl>=b.maxLvl;up.textContent=b.lvl>=b.maxLvl?\"✓ Max\":\"⬆ Améliorer Niv.\"+(b.lvl+1);\n    const wall=document.getElementById(\"vact-wall\");if(wall){wall.textContent=\"🧱 Remparts \"+(Ee.wallLevel||1)+\"/5\";wall.disabled=(Ee.wallLevel||1)>=5}\n  };\n  la=function(cell=null){\n    const free=Ee.getFreeCellCount(),level=Ee.citadel.lvl||1;\n    const cards=Object.values(El).map(item=>{\n      const locked=(item.unlockLevel||1)>level,affordable=O.resources.food>=item.cost.food&&O.resources.wood>=item.cost.wood&&O.resources.gold>=item.cost.gold,spot=!!Ee.findFirstFreeSpot(item.wCells,item.dCells);\n      return '<div class=\"sub-card '+(item.unlocksLegion?\"highlight\":\"\")+'\" style=\"'+(locked?\"opacity:.78;border-style:dashed\":\"\")+'\"><div style=\"display:flex;justify-content:space-between;align-items:center;gap:6px\"><strong>'+item.icon+\" \"+item.name+'</strong><span class=\"cell-badge\">'+item.wCells+\"×\"+item.dCells+'</span></div>'+\n      (locked?'<div style=\"color:#aab5c5;font-size:10px;font-weight:800\">🔒 Débloqué à l’hôtel de ville niveau '+item.unlockLevel+'</div>':(item.unlocksLegion?'<div style=\"color:#f7da88;font-size:10px;font-weight:800\">★ Débloque une nouvelle légion 3D</div>':\"\"))+\n      '<div style=\"font-size:11px;color:var(--text-muted)\">'+item.desc+'</div>'+\n      (locked?\"\":'<div style=\"font-size:11px;color:var(--gold-bright)\">Coût : '+item.cost.food+\" Nourr. · \"+item.cost.wood+\" Bois · \"+item.cost.gold+\" Or</div>\")+\n      (locked?'<button class=\"btn btn-ghost\" disabled>Améliorer l’hôtel de ville</button>':'<button class=\"btn btn-primary btn-do-build\" data-type=\"'+item.type+'\" '+(affordable&&spot?\"\":\"disabled\")+'>'+(spot?\"📍 Choisir l’emplacement\":\"Pas assez de cases\")+'</button>')+'</div>';\n    }).join(\"\");\n    const suffix=cell?\" · Case [C\"+(cell.col+1)+\", L\"+(cell.row+1)+\"]\":\"\";\n    ws(\"Bâtiments · Terrain \"+nn+\"×\"+sn+\" (\"+free+\"/\"+(nn*sn)+\" cases libres\"+suffix+\")\",'<div class=\"grid-2\">'+cards+'</div>');\n    document.querySelectorAll(\".btn-do-build\").forEach(b=>b.onclick=()=>Ev(b.dataset.type,cell));\n  };\n  Ev=function(type,cell=null){\n    const s=El[type];if(!s)return;if((s.unlockLevel||1)>(Ee.citadel.lvl||1)){Ge(\"Améliorez d’abord l’hôtel de ville au niveau \"+s.unlockLevel+\".\",\"warn\");return}\n    if(O.resources.food<s.cost.food||O.resources.wood<s.cost.wood||O.resources.gold<s.cost.gold){Ge(\"Ressources insuffisantes pour construire \"+s.name+\".\",\"warn\");return}\n    if(O.viewMode!==\"village\")pt(\"village\");if(!Ee.startBuildPlacement(type)){Ge(\"Plus de place sur le terrain \"+nn+\"×\"+sn+\". Améliorez les remparts ou déplacez un bâtiment.\",\"warn\");return}\n    if(cell){const c=Math.min(cell.col,nn-s.wCells),r=Math.min(cell.row,sn-s.dCells);if(Ee.canPlaceAt(c,r,s.wCells,s.dCells))Ee.updatePlacementCell(c,r)}\n    $t();Hi();Ge(\"Choisissez une case libre pour \"+s.name+\".\",\"good\");\n  };\n  const wall=document.getElementById(\"vact-wall\");\n  if(wall)wall.onclick=()=>{\n    if(!Ee)return;const l=Ee.wallLevel||1;if(l>=5){Ge(\"Les remparts sont au niveau maximum.\",\"good\");return}\n    const f=Math.pow(1.75,l-1),c={food:Math.round(420*f),wood:Math.round(520*f),gold:Math.round(280*f)};\n    if(O.resources.food<c.food||O.resources.wood<c.wood||O.resources.gold<c.gold){Ge(\"Coût des remparts : \"+c.food+\" nourriture, \"+c.wood+\" bois, \"+c.gold+\" or.\",\"warn\");return}\n    O.resources.food-=c.food;O.resources.wood-=c.wood;O.resources.gold-=c.gold;\n    if(Ee.upgradeWalls()){Ge(\"🧱 Remparts niveau \"+Ee.wallLevel+\" ! La cité s’agrandit en \"+nn+\"×\"+sn+\" cases et son apparence évolue.\",\"good\");ki(O.selectedBuilding||Ee.citadel)}\n  };\n\n  /* VALDRIS ECONOMY & REAL-TIME BUILD QUEUE */\n  Object.values(El).forEach(v=>{if(v.cost){v.cost.food=Math.round(v.cost.food*2.35);v.cost.wood=Math.round(v.cost.wood*2.35);v.cost.gold=Math.round(v.cost.gold*2.35)}});\n  const baseUpgradeCost=Ee.getUpgradeCost.bind(Ee);\n  Ee.getUpgradeCost=function(b){const c=baseUpgradeCost(b),tier=Math.max(0,(b.lvl||1)-1),scale=1.65*Math.pow(1.9,tier)/Math.pow(1.55,tier);return{food:Math.round(c.food*scale),wood:Math.round(c.wood*scale),gold:Math.round(c.gold*scale)}};\n  const oldResourceTick=Dv;\n  Dv=function(dt){\n    const before={food:O.resources.food,wood:O.resources.wood,gold:O.resources.gold,mana:O.resources.mana};\n    oldResourceTick(dt);\n    const buildings=(Ee&&Ee.buildings)||[];\n    const count=fn=>buildings.reduce((n,b)=>n+(fn(b)?(b.lvl||1):0),0);\n    const farms=count(b=>b.bonusType===\"food\"||/ferme|farm/i.test(b.type+\" \"+b.name));\n    const woodworks=count(b=>b.bonusType===\"wood\"||/scierie|sawmill/i.test(b.type+\" \"+b.name));\n    const mines=count(b=>/mine|extract|forge|blacksmith/i.test(b.type+\" \"+b.name));\n    const arcane=count(b=>b.bonusType===\"power\"||/arcane|sanctuaire|academy/i.test(b.type+\" \"+b.name));\n    const rates={food:.035+farms*.085,wood:.018+woodworks*.075,gold:.008+mines*.045,mana:.004+arcane*.025};\n    Object.keys(rates).forEach(k=>{O.resources[k]=before[k]+rates[k]*dt});\n  };\n  let valdrisBuildBusy=false;\n  const oldPlace=rd;\n  rd=function(){\n    const p=Ee&&Ee.placement;\n    if(!p||p.mode!==\"build\"||valdrisBuildBusy)return oldPlace();\n    const spec=p.spec,cell={col:p.col,row:p.row};\n    const duration=Math.min(360,Math.max(60,Math.round(60+(spec.cost.food+spec.cost.wood+spec.cost.gold)/20)));\n    const cost={food:spec.cost.food,wood:spec.cost.wood,gold:spec.cost.gold};\n    if(O.resources.food<cost.food||O.resources.wood<cost.wood||O.resources.gold<cost.gold)return oldPlace();\n    O.resources.food-=cost.food;O.resources.wood-=cost.wood;O.resources.gold-=cost.gold;\n    Ee.cancelPlacement();valdrisBuildBusy=true;\n    const status=document.getElementById(\"pl-status\"),title=document.getElementById(\"pl-title\"),confirm=document.getElementById(\"pl-confirm\");\n    if(title)title.textContent=\"🏗️ Construction en cours : \"+spec.name;\n    if(confirm)confirm.disabled=true;\n    let left=duration;\n    const show=()=>{if(status)status.textContent=\"Chantier : \"+spec.name+\" · \"+left+\" s restantes. Ressources réservées.\";};\n    show();Ge(\"🏗️ Chantier lancé : \"+spec.name+\" (\"+duration+\" secondes).\",\"good\");\n    const clock=setInterval(()=>{left--;show();if(left<=0){\n      clearInterval(clock);valdrisBuildBusy=false;\n      if(Ee.startBuildPlacement(spec.type)){\n        const c=Math.min(cell.col,nn-spec.wCells),r=Math.min(cell.row,sn-spec.dCells);\n        if(Ee.canPlaceAt(c,r,spec.wCells,spec.dCells))Ee.updatePlacementCell(c,r);\n        O.resources.food+=cost.food;O.resources.wood+=cost.wood;O.resources.gold+=cost.gold;oldPlace();\n      }else{O.resources.food+=cost.food;O.resources.wood+=cost.wood;O.resources.gold+=cost.gold;Ge(\"Chantier interrompu : aucune case libre. Ressources remboursées.\",\"warn\")}\n      if(confirm)confirm.disabled=false;if(title)title.textContent=\"📍 Placement 3D\";if(status)status.textContent=\"Construction terminée.\";\n      Hi();ca();\n    }},1000);\n  };\n  const placeButton=document.getElementById(\"pl-confirm\");\n  if(placeButton)placeButton.onclick=()=>rd();\n  const upgradeButton=document.getElementById(\"vact-upgrade\");\n  if(upgradeButton){\n    const instantUpgrade=upgradeButton.onclick;\n    upgradeButton.onclick=()=>{\n      if(valdrisBuildBusy){Ge(\"Un chantier est déjà en cours dans le royaume.\",\"warn\");return}\n      const b=O.selectedBuilding||Ee.citadel;if(!b||b.lvl>=b.maxLvl)return;\n      const c=Ee.getUpgradeCost(b);\n      if(O.resources.food<c.food||O.resources.wood<c.wood||O.resources.gold<c.gold){instantUpgrade&&instantUpgrade();return}\n      const duration=Math.min(480,Math.max(90,Math.round(90+(c.food+c.wood+c.gold)/20)));\n      O.resources.food-=c.food;O.resources.wood-=c.wood;O.resources.gold-=c.gold;\n      valdrisBuildBusy=true;upgradeButton.disabled=true;\n      const desc=document.getElementById(\"vh-bld-desc\");let left=duration;\n      if(desc)desc.textContent=\"Amélioration de \"+b.name+\" en cours : \"+left+\" secondes restantes.\";\n      Ge(\"⚒️ Amélioration lancée : \"+b.name+\" (\"+duration+\" secondes).\",\"good\");\n      const clock=setInterval(()=>{left--;if(desc)desc.textContent=\"Amélioration de \"+b.name+\" en cours : \"+left+\" secondes restantes.\";if(left<=0){\n        clearInterval(clock);valdrisBuildBusy=false;upgradeButton.disabled=false;\n        O.resources.food+=c.food;O.resources.wood+=c.wood;O.resources.gold+=c.gold;\n        if(instantUpgrade)instantUpgrade();\n      }},1000);\n    };\n  }\n})();\n"
gameplay_js += r"""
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
""" 

gameplay_js += r"""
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
"""

gameplay_js += r"""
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
"""


# Give the existing GLB assets a cohesive, colorful, hand-painted cartoon-fantasy finish.
gameplay_js += r"""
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
"""


gameplay_js += r"""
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
 const levels=saved.levels;
 let active=saved.active||null;
 let remaining=0,timer=null;
 const save=()=>{saved.levels=levels;saved.active=active;saved.remainingMs=active?remaining*1000:0;try{localStorage.setItem(key,JSON.stringify(saved))}catch(e){}};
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
""" 

# Replace the placeholder prologue with a localized, character-led comic sequence.
comic_replacement = r'''function Nv(){
 const translations={
  fr:{prev:"← Précédent",next:"Planche suivante →",finish:"Bâtir mon royaume ⚔",sound:"♫ Son : Muet",era:"AN 412 DE L’ÈRE DES CENDRES",title:"LA CHUTE DE LA COURONNE D’AURORE",page:"PLANCHE",of:"sur",narrator:"CHRONIQUE DE VALDRIS",lines:[
   [{who:"Aldric le Lumineux",role:"Paladin de la Couronne",face:"🛡️",say:"Valdris n’a jamais été aussi prospère. Tant que le Sanctuaire veille, les braises anciennes resteront endormies."},{who:"Sylvara Lame-Vent",role:"Archère d’Émeraude",face:"🏹",say:"Les routes sont sûres, les récoltes abondantes… Puissent ces jours durer."},{who:"Seraïa des Flammes",role:"Intendante & mage solaire",face:"✨",say:"Le Sceau Solaire protège les trois provinces. Personne ne peut le briser."},{who:"Aldric le Lumineux",role:"Paladin de la Couronne",face:"🛡️",say:"Alors profitons de la paix. Nous l’avons gagnée."}],
   [{who:"Sylvara Lame-Vent",role:"Archère d’Émeraude",face:"🏹",say:"Le Mont Caldeira… Il vient de se fendre ! Regardez le ciel !"},{who:"Seraïa des Flammes",role:"Intendante & mage solaire",face:"✨",say:"Le Sceau ! Il se brise… Les braises souterraines se réveillent !"},{who:"Aldric le Lumineux",role:"Paladin de la Couronne",face:"🛡️",say:"IGNIS ! Repliez les habitants ! Protégez les survivants !"},{who:"Gromm Marteau-de-Givre",role:"Chasseur de Mammouths",face:"🪓",say:"Même les mammouths fuient vers le Nord… Rien ne peut arrêter cette créature !"}],
   [{who:"Valkor Brise-Aube",role:"Maréchal des Lanciers",face:"🐎",say:"Les caravanes de la Route d’Or sont attaquées. Les pillards profitent du chaos."},{who:"Sylvara Lame-Vent",role:"Archère d’Émeraude",face:"🏹",say:"À l’Est, Malakor rassemble ses légions au Bastion Rouge."},{who:"Seraïa des Flammes",role:"Intendante & mage solaire",face:"✨",say:"Et Dame Morwenna tente de sauver les archives d’Aurelia. Nous devons les rejoindre."},{who:"Aldric le Lumineux",role:"Dernier capitaine de l’Aurore",face:"🛡️",say:"Alors nous rebâtirons Valdris. Rassemblez les survivants : notre histoire ne s’achève pas ici."}]
  ]},
  en:{prev:"← Previous",next:"Next page →",finish:"Build my kingdom ⚔",sound:"♫ Sound: Off",era:"YEAR 412 OF THE ASHEN AGE",title:"THE FALL OF THE DAWN CROWN",page:"PAGE",of:"of",narrator:"THE CHRONICLES OF VALDRIS",lines:[
   [{who:"Aldric the Radiant",role:"Paladin of the Crown",face:"🛡️",say:"Valdris has never been more prosperous. As long as the Sanctuary stands, the ancient embers will sleep."},{who:"Sylvara Windblade",role:"Emerald Archer",face:"🏹",say:"The roads are safe, the harvests are plentiful… May these days last."},{who:"Seraïa of the Flames",role:"Steward & Solar Mage",face:"✨",say:"The Solar Seal protects all three provinces. No one can break it."},{who:"Aldric the Radiant",role:"Paladin of the Crown",face:"🛡️",say:"Then let us enjoy the peace. We have earned it."}],
   [{who:"Sylvara Windblade",role:"Emerald Archer",face:"🏹",say:"Mount Caldeira… It is splitting apart! Look at the sky!"},{who:"Seraïa of the Flames",role:"Steward & Solar Mage",face:"✨",say:"The Seal! It is breaking… The buried embers are awakening!"},{who:"Aldric the Radiant",role:"Paladin of the Crown",face:"🛡️",say:"IGNIS! Evacuate the people! Protect the survivors!"},{who:"Gromm Frosthammer",role:"Mammoth Hunter",face:"🪓",say:"Even the mammoths are fleeing north… Nothing can stop that creature!"}],
   [{who:"Valkor Dawnstrider",role:"Marshal of the Lancers",face:"🐎",say:"The Golden Road caravans are under attack. Raiders are taking advantage of the chaos."},{who:"Sylvara Windblade",role:"Emerald Archer",face:"🏹",say:"In the east, Malakor is gathering his legions at the Red Bastion."},{who:"Seraïa of the Flames",role:"Steward & Solar Mage",face:"✨",say:"And Lady Morwenna is trying to save Aurelia's archives. We must reach them."},{who:"Aldric the Radiant",role:"Last Captain of the Dawn",face:"🛡️",say:"Then we shall rebuild Valdris. Gather the survivors: our story does not end here."}]
  ]},
  de:{prev:"← Zurück",next:"Nächste Seite →",finish:"Mein Königreich errichten ⚔",sound:"♫ Ton: Aus",era:"JAHR 412 DES ASCHENZEITALTERS",title:"DER FALL DER MORGENKRONE",page:"SEITE",of:"von",narrator:"DIE CHRONIKEN VON VALDRIS",lines:[
   [{who:"Aldric der Strahlende",role:"Paladin der Krone",face:"🛡️",say:"Valdris war noch nie so wohlhabend. Solange das Heiligtum wacht, werden die uralten Glutnester ruhen."},{who:"Sylvara Windklinge",role:"Smaragd-Bogenschützin",face:"🏹",say:"Die Straßen sind sicher, die Ernten reich… Möge dieser Frieden lange währen."},{who:"Seraïa der Flammen",role:"Verwalterin & Sonnenmagierin",face:"✨",say:"Das Sonnensiegel schützt alle drei Provinzen. Niemand kann es brechen."},{who:"Aldric der Strahlende",role:"Paladin der Krone",face:"🛡️",say:"Dann lasst uns den Frieden genießen. Wir haben ihn verdient."}],
   [{who:"Sylvara Windklinge",role:"Smaragd-Bogenschützin",face:"🏹",say:"Der Berg Caldeira… Er spaltet sich! Seht nur zum Himmel!"},{who:"Seraïa der Flammen",role:"Verwalterin & Sonnenmagierin",face:"✨",say:"Das Siegel! Es zerbricht… Die unterirdischen Glutnester erwachen!"},{who:"Aldric der Strahlende",role:"Paladin der Krone",face:"🛡️",say:"IGNIS! Bringt die Bewohner in Sicherheit! Schützt die Überlebenden!"},{who:"Gromm Frosthammer",role:"Mammutjäger",face:"🪓",say:"Selbst die Mammuts fliehen nach Norden… Nichts kann dieses Wesen aufhalten!"}],
   [{who:"Valkor Morgenbrecher",role:"Marschall der Lanzenreiter",face:"🐎",say:"Die Karawanen auf der Goldenen Straße werden angegriffen. Die Plünderer nutzen das Chaos."},{who:"Sylvara Windklinge",role:"Smaragd-Bogenschützin",face:"🏹",say:"Im Osten sammelt Malakor seine Legionen an der Roten Bastion."},{who:"Seraïa der Flammen",role:"Verwalterin & Sonnenmagierin",face:"✨",say:"Und Lady Morwenna versucht, die Archive von Aurelia zu retten. Wir müssen sie erreichen."},{who:"Aldric der Strahlende",role:"Letzter Hauptmann der Morgenröte",face:"🛡️",say:"Dann werden wir Valdris wiederaufbauen. Sammelt die Überlebenden: Unsere Geschichte endet nicht hier."}]
  ]},
  es:{prev:"← Anterior",next:"Página siguiente →",finish:"Construir mi reino ⚔",sound:"♫ Sonido: Silencio",era:"AÑO 412 DE LA ERA DE LAS CENIZAS",title:"LA CAÍDA DE LA CORONA DEL ALBA",page:"PÁGINA",of:"de",narrator:"CRÓNICAS DE VALDRIS",lines:[
   [{who:"Aldric el Luminoso",role:"Paladín de la Corona",face:"🛡️",say:"Valdris nunca había sido tan próspero. Mientras el Santuario siga en pie, las antiguas brasas permanecerán dormidas."},{who:"Sylvara Hoja del Viento",role:"Arquera Esmeralda",face:"🏹",say:"Los caminos son seguros, las cosechas abundantes… Ojalá estos días duren."},{who:"Seraïa de las Llamas",role:"Administradora y maga solar",face:"✨",say:"El Sello Solar protege las tres provincias. Nadie puede romperlo."},{who:"Aldric el Luminoso",role:"Paladín de la Corona",face:"🛡️",say:"Entonces disfrutemos de la paz. Nos la hemos ganado."}],
   [{who:"Sylvara Hoja del Viento",role:"Arquera Esmeralda",face:"🏹",say:"El monte Caldeira… ¡Se está partiendo! ¡Mirad el cielo!"},{who:"Seraïa de las Llamas",role:"Administradora y maga solar",face:"✨",say:"¡El Sello! Se está rompiendo… ¡Las brasas subterráneas despiertan!"},{who:"Aldric el Luminoso",role:"Paladín de la Corona",face:"🛡️",say:"¡IGNIS! ¡Evacuad a los habitantes! ¡Proteged a los supervivientes!"},{who:"Gromm Martilloescarcha",role:"Cazador de mamuts",face:"🪓",say:"Hasta los mamuts huyen hacia el norte… ¡Nada puede detener a esa criatura!"}],
   [{who:"Valkor Rompealba",role:"Mariscal de los lanceros",face:"🐎",say:"Las caravanas de la Ruta Dorada están siendo atacadas. Los saqueadores aprovechan el caos."},{who:"Sylvara Hoja del Viento",role:"Arquera Esmeralda",face:"🏹",say:"Al este, Malakor reúne sus legiones en el Bastión Rojo."},{who:"Seraïa de las Llamas",role:"Administradora y maga solar",face:"✨",say:"Y Lady Morwenna intenta salvar los archivos de Aurelia. Debemos llegar hasta ella."},{who:"Aldric el Luminoso",role:"Último capitán del Alba",face:"🛡️",say:"Entonces reconstruiremos Valdris. Reunid a los supervivientes: nuestra historia no termina aquí."}]
  ]}
 };
 const browser=(navigator.language||"fr").slice(0,2).toLowerCase();
 let lang=localStorage.getItem("valdris-language")||(["fr","en","de","es"].includes(browser)?browser:"fr");
 let page=0,muted=true,audio=null;
 const screen=document.getElementById("prologue-screen");
 const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 screen.innerHTML='<section class="prologue-card panel comic-card comic-book" role="dialog" aria-modal="true" aria-label="Valdris illustrated comic"><header class="comic-heading"><div class="comic-era" id="comic-era"></div><h2 id="comic-title"></h2><div class="prol-divider"></div><select id="comic-language" class="comic-language" aria-label="Language"><option value="fr">🇫🇷 Français</option><option value="en">🇬🇧 English</option><option value="de">🇩🇪 Deutsch</option><option value="es">🇪🇸 Español</option></select></header><div class="comic-board" id="comic-board"></div><nav class="comic-dots" id="comic-dots" aria-label="Comic navigation"></nav><div class="comic-controls"><button class="btn btn-ghost" id="comic-prev" type="button"></button><button class="btn btn-ghost" id="comic-sound" type="button" aria-pressed="false"></button><button class="btn btn-primary" id="comic-next" type="button"></button></div><button class="btn btn-primary prol-start-btn comic-start" id="btn-start-journey" type="button"></button><div class="comic-hint">← → naviguer · Entrée continuer · Échap commencer</div></section>';
 const era=screen.querySelector("#comic-era"),title=screen.querySelector("#comic-title"),board=screen.querySelector("#comic-board"),dots=screen.querySelector("#comic-dots"),prev=screen.querySelector("#comic-prev"),next=screen.querySelector("#comic-next"),sound=screen.querySelector("#comic-sound"),start=screen.querySelector("#btn-start-journey"),language=screen.querySelector("#comic-language");
 function renderComic(){
  const t=translations[lang],panels=t.lines[page];
  era.textContent=t.era;title.textContent=t.title;prev.textContent=t.prev;next.textContent=page===2?t.finish:t.next;sound.textContent=muted?t.sound:(lang==="fr"?"♫ Son : Activé":lang==="de"?"♫ Ton: Ein":lang==="es"?"♫ Sonido: Activado":"♫ Sound: On");start.textContent=t.finish;
  const comicImages=["./8017A33F-2E64-4A66-8915-D19B5A083D3C.jpeg","./5EE51035-AAC7-4EE3-81D4-55E47E45A0AB.jpeg","./87060AF3-D0D1-4C43-8F37-667F94D5C7A9.jpeg"];
  const compactDialogue={
   fr:[["Le Sanctuaire veille.","Les routes sont sûres.","Le Sceau nous protège.","Que la paix demeure."],["Le Caldeira se fissure !","Le Sceau se brise !","Évacuez les habitants !","Les mammouths fuient au Nord !"],["La Route d'Or est attaquée !","Malakor lève son armée.","Morwenna sauve Aurelia.","Nous rebâtirons Valdris !"]],
   en:[["The Sanctuary watches.","The roads are safe.","The Seal protects us.","May peace endure."],["Caldeira is splitting!","The Seal is breaking!","Evacuate the people!","Mammoths flee north!"],["The Golden Road is under attack!","Malakor raises his army.","Morwenna saves Aurelia.","We will rebuild Valdris!"]],
   de:[["Das Heiligtum wacht.","Die Wege sind sicher.","Das Siegel schützt uns.","Der Frieden bleibe."],["Caldeira bricht auf!","Das Siegel zerbricht!","Bringt alle in Sicherheit!","Die Mammuts fliehen nach Norden!"],["Die Goldene Straße wird überfallen!","Malakor sammelt sein Heer.","Morwenna rettet Aurelia.","Wir bauen Valdris wieder auf!"]],
   es:[["El Santuario vela.","Los caminos son seguros.","El Sello nos protege.","Que perdure la paz."],["¡Caldeira se resquebraja!","¡El Sello se rompe!","¡Evacuad a la gente!","¡Los mamuts huyen al norte!"],["¡Atacan la Ruta Dorada!","Malakor reúne su ejército.","Morwenna salva Aurelia.","¡Reconstruiremos Valdris!"]]
  };
  const pageSlots=[
   {intro:{x:44,y:11,w:11,h:11},lines:[{x:68,y:7,w:13,h:14},{x:18,y:52,w:12,h:12},{x:37,y:53,w:12,h:12},{x:77,y:53,w:13,h:12}]},
   {lines:[{x:38,y:17,w:9,h:11},{x:65,y:7,w:11,h:13},{x:56,y:54,w:11,h:12},{x:80,y:53,w:11,h:12}]},
   {intro:{x:14,y:31,w:9,h:11},lines:[{x:69,y:5,w:14,h:14},{x:18,y:52,w:12,h:12},{x:29,y:54,w:12,h:12},{x:64,y:52,w:12,h:12}],ending:{x:82,y:53,w:9,h:12}}
  ];
  const layout=pageSlots[page]||pageSlots[0],texts=compactDialogue[lang]||compactDialogue.fr;
  const introText=({fr:"Valdris vivait en paix.",en:"Valdris lived in peace.",de:"Valdris lebte in Frieden.",es:"Valdris vivía en paz."})[lang]||"Valdris vivait en paix.";
  const bubble=(q,content,extra)=>'<div class="comic-live-bubble '+(extra||'')+'" style="left:'+q.x+'%;top:'+q.y+'%;width:'+q.w+'%;height:'+q.h+'%">'+content+'</div>';
  let bubbles=layout.intro?bubble(layout.intro,'<span class="comic-bubble-dialogue">'+esc(introText)+'</span>','comic-live-narration'):'';
  bubbles+=panels.map((p,i)=>{
   const q=layout.lines[i];if(!q)return '';
   const line=(texts[page]||texts[0])[i]||p.say;
   return bubble(q,'<span class="comic-bubble-speaker">'+esc(p.who)+'</span><span class="comic-bubble-dialogue">'+esc(line)+'</span>','');
  }).join("");
  if(layout.ending){const ending=({fr:"Une nouvelle aube.",en:"A new dawn.",de:"Ein neuer Morgen.",es:"Un nuevo amanecer."})[lang]||"Une nouvelle aube.";bubbles+=bubble(layout.ending,'<span class="comic-bubble-dialogue">'+esc(ending)+'</span>','comic-live-narration');}
  board.innerHTML='<div class="comic-page-art comic-scene-'+page+'"><img class="comic-page-illustration" src="'+comicImages[page]+'" alt="'+esc(t.title+' — '+t.page+' '+(page+1))+'">'+bubbles+'</div>';
  dots.innerHTML=t.lines.map((_,i)=>'<button type="button" class="comic-dot '+(i===page?"is-active":i<page?"is-done":"is-locked")+'" data-page="'+i+'" aria-label="'+t.page+" "+(i+1)+'" aria-current="'+(i===page?"step":"false")+'"><span></span></button>').join("");
 }
 function tone(freq,duration){if(muted)return;try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return;audio=audio||new C();if(audio.state==="suspended")audio.resume();const osc=audio.createOscillator(),gain=audio.createGain();osc.type="sine";osc.frequency.value=freq;gain.gain.setValueAtTime(.0001,audio.currentTime);gain.gain.exponentialRampToValueAtTime(.07,audio.currentTime+.015);gain.gain.exponentialRampToValueAtTime(.0001,audio.currentTime+duration);osc.connect(gain);gain.connect(audio.destination);osc.start();osc.stop(audio.currentTime+duration)}catch(e){}}
 function goTo(n){page=Math.max(0,Math.min(2,n));renderComic();tone(360+page*85,.1)}
 function begin(){screen.classList.add("hidden");document.removeEventListener("keydown",onKey,true);tone(660,.16);Ge("Départ de zéro ! Suivez Lyra : touchez une case vide de la grille 8×8 pour construire votre premier bâtiment 3D.","good")}
 function onKey(e){if(screen.classList.contains("hidden"))return;if(e.key==="ArrowLeft"){e.preventDefault();goTo(page-1)}else if(e.key==="ArrowRight"||e.key==="Enter"){e.preventDefault();page===2?begin():goTo(page+1)}else if(e.key==="Escape"){e.preventDefault();begin()}}
 language.value=lang;language.addEventListener("change",()=>{lang=language.value;localStorage.setItem("valdris-language",lang);renderComic()});
 prev.addEventListener("click",()=>goTo(page-1));next.addEventListener("click",()=>page===2?begin():goTo(page+1));dots.addEventListener("click",e=>{const b=e.target.closest("[data-page]");if(b)goTo(Number(b.dataset.page))});sound.addEventListener("click",()=>{muted=!muted;renderComic();if(!muted)tone(520,.1)});start.addEventListener("click",begin);document.addEventListener("keydown",onKey,true);screen.classList.remove("hidden");renderComic();
}async function Uv()'''
pattern = r"function Nv\(\)\{.*?\}\s*async function Uv\(\)"
html, count = re.subn(pattern, comic_replacement, html, count=1, flags=re.S)
if count != 1: raise SystemExit(f"comic prologue replacement failed: {count}")

progression_marker = "/* VALDRIS CITY PROGRESSION */"
progression_end_marker = "/* VALDRIS REQUIRED BUILDINGS:"
while progression_marker in html:
    start = html.index(progression_marker)
    end = html.find(progression_end_marker, start)
    if end < 0:
        raise SystemExit("End of obsolete city progression block not found")
    html = html[:start] + html[end:]
wall_buttons = list(re.finditer(r'<button[^>]*id="vact-wall"[^>]*>.*?</button>', html, re.S))
for match in reversed(wall_buttons[1:]):
    html = html[:match.start()] + html[match.end():]
if 'id="vact-wall"' not in html:
    replace_once('<button class="btn btn-success" id="vact-upgrade">⬆ Améliorer</button>','<button class="btn btn-success" id="vact-upgrade">⬆ Améliorer</button><button class="btn btn-ghost" id="vact-wall">🧱 Remparts</button>',"restore wall upgrade action")
script_end = html.rfind("</script>")
if script_end < 0: raise SystemExit("application script closing tag missing for progression")
html = html[:script_end] + "\n" + gameplay_js + "\n" + html[script_end:]


# Comic page layout: four sequential illustrated dialogue panels with speech balloons.
comic_css = r'''<style id="valdris-comic-panels">
.comic-card.comic-book{width:min(1120px,97vw);max-height:96dvh;overflow-y:auto;padding:clamp(12px,2vw,22px)}
.comic-book .comic-heading{position:relative;padding-right:140px}
.comic-language{position:absolute;right:0;top:2px;max-width:132px;background:#17283d;color:#fff;border:1px solid #d5b36c;border-radius:8px;padding:8px;font-weight:800}
.comic-board{width:100%;margin:12px auto 0}
.comic-page-art{position:relative;overflow:hidden;padding:clamp(9px,1.4vw,16px);border:4px solid #161b25;border-radius:8px;background:linear-gradient(145deg,#172e4a,#59728a 52%,#d1a16a);box-shadow:0 10px 28px #0008,inset 0 0 0 2px #e6d3a6}
.comic-page-art:before{content:"";position:absolute;inset:0;pointer-events:none;opacity:.38;background:radial-gradient(ellipse at 18% 12%,#fff8,transparent 28%),linear-gradient(135deg,transparent 45%,#091525 46% 58%,transparent 59%)}
.comic-scene-1{background:linear-gradient(145deg,#350e17,#9d3425 42%,#e37b32 72%,#201a25)}
.comic-scene-2{background:linear-gradient(145deg,#243d56,#657f8d 42%,#b48c63 75%,#1b2b3b)}
.comic-panels{position:relative;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:clamp(8px,1.3vw,14px)}
.comic-panel{position:relative;display:flex;align-items:flex-end;min-height:clamp(160px,24vw,245px);overflow:hidden;border:3px solid #171b24;border-radius:5px;padding:10px;background:linear-gradient(160deg,#8eb6cb 0%,#d6c39c 53%,#536b53 54%,#263d3d 100%);box-shadow:inset 0 0 30px #1118}
.comic-scene-0 .comic-panel:nth-child(2){background:linear-gradient(150deg,#8cc4dc,#f5d28b 54%,#537b67 55%,#263f47)}
.comic-scene-0 .comic-panel:nth-child(3){background:linear-gradient(150deg,#aec6d6,#d7b17b 50%,#7c684f 51%,#283849)}
.comic-scene-1 .comic-panel{background:linear-gradient(150deg,#361b2c,#c34b2b 52%,#f1a04a 53%,#3b2024)}
.comic-scene-1 .comic-panel:nth-child(2),.comic-scene-1 .comic-panel:nth-child(4){background:linear-gradient(150deg,#2c1c2a,#e05b2d 48%,#ffb44d 49%,#3b2927)}
.comic-scene-2 .comic-panel{background:linear-gradient(150deg,#819db2,#c7b58c 52%,#556c5b 53%,#293b45)}
.comic-scene-figure{position:absolute;left:8px;bottom:2px;z-index:1;width:clamp(76px,10vw,112px);height:clamp(100px,14vw,150px);display:grid;place-items:center;font-size:clamp(52px,7vw,82px);filter:drop-shadow(0 7px 4px #0009);text-shadow:2px 3px #1a2433;transform-origin:bottom center;animation:comic-hero-arrive .45s ease both}
.comic-panel:nth-child(even) .comic-scene-figure{left:auto;right:8px}
.comic-speech{position:relative;z-index:2;align-self:flex-start;width:calc(100% - 78px);margin:2px 2px 0 auto;padding:10px 12px 12px;background:#fffdf2;color:#1b2430;border:3px solid #151922;border-radius:22px 22px 22px 7px;box-shadow:3px 4px 0 #0005;min-height:105px}
.comic-panel:nth-child(even) .comic-speech{margin-left:2px;margin-right:auto;border-radius:22px 22px 7px 22px}
.comic-speaker{font-size:clamp(11px,1.2vw,14px);font-weight:1000;color:#8a5422;line-height:1.15}
.comic-role{font-size:9px;font-weight:800;letter-spacing:.5px;text-transform:uppercase;color:#69717d;margin:3px 0 6px}
.comic-speech p{margin:0;font-size:clamp(11px,1.15vw,14px);font-weight:750;line-height:1.32;color:#202936}
.comic-tail{position:absolute;left:18px;bottom:-14px;width:18px;height:18px;background:#fffdf2;border-left:3px solid #151922;border-bottom:3px solid #151922;transform:skew(-28deg) rotate(-35deg)}
.comic-panel:nth-child(even) .comic-tail{left:auto;right:18px;transform:skew(28deg) rotate(35deg)}
.comic-narration{position:relative;z-index:2;display:table;margin:0 auto 10px;padding:7px 15px;background:#fff0c9;border:2px solid #1a1c24;box-shadow:3px 3px 0 #0008;color:#2b2630;font-family:Georgia,serif;font-size:clamp(10px,1.1vw,13px);font-weight:900;letter-spacing:.6px;text-align:center;text-transform:uppercase}
.comic-book .comic-dots{padding:10px 0 7px}
.comic-book .comic-controls{margin-top:4px}
@keyframes comic-hero-arrive{from{opacity:0;transform:translateY(12px) scale(.9)}to{opacity:1;transform:translateY(0) scale(1)}}
@media(max-width:620px){.comic-book .comic-heading{padding-right:0;padding-top:34px}.comic-language{top:0;left:0;right:auto}.comic-panels{grid-template-columns:1fr}.comic-panel{min-height:155px}.comic-scene-figure{width:76px;height:100px;font-size:55px}.comic-speech{width:calc(100% - 66px);min-height:90px;padding:8px 10px}.comic-speech p{font-size:12px}.comic-role{font-size:8px}.comic-page-art{padding:7px}.comic-book .comic-controls{grid-template-columns:1fr 1fr}.comic-book #comic-sound{display:none}}
@media(min-width:621px){.comic-panel{min-height:clamp(185px,21vw,250px)}}
</style>'''
comic_image_css = r'''<style id="valdris-comic-real-art">
.comic-page-art{position:relative;width:100%;aspect-ratio:16/9;min-height:0;padding:0!important;overflow:hidden;background:#fff!important;border:3px solid #171b24;border-radius:7px;box-shadow:0 10px 28px #0008}
.comic-page-art:before{display:none!important}
.comic-page-illustration{position:absolute;inset:0;width:100%;height:100%;display:block;object-fit:fill}
.comic-panels,.comic-narration{display:none!important}
.comic-live-bubble{position:absolute;z-index:3;display:flex;flex-direction:column;align-items:center;justify-content:center;box-sizing:border-box;overflow:hidden;padding:1% 1.2%;color:#171717;font-family:Georgia,serif;font-size:clamp(5px,.72vw,9px);font-weight:700;line-height:1.05;text-align:center;overflow-wrap:anywhere}
.comic-bubble-speaker{display:block;font-size:.68em;font-weight:900;line-height:1;margin-bottom:.12em}
.comic-bubble-dialogue{display:block}
.comic-live-narration{font-style:italic}
@media(max-width:620px){.comic-page-art{width:100%;aspect-ratio:16/9}.comic-live-bubble{font-size:clamp(4.5px,1.05vw,6.5px);line-height:1.02;padding:.6% .8%}.comic-bubble-speaker{font-size:.62em}}
</style>'''
html = re.sub(r'<style id="valdris-comic-panels">[\s\S]*?</style>', "", html, count=1)
html = re.sub(r'<style id="valdris-comic-real-art">[\s\S]*?</style>', "", html, count=1)
html = html.replace("</head>", comic_css + "\n" + comic_image_css + "\n</head>", 1)


# Make economic technology effects real in the active economy and construction loops.
harvest_factor='(1+(()=>{try{return Math.min(5,Math.max(0,Number(JSON.parse(localStorage.getItem("valdris-unit-technologies-v1")||"{}").levels?.harvestTech)||0))}catch(e){return 0}})()*.12)'
while harvest_factor+harvest_factor in html:
    html=html.replace(harvest_factor+harvest_factor,harvest_factor)
dv_pattern=r'function Dv\(s\)\{const e=Ee\?Ee\.getBonuses\(\):\{foodBonus:0,woodBonus:0\};O\.resources\.food\+=3\.2\*\(1\+e\.foodBonus\)\*s,O\.resources\.wood\+=3\.2\*\(1\+e\.woodBonus\)\*s,O\.resources\.gold\+=2\.4\*\(1\+e\.woodBonus\*\.7\)\*s,O\.resources\.mana\+=1\.6\*s'
dv_new='function Dv(s){const e=Ee?Ee.getBonuses():{foodBonus:0,woodBonus:0};const tech=k=>{try{return 1+Math.min(5,Math.max(0,Number(JSON.parse(localStorage.getItem("valdris-unit-technologies-v1")||"{}").levels?.[k])||0))*.12}catch(e){return 1}};O.resources.food+=3.2*(1+e.foodBonus)*tech("foodTech")*s,O.resources.wood+=3.2*(1+e.woodBonus)*tech("woodTech")*s,O.resources.gold+=2.4*(1+e.woodBonus*.7)*tech("goldTech")*s,O.resources.mana+=1.6*s'
html,dv_count=re.subn(dv_pattern,dv_new,html,count=1)
if dv_count==0 and dv_new not in html: raise SystemExit("Economic production loop not found")
build_pattern=r'const duration=Math\.min\(360,Math\.max\(60,Math\.round\(60\+\(spec\.cost\.food\+spec\.cost\.wood\+spec\.cost\.gold\)/20\)\)\);'
build_new='const engineering=1+(()=>{try{return Math.min(5,Math.max(0,Number(JSON.parse(localStorage.getItem("valdris-unit-technologies-v1")||"{}").levels?.buildTech)||0))*.12}catch(e){return 0}})();const duration=Math.max(30,Math.round(Math.min(360,Math.max(60,Math.round(60+(spec.cost.food+spec.cost.wood+spec.cost.gold)/20)))/engineering));'
html,build_count=re.subn(build_pattern,build_new,html,count=1)
if build_count==0 and build_new not in html: raise SystemExit("Construction duration not found")
html=html.replace('unitType:l.id==="rival1"?"infantry":"mages"','unitType:"infantry"')
html=html.replace('range:l.id==="rival1"?3.2:10','range:3.2')
malakor_pattern=r',R\("bld_barracks",44,24,5\.6,\{tintMainHex:x,rotY:-1\.1,castShadow:!1,interact:\{kind:"ai_city",lordId:"rival1",name:"Bastion de Malakor"\}\}\),R\("bld_tower",34,24,6\.6,\{tintMainHex:x,castShadow:!1\}\),R\("bld_house",45,35,4\.2,\{tintMainHex:x,rotY:2\.2,castShadow:!1\}\)'
morwenna_pattern=r',R\("bld_archery",-33,-28,5\.6,\{tintMainHex:T,rotY:\.6,castShadow:!1,interact:\{kind:"ai_city",lordId:"rival2",name:"Cité de Morwenna"\}\}\),R\("bld_tower",-44,-28,6\.6,\{tintMainHex:T,castShadow:!1\}\),R\("bld_windmill",-44,-39,6\.8,\{tintMainHex:T,castShadow:!1\}\)'
html,nm=re.subn(malakor_pattern,"",html,count=1)
html,nn=re.subn(morwenna_pattern,"",html,count=1)
if (nm!=1 or nn!=1) and not ('R("bld_barracks",44,24,5.6' not in html and 'R("bld_archery",-33,-28,5.6' not in html):
    raise SystemExit("Could not clear rival prebuilt structures")


# Isolate roaming wildlife declarations from the bundled game globals.
html=re.sub(r'((?:const )?valdrisWildlifeGroups_2026=\[\];.*?)(?=const oldEventsPanel=ad;)',r'(()=>{\1})();',html,flags=re.S)



# Rival strongholds must use the same visual scale as the player's level-1 citadel.
replace_once(
    'Ka(s,40,30,12.2,x,"west"),R("bld_wonder",40,30,11,{',
    'Ka(s,40,30,4,x,"west"),R("bld_wonder",40,30,8.6,{',
    "Malakor fortress scale"
)
replace_once(
    'Ka(s,-38,-34,12.2,T,"east"),R("bld_wonder",-38,-34,11.2,{',
    'Ka(s,-38,-34,4,T,"east"),R("bld_wonder",-38,-34,8.6,{',
    "Morwenna fortress scale"
)

# Rival construction must be visible in the world and their score must follow
# the actual buildings and living troops, rather than a fixed or oversized value.
old_rival_build = 'if(st.buildLeft===0&&st.building){b.add(st.building);st.building=null}'
new_rival_build = 'if(st.buildLeft===0&&st.building){const type=st.building,spec=El[type];b.add(type);if(spec){const slots={farm:[-6,6],windmill:[6,6],barracks:[6,-6],archery:[-6,-6],stables:[0,8],hospital:[0,-8],house:[-8,0],tower:[8,0]},off=slots[type]||[0,0],px=st.lord.home.x+off[0],pz=st.lord.home.z+off[1],mesh=Qr(spec.model,spec.maxH,{tintMainHex:st.lord.color,castShadow:!0});mesh.position.set(px,qn(px,pz),pz);wn.add(mesh);(st.visuals||(st.visuals=[])).push(mesh)}st.building=null}'
if old_rival_build in html:
    html=html.replace(old_rival_build,new_rival_build,1)
elif new_rival_build not in html:
    raise SystemExit("Rival building completion block missing")

old_rival_power='const r=st.resources,b=st.buildings;'
new_rival_power='const r=st.resources,b=st.buildings,buildingPower={farm:150,windmill:150,barracks:650,archery:700,stables:700,hospital:750,house:250,tower:1200};st.lord.power=900+[...b].reduce((sum,type)=>sum+(buildingPower[type]||0),0)+(st.army&&st.army.alive?Math.round(st.army.troops*.65):0);'
if old_rival_power in html:
    html=html.replace(old_rival_power,new_rival_power,1)
elif new_rival_power not in html:
    raise SystemExit("Rival power calculation anchor missing")

# All ordinary town buildings occupy a consistent 2x2 footprint (four grid cells), like barracks.
replace_once(
    'farm:{type:"farm",name:"Ferme de Blé Doré",icon:"🌾",wCells:1,dCells:1,maxH:2.6,model:"bld_farm",desc:"+35% production de Nourriture/niv. Compacte : 1×1 case."',
    'farm:{type:"farm",name:"Ferme de Blé Doré",icon:"🌾",wCells:2,dCells:2,maxH:2.6,model:"bld_farm",desc:"+35% production de Nourriture/niv. Empreinte : 2×2 cases."',
    "farm four-cell footprint"
)
replace_once(
    'windmill:{type:"windmill",name:"Moulin & Scierie",icon:"🪵",wCells:1,dCells:1,maxH:4.8,model:"bld_windmill",desc:"+35% production de Bois & Or/niv. Compacte : 1×1 case."',
    'windmill:{type:"windmill",name:"Moulin & Scierie",icon:"🪵",wCells:2,dCells:2,maxH:4.8,model:"bld_windmill",desc:"+35% production de Bois & Or/niv. Empreinte : 2×2 cases."',
    "windmill four-cell footprint"
)
replace_once(
    'house:{type:"house",name:"Quartier des Colons",icon:"🏠",wCells:1,dCells:1,maxH:3.4,model:"bld_house",desc:"+1 500 capacité max par Légion. Compact : 1×1 case."',
    'house:{type:"house",name:"Quartier des Colons",icon:"🏠",wCells:2,dCells:2,maxH:3.4,model:"bld_house",desc:"+1 500 capacité max par Légion. Empreinte : 2×2 cases."',
    "house four-cell footprint"
)
replace_once(
    'tower:{type:"tower",name:"Tour de Guet",icon:"🗼",wCells:1,dCells:1,maxH:5.4,model:"bld_tower",desc:"+1 200 Puissance & défense de cité. Compacte : 1×1 case."',
    'tower:{type:"tower",name:"Tour de Guet",icon:"🗼",wCells:2,dCells:2,maxH:5.4,model:"bld_tower",desc:"+1 200 Puissance & défense de cité. Empreinte : 2×2 cases."',
    "tower four-cell footprint"
)
replace_once(
    'add("market",{type:"market",name:"Grand Marché Royal",icon:"🏪",wCells:2,dCells:1,',
    'add("market",{type:"market",name:"Grand Marché Royal",icon:"🏪",wCells:2,dCells:2,',
    "market four-cell footprint"
)
replace_once(
    'add("mage_tower",{type:"mage_tower",name:"Tour des Arcanes",icon:"🔮",wCells:1,dCells:2,',
    'add("mage_tower",{type:"mage_tower",name:"Tour des Arcanes",icon:"🔮",wCells:2,dCells:2,',
    "mage tower four-cell footprint"
)


# Make the character dossier show the same animated 3D commander assets used by field armies.
old_avatar = '<div class="chh-avatar cmd-3d-frame" style="border-color:${h.color}"><canvas class="cmd-3d-preview" data-cmd-id="${h.id}" aria-label="Modèle 3D de ${h.name}"></canvas></div>'
new_avatar = '<div class="chh-avatar cmd-3d-frame" style="border-color:${h.color}"><canvas class="cmd-3d-preview" data-cmd-id="${h.id}" data-level="${h.level}" data-stars="${h.stars}" aria-label="Modèle 3D de ${h.name}"></canvas></div>'
if old_avatar in html:
    html = html.replace(old_avatar, new_avatar, 1)
elif new_avatar not in html:
    raise SystemExit("Commander profile avatar anchor missing")

# Slow the Royal Caravan so a player can travel alongside it and react to ambushes.
replace_once('speed:3.1,progress:0', 'speed:.62,progress:0', "caravan escort pace")

# Replace the stop-and-go wildlife scheduler with immediate, continuous patrol orders.
roaming_pattern = r'const roamingGroups=\[\];let roamIndex=0;function spawnRoamingGroup\(kind,index\)\{.*?\},18000\);'
roaming_new = r'''const roamingGroups=[];function chooseWildlifeDestination(army){let x=0,z=0,tries=0;do{x=-560+Math.random()*1120;z=-550+Math.random()*1100;tries++}while((valdrisIsWater(x,z)||Math.hypot(x-army.pos.x,z-army.pos.z)<95)&&tries<45);if(!valdrisIsWater(x,z))army.orderMove(x,z)}function spawnRoamingGroup(kind,index){const mammoth=kind==="mammoth",boss=kind==="behemoth";let x=-500+(index*197%1000),z=-480+(index*311%960),tries=0;while(valdrisIsWater(x,z)&&tries++<30){x=-520+Math.random()*1040;z=-520+Math.random()*1040}if(valdrisIsWater(x,z))return null;const army=new Ui(wn,Ht,Di,{id:"valdris_roamer_"+index,name:mammoth?"Harde de Mammouths "+(index+1):boss?"Béhémoth Errant "+(index+1):"Horde des Confins "+(index+1),commanderName:mammoth?"Ancien Mammouth":boss?"Titan des Terres":"Chef de Horde",faction:"wildlife",unitType:mammoth?"mammoth":boss?"boss":"barbarians",badge:mammoth?"🐘":boss?"🦖":"☠",color:mammoth?0x72b8c8:boss?0x8c65ad:0xb94a43,hex:mammoth?"#72b8c8":boss?"#8c65ad":"#b94a43",tintHex:mammoth?0x72b8c8:boss?0x8c65ad:0xb94a43,cmdModel:mammoth?"event_mammoth":boss?"Dragon":"hero_malakor",maxTroops:mammoth?5200:boss?7800:6400,atkPerSec:mammoth?420:boss?980:520,range:mammoth?5:boss?12:3.5,speed:mammoth?4.1:boss?5.8:5.4,x,z});army.isRoamingWildlife=true;roamingGroups.push(army);Oi.push(army);cn.push(army);chooseWildlifeDestination(army);return army}for(let i=0;i<15;i++)spawnRoamingGroup(i<6?"mammoth":i<10?"behemoth":"horde",i);setInterval(()=>{roamingGroups.forEach(army=>{if(!army.alive||army.state==="defeated"||army.attackTarget)return;if(!army.moveTarget)chooseWildlifeDestination(army)})},1200);'''
html, roam_count = re.subn(roaming_pattern, roaming_new, html, count=1, flags=re.S)
if roam_count != 1 and roaming_new not in html and "valdris_continuous_roaming_v2" not in html:
    raise SystemExit(f"Continuous wildlife scheduler replacement failed: {roam_count}")

# Remove obsolete duplicate wildlife populations left by earlier runtime patch iterations.
html = re.sub(r'\s*const valdrisRoamingGroups=\[\];.*?(?=\s*const oldEventsPanel=ad;)', '', html, count=1, flags=re.S)

# Add 18 more independent AI lords: 20 opponents total instead of 2.
extra_players = r'''
  const extraLordNames=["Duc Tharion","Reine Isolde","Khan Orvak","Comtesse Elowen","Roi Draven","Dame Ysoria","Seigneur Kael","Reine Maëlys","Khan Vargan","Duc Odran","Dame Calista","Roi Balthor","Seigneur Eryndor","Dame Nymera","Khan Rurik","Duc Alaric","Reine Seraphine","Seigneur Voren"];
  const extraLordColors=[0x4f83cc,0x9b6bd3,0xc45b48,0x4f9b79,0xb88b42,0x638eb5,0xa65f88,0x7d9851,0x9b744c,0x5b8f9c,0x9463a8,0xb45d5d,0x548a68,0x8c7cba,0xb07842,0x507eaa,0xa15f72,0x688d9b];
  for(let i=0;i<18;i++){
    const angle=(i/18)*Math.PI*2, radius=i%2?485:425;
    let x=Math.round(Math.cos(angle)*radius),z=Math.round(Math.sin(angle)*radius),tries=0;
    while((valdrisIsWater(x,z)||Math.hypot(x-40,z-30)<115||Math.hypot(x+38,z+34)<115||Math.hypot(x+34,z-32)<90)&&tries++<36){
      const a=angle+tries*.31;x=Math.round(Math.cos(a)*(radius-tries*2));z=Math.round(Math.sin(a)*(radius-tries*2));
    }
    if(valdrisIsWater(x,z))continue;
    const id="rival_extra_"+(i+1),color=extraLordColors[i],hex="#"+color.toString(16).padStart(6,"0"),tag="[L"+String(i+3).padStart(2,"0")+"]";
    const lord={id,name:extraLordNames[i],tag,title:"Seigneur indépendant de Valdris",color,hex,relation:"hostile",power:0,resources:{food:550,wood:550,gold:400},home:{x,z},spawn:{x:Math.max(-590,Math.min(590,x+9)),z:Math.max(-590,Math.min(590,z+9))},lastChat:-10,banterTimer:30+i%15,reinforcementSpawned:!1};
    O.aiLords[id]=lord;
    Ka(wn,x,z,4,color,i%2?"east":"west");
    const fortress=Qr("bld_wonder",8.6,{tintMainHex:color,castShadow:!0});fortress.position.set(x,qn(x,z),z);wn.add(fortress);
    rivalStarts.push({lord,resources:{food:550,wood:550,gold:400},buildings:new Set(),buildLeft:0,trainingLeft:0,army:null,order:["farm","windmill","barracks"],visuals:[]});
  }
'''
if "const extraLordNames=" not in html:
    marker='setInterval(()=>{rivalStarts.forEach(st=>{'
    if html.count(marker)!=1: raise SystemExit("AI expansion insertion point missing or ambiguous")
    html=html.replace(marker,extra_players+marker,1)

# Increase environmental detail with existing textured GLB assets and a stronger terrain bump map.
replace_once('bumpScale:.25,roughness:.9,metalness:.03', 'bumpScale:.42,roughness:.88,metalness:.025', "terrain surface detail")
detail_anchor='E=new Ve(d,f);E.receiveShadow=!0,E.name="terrain",s.add(E);const M=uv()'
detail_new='''E=new Ve(d,f);E.receiveShadow=!0,E.name="terrain",s.add(E);{let planted=0,rocks=0;for(let k=0;k<520&&(planted<230||rocks<75);k++){const x=-555+((k*137.5)%1110),z=-550+((k*251.7)%1100);if(valdrisIsWater(x,z)||Math.hypot(x-40,z-30)<112||Math.hypot(x+38,z+34)<112||Math.hypot(x+34,z-32)<90||Math.hypot(x+6,z+4)<38||Math.abs(z-12+(x+20)*.45)<13)continue;if(planted<230&&k%3!==1){const tree=Qr("env_tree_oak",5.2+(k%7)*.48,{castShadow:!0});tree.position.set(x,qn(x,z),z);tree.rotation.y=(k*2.399)%6.283;tree.scale.multiplyScalar(.82+(k%5)*.11);s.add(tree);planted++}else if(rocks<75){const rock=Qr("res_mine",1.8+(k%4)*.42,{castShadow:!0});rock.position.set(x,qn(x,z),z);rock.rotation.y=(k*1.713)%6.283;rock.scale.multiplyScalar(.62+(k%4)*.12);s.add(rock);rocks++}}}const M=uv()'''
replace_once(detail_anchor,detail_new,"add textured forests and rock formations")

# Add an animated Three.js portrait renderer to the commander profile, reusing the game's GLB models.
preview_css = '''
.cmd-hero-header{align-items:center;gap:14px}
.cmd-hero-header .cmd-3d-frame{width:132px;height:172px;min-width:132px;overflow:hidden;border:2px solid var(--gold-bright);border-radius:12px;background:radial-gradient(ellipse at 50% 35%,#38506b 0%,#172536 62%,#0b1420 100%);box-shadow:inset 0 0 22px #0009,0 5px 16px #0007}
.cmd-3d-preview{display:block;width:100%;height:100%;background:transparent}
@media(max-width:620px){.cmd-hero-header .cmd-3d-frame{width:104px;height:142px;min-width:104px}}
'''
if ".cmd-3d-preview{" not in html:
    idx=html.rfind("</style>")
    if idx<0: raise SystemExit("CSS insertion point missing for commander 3D preview")
    html=html[:idx]+preview_css+html[idx:]

preview_js = r'''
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
})();
'''
if "Aperçu 3D du commandant indisponible" not in html:
    script_end=html.rfind("</script>")
    if script_end<0: raise SystemExit("Script insertion point missing for commander 3D renderer")
    html=html[:script_end]+preview_js+html[script_end:]



# 3D commander portraits in character dossiers, based on the same GLB heroes used in armies.
old_avatar = '<div class="chh-avatar cmd-3d-frame" style="border-color:${h.color}"><canvas class="cmd-3d-preview" data-cmd-id="${h.id}" aria-label="Modèle 3D de ${h.name}"></canvas></div>'
new_avatar = '<div class="chh-avatar cmd-3d-frame" style="border-color:${h.color}"><canvas class="cmd-3d-preview" data-cmd-id="${h.id}" data-level="${h.level}" data-stars="${h.stars}" aria-label="Modèle 3D de ${h.name}"></canvas></div>'
if old_avatar in html:
    html = html.replace(old_avatar, new_avatar, 1)
elif new_avatar not in html:
    raise SystemExit("Commander profile avatar anchor missing")

# Slow the Royal Caravan to make escorting and ambush response playable.
replace_once('speed:3.1,progress:0', 'speed:.62,progress:0', "caravan escort pace")

# Replace duplicated, stop-and-go wildlife spawners with one continuous roaming system.
wildlife_start = html.find('const roamingGroups=[];')
wildlife_end = html.find('const oldEventsPanel=ad;', wildlife_start)
if wildlife_start < 0 or wildlife_end < 0:
    if 'valdris_continuous_roaming_v2' not in html:
        raise SystemExit("Wildlife scheduler boundaries missing")
else:
    wildlife_code = r"""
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
  """
    html = html[:wildlife_start] + wildlife_code + html[wildlife_end:]

# Expand from two enemy lords to twenty (10x), while keeping identical starting resources and build constraints.
ai_anchor = 'const rivalStarts=[e,n].map(lord=>({lord,resources:{food:550,wood:550,gold:400},buildings:new Set(),buildLeft:0,trainingLeft:0,army:null,order:["farm","windmill","barracks"]}));setInterval(()=>{rivalStarts.forEach(st=>{'
if ai_anchor in html and 'const extraLordNames=' not in html:
    extra_ai = r'''
  const extraLordNames=["Duc Tharion","Reine Isolde","Khan Orvak","Comtesse Elowen","Roi Draven","Dame Ysoria","Seigneur Kael","Reine Maëlys","Khan Vargan","Duc Odran","Dame Calista","Roi Balthor","Seigneur Eryndor","Dame Nymera","Khan Rurik","Duc Alaric","Reine Seraphine","Seigneur Voren"];
  const extraLordColors=[0x4f83cc,0x9b6bd3,0xc45b48,0x4f9b79,0xb88b42,0x638eb5,0xa65f88,0x7d9851,0x9b744c,0x5b8f9c,0x9463a8,0xb45d5d,0x548a68,0x8c7cba,0xb07842,0x507eaa,0xa15f72,0x688d9b];
  for(let i=0;i<18;i++){
    const angle=(i/18)*Math.PI*2,radius=i%2?485:425;
    let x=Math.round(Math.cos(angle)*radius),z=Math.round(Math.sin(angle)*radius),tries=0;
    while((valdrisIsWater(x,z)||Math.hypot(x-40,z-30)<115||Math.hypot(x+38,z+34)<115||Math.hypot(x+34,z-32)<90)&&tries++<50){
      const a=angle+tries*.19;x=Math.round(Math.cos(a)*(radius-tries*.35));z=Math.round(Math.sin(a)*(radius-tries*.35));
    }
    if(valdrisIsWater(x,z))continue;
    const id="rival_extra_"+(i+1),color=extraLordColors[i],hex="#"+color.toString(16).padStart(6,"0");
    const lord={id,name:extraLordNames[i],tag:"[L"+String(i+3).padStart(2,"0")+"]",title:"Seigneur indépendant de Valdris",color,hex,relation:"hostile",power:0,resources:{food:550,wood:550,gold:400},home:{x,z},spawn:{x:x+9,z:z+9},lastChat:-10,banterTimer:25+i%15,reinforcementSpawned:!1};
    O.aiLords[id]=lord;
    Ka(wn,x,z,4,color,i%2?"east":"west");
    const fortress=Qr("bld_wonder",8.6,{tintMainHex:color,castShadow:!0});
    fortress.position.set(x,qn(x,z),z);wn.add(fortress);
    rivalStarts.push({lord,resources:{food:550,wood:550,gold:400},buildings:new Set(),buildLeft:0,trainingLeft:0,army:null,order:["farm","windmill","barracks"],visuals:[]});
  }
  '''
    html = html.replace(ai_anchor, ai_anchor.replace('setInterval(()=>{rivalStarts.forEach(st=>{', extra_ai + 'setInterval(()=>{rivalStarts.forEach(st=>{'), 1)
elif 'const extraLordNames=' not in html:
    raise SystemExit("AI expansion insertion point missing")

# Add richer terrain materials and more textured environmental models without changing the existing 1280-unit (8x) map bounds.
replace_once('bumpScale:.25,roughness:.9,metalness:.03', 'bumpScale:.42,roughness:.88,metalness:.025', "terrain surface detail")
detail_anchor = 'const E=new Ve(d,f);E.receiveShadow=!0,E.name="terrain",s.add(E);const M=uv()'
detail_new = '''const E=new Ve(d,f);E.receiveShadow=!0,E.name="terrain",s.add(E);{let trees=0,rocks=0;for(let k=0;k<700&&(trees<150||rocks<55);k++){const x=-570+((k*137.5)%1140),z=-565+((k*251.7)%1130);if(valdrisIsWater(x,z)||Math.hypot(x-40,z-30)<112||Math.hypot(x+38,z+34)<112||Math.hypot(x+34,z-32)<90||Math.hypot(x+6,z+4)<38||Math.abs(z-12+(x+20)*.45)<13)continue;if(trees<150&&k%3!==1){const tree=Qr("env_tree_oak",5.2+(k%7)*.48,{castShadow:!1});tree.position.set(x,qn(x,z),z);tree.rotation.y=(k*2.399)%6.283;tree.scale.multiplyScalar(.82+(k%5)*.11);s.add(tree);trees++}else if(rocks<55){const rock=Qr("env_rock",2.4+(k%4)*.5,{castShadow:!1});rock.position.set(x,qn(x,z),z);rock.rotation.y=(k*1.713)%6.283;rock.scale.multiplyScalar(.72+(k%4)*.13);s.add(rock);rocks++}}}const M=uv()'''
if detail_anchor in html:
    replace_once(detail_anchor, detail_new, "add textured forests and rock formations")
elif 'let planted=0,rocks=0' not in html and 'let trees=0,rocks=0' not in html:
    raise SystemExit("Terrain detail insertion point missing")

# Give the 3D commander dossier a portrait frame; level and star upgrades visibly affect the model presentation.
preview_css = """
.cmd-hero-header{align-items:center;gap:14px}
.cmd-hero-header .cmd-3d-frame{width:132px;height:172px;min-width:132px;overflow:hidden;border:2px solid var(--gold-bright);border-radius:12px;background:radial-gradient(ellipse at 50% 35%,#38506b 0%,#172536 62%,#0b1420 100%);box-shadow:inset 0 0 22px #0009,0 5px 16px #0007}
.cmd-3d-preview{display:block;width:100%;height:100%;background:transparent}
@media(max-width:620px){.cmd-hero-header .cmd-3d-frame{width:104px;height:142px;min-width:104px}}
"""
if ".cmd-3d-preview{" not in html:
    style_end = html.rfind("</style>")
    if style_end < 0: raise SystemExit("CSS insertion point missing for commander preview")
    html = html[:style_end] + preview_css + html[style_end:]

preview_js = r"""
/* Render actual GLB commander models in the character dossier, matching the field units. */
(()=>{
  const mounted=new WeakSet();
  const models={aldric:"hero_paladin",sylvara:"unit_archer",valkor:"hero_paladin",seraia:"hero_morwenna",gromm:"hero_malakor"};
  const tints={aldric:0xe6c47b,sylvara:0x58bd8a,valkor:0x65bce0,seraia:0xb77be8,gromm:0xb88b63};
  const weapons={aldric:"wpn_sword_gold",sylvara:"wpn_bow_gold",valkor:"wpn_spear",seraia:"wpn_sword_gold",gromm:"wpn_axe"};
  function mount(canvas,attempt){
    if(!canvas||!canvas.isConnected||mounted.has(canvas))return;
    const id=canvas.dataset.cmdId,model=models[id]||"hero_paladin";
    if(!ar.get(model)){if(attempt<50)setTimeout(()=>mount(canvas,attempt+1),250);return}
    mounted.add(canvas);
    try{
      const width=Math.max(90,canvas.clientWidth||132),height=Math.max(120,canvas.clientHeight||172);
      const scene=new N_();scene.background=null;
      wn.children.filter(light=>light.isLight).forEach(light=>scene.add(light.clone()));
      const camera=new zt(34,width/height,.1,80);camera.position.set(0,2.0,8.7);camera.lookAt(0,1.8,0);
      const renderer=new D_({canvas,alpha:!0,antialias:!0,powerPreference:"low-power"});
      renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));renderer.setSize(width,height,!1);
      renderer.outputColorSpace=ei.outputColorSpace;renderer.toneMapping=ei.toneMapping;renderer.toneMappingExposure=ei.toneMappingExposure;
      const level=Math.max(1,Number(canvas.dataset.level)||1),stars=Math.max(1,Number(canvas.dataset.stars)||1);
      const weapon=weapons[id]||"wpn_sword_gold";
      const hero=Tn(model,3.8,{tintMainHex:tints[id]||0xe6c47b,castShadow:!0,rightWeapon:{model:weapon,length:id==="sylvara"?1.8:2.0,rot:[Math.PI*.5,0,0],pos:[0,.08,.06]},leftWeapon:{model:"wpn_shield_gold",length:1.15,rot:[0,Math.PI*.5,0],pos:[0,.04,.08]}});
      hero.group.scale.multiplyScalar(1+stars*.018+Math.min(level,60)*.0012);scene.add(hero.group);
      const aura=new Ve(new xi(1.35,1.75,40),new bt({color:stars>=5?0xf7da88:0x6ab8e8,transparent:!0,opacity:.18+stars*.045,side:Tt,depthWrite:!1}));
      aura.rotation.x=-Math.PI/2;aura.position.y=.035;scene.add(aura);
      let last=0;
      function draw(now){
        if(!canvas.isConnected){renderer.dispose();return}
        const dt=Math.min(.05,(now-last)/1000||.016);last=now;
        if(hero.mixer)hero.mixer.update(dt);
        hero.group.rotation.y=Math.sin(now*.00042)*.12;
        renderer.render(scene,camera);requestAnimationFrame(draw);
      }
      requestAnimationFrame(draw);canvas.dataset.mounted="1";
    }catch(error){mounted.delete(canvas);console.warn("Aperçu 3D du commandant indisponible",error)}
  }
  const scan=()=>document.querySelectorAll(".cmd-3d-preview").forEach(canvas=>mount(canvas,0));
  new MutationObserver(scan).observe(document.body,{childList:!0,subtree:!0});scan();
})();
"""
if "Aperçu 3D du commandant indisponible" not in html:
    script_end = html.rfind("</script>")
    if script_end < 0: raise SystemExit("Script insertion point missing for commander renderer")
    html = html[:script_end] + preview_js + html[script_end:]


# Correct enemy clustering and give every AI lord the same 8x8 village footprint and full wall ring.
replace_once('id:"barb_1",name:"Éclaireurs Barbares Niv.1",commanderName:"Chef Pillard",faction:"barbarian",unitType:"barbarians",badge:"☠",color:15037299,hex:"#ef5350",maxTroops:2400,atkPerSec:210,range:3,speed:6,x:-1,z:18',
'id:"barb_1",name:"Éclaireurs Barbares Niv.1",commanderName:"Chef Pillard",faction:"barbarian",unitType:"barbarians",badge:"☠",color:15037299,hex:"#ef5350",maxTroops:2400,atkPerSec:210,range:3,speed:6,x:-330,z:210',"spread first barbarian camp")
replace_once('id:"barb_2",name:"Horde Barbare Niv.2",commanderName:"Chef Pillard",faction:"barbarian",unitType:"barbarians",badge:"☠",color:15037299,hex:"#ef5350",maxTroops:6e3,atkPerSec:420,range:3,speed:6.2,x:16,z:4',
'id:"barb_2",name:"Horde Barbare Niv.2",commanderName:"Chef Pillard",faction:"barbarian",unitType:"barbarians",badge:"☠",color:15037299,hex:"#ef5350",maxTroops:6e3,atkPerSec:420,range:3,speed:6.2,x:330,z:-260',"spread second barbarian camp")
replace_once('id:"barb_3",name:"Raiders du Nord Niv.2",commanderName:"Chef Pillard",faction:"barbarian",unitType:"barbarians",badge:"☠",color:15037299,hex:"#ef5350",maxTroops:6500,atkPerSec:450,range:3,speed:6.2,x:-22,z:-10',
'id:"barb_3",name:"Raiders du Nord Niv.2",commanderName:"Chef Pillard",faction:"barbarian",unitType:"barbarians",badge:"☠",color:15037299,hex:"#ef5350",maxTroops:6500,atkPerSec:450,range:3,speed:6.2,x:470,z:300',"spread third barbarian camp")
replace_once('Ka(s,40,30,4,x,"west")','Ka(s,40,30,13.5,x,"west")',"Malakor full village walls")
replace_once('Ka(s,-38,-34,4,T,"east")','Ka(s,-38,-34,13.5,T,"east")',"Morwenna full village walls")
replace_once('Ka(wn,x,z,4,color,i%2?"east":"west")','Ka(wn,x,z,13.5,color,i%2?"east":"west")',"extra lords full village walls")

# Reject locations too close to any already-created lord, not just the first three.
old_spacing='while((valdrisIsWater(x,z)||Math.hypot(x-40,z-30)<115||Math.hypot(x+38,z+34)<115||Math.hypot(x+34,z-32)<90)&&tries++<36){'
new_spacing='while((valdrisIsWater(x,z)||Math.hypot(x-40,z-30)<115||Math.hypot(x+38,z+34)<115||Math.hypot(x+34,z-32)<90||Object.values(O.aiLords).some(other=>Math.hypot(x-other.home.x,z-other.home.z)<105))&&tries++<72){'
if old_spacing in html: html=html.replace(old_spacing,new_spacing,1)
elif new_spacing not in html: raise SystemExit("AI spacing guard not found")

# Add the same 8x8 tiled footprint beneath every AI citadel and keep buildings inside its walls.
rival_grid_code=r'''
  function buildRivalVillageGrid(lord){
    if(lord._villageGridBuilt)return;lord._villageGridBuilt=true;
    const width=nn*Et,depth=sn*Et,y=qn(lord.home.x,lord.home.z)+.035,group=new At();
    const floor=new Ve(new qt(width,.14,depth),new Vt({color:11576196,roughness:.92,metalness:.02}));
    floor.position.set(lord.home.x,y,lord.home.z);floor.receiveShadow=true;group.add(floor);
    const points=[];
    for(let col=0;col<=nn;col++){const dx=-width/2+col*Et;points.push(new I(lord.home.x+dx,y+.09,lord.home.z-depth/2),new I(lord.home.x+dx,y+.09,lord.home.z+depth/2))}
    for(let row=0;row<=sn;row++){const dz=-depth/2+row*Et;points.push(new I(lord.home.x-width/2,y+.09,lord.home.z+dz),new I(lord.home.x+width/2,y+.09,lord.home.z+dz))}
    const lines=new Xo(new Ct().setFromPoints(points),new Qs({color:16243336,transparent:true,opacity:.48}));
    group.add(lines);wn.add(group);lord.villageGround=group;
  }
  rivalStarts.forEach(st=>buildRivalVillageGrid(st.lord));
'''
if "function buildRivalVillageGrid(lord)" not in html:
    anchor='setInterval(()=>{rivalStarts.forEach(st=>{'
    if html.count(anchor)!=1: raise SystemExit("AI village grid insertion point missing")
    html=html.replace(anchor,rival_grid_code+anchor,1)
# The extra lords are created immediately before the grid helper, so the helper sees all 20.
path.write_text(html, encoding="utf-8")

path.write_text(html, encoding="utf-8")
print("Correctifs appliqués; bloc GLB et registre des modèles préservés.")

# Re-run the validation after scoping roaming wildlife.
