from pathlib import Path
import re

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

# Hard guards: keep the embedded GLB payload and exact model registry untouched.
prefix = "window.__VALDRIS_GLB_B64__="
def embedded_payload(source):
    start = source.index(prefix)
    end = source.index("</script>", start)
    return source[start:end]
if embedded_payload(original) != embedded_payload(html):
    raise SystemExit("Le bloc des 40 modèles GLB a été modifié")
model_registry = re.search(r'const ou=\[[^\]]+\],ar=new Map', original)
model_registry_after = re.search(r'const ou=\[[^\]]+\],ar=new Map', html)
if not model_registry or not model_registry_after or model_registry.group(0) != model_registry_after.group(0):
    raise SystemExit("La signature ou la liste des 40 modèles a été modifiée")

# The prologue is already the interactive comic implementation; leave it intact.

# Compact the mobile top HUD into icon-sized actions so the map remains visible.
replace_once(
    '<button class="hud-btn panel cmd-glow" id="btn-commanders">👑 Commandants <span class="cmd-badge" id="ui-cmd-pts">3</span></button>\n      <button class="hud-btn panel event-glow" id="btn-events"><span class="notif-dot"></span>Événements</button>\n      <button class="hud-btn panel" id="btn-lore">Lore</button>\n      <button class="hud-btn panel" id="btn-online"><span class="online-dot"></span>IA (3)</button>',
    '<button class="hud-btn panel cmd-glow" id="btn-commanders" title="Commandants" aria-label="Commandants">👑<span class="cmd-badge" id="ui-cmd-pts">3</span></button>\n      <button class="hud-btn panel event-glow" id="btn-events" title="Événements" aria-label="Événements">⚑<span class="notif-dot"></span></button><button class="chat-edge-toggle" id="chat-edge-toggle" type="button" aria-label="Ouvrir le chat" title="Ouvrir le chat">⌄</button>\n      <button class="hud-btn panel" id="btn-lore" title="Chroniques" aria-label="Chroniques">📜</button>\n      <button class="hud-btn panel" id="btn-online" title="Seigneurs IA" aria-label="Seigneurs IA">🤖<span class="online-dot"></span></button>',
    "compact top HUD buttons"
)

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
    replace_once('<body>', '<body>\\n  ' + orientation_markup, "landscape orientation gate")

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

path.write_text(html, encoding="utf-8")
print("Correctifs appliqués; bloc GLB et registre des modèles préservés.")
