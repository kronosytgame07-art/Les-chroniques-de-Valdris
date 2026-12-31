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

# Add a fixed edge tab that opens the chat as a sliding drawer on mobile.
replace_once(
    '<section class="chat-widget panel collapsed" id="chat-widget">\n      <div class="chat-header"',
    '<section class="chat-widget panel collapsed" id="chat-widget">\n      <button class="chat-edge-toggle" id="chat-edge-toggle" type="button" aria-label="Ouvrir le chat" title="Ouvrir le chat">›</button>\n      <div class="chat-header"',
    "chat edge toggle markup"
)
replace_once(
    'document.getElementById("chat-header").onclick=s=>{s.target.closest(".chat-tab")||(O.chat.collapsed=!O.chat.collapsed,O.chat.collapsed||(O.chat.unread=0),or())};',
    'document.getElementById("chat-edge-toggle").onclick=()=>{const w=document.getElementById("chat-widget"),opening=!w.classList.contains("chat-drawer-open");w.classList.toggle("chat-drawer-open",opening);document.getElementById("chat-edge-toggle").textContent=opening?"‹":"›";document.getElementById("chat-edge-toggle").setAttribute("aria-label",opening?"Fermer le chat":"Ouvrir le chat");if(opening){O.chat.collapsed=!1;O.chat.unread=0}else{O.chat.collapsed=!0}or()};document.getElementById("chat-header").onclick=s=>{s.target.closest(".chat-tab")||(O.chat.collapsed=!O.chat.collapsed,O.chat.collapsed||(O.chat.unread=0),or())};',
    "chat edge toggle behavior"
)
chat_drawer_css = '''
/* Mobile chat drawer: a fixed edge tab opens the chat without shifting HUD controls. */
@media(max-width:760px){
  .chat-widget{display:flex;position:fixed;left:0;bottom:calc(86px + env(safe-area-inset-bottom));z-index:40;width:min(280px,82vw);max-width:82vw;overflow:visible;border-radius:0 12px 12px 0;transform:translateX(calc(-100% + 34px));transition:transform .24s ease;box-shadow:0 8px 26px #000000a8}
  .chat-widget.chat-drawer-open{transform:translateX(0)}
  .chat-widget .chat-header,.chat-widget .chat-preview,.chat-widget .chat-body,.chat-widget .chat-quick,.chat-widget .chat-input-row{background-color:#101a29}
  .chat-widget .chat-header{border-radius:0 12px 0 0}
  .chat-edge-toggle{position:absolute;right:-34px;top:50%;transform:translateY(-50%);width:34px;height:58px;border:1px solid var(--gold-bright);border-left:0;border-radius:0 10px 10px 0;background:linear-gradient(180deg,#ebd07f,#b98f35);color:#161004;font-size:26px;font-weight:900;line-height:1;display:flex;align-items:center;justify-content:center;box-shadow:4px 3px 12px #0008;cursor:pointer;z-index:2}
  .chat-widget .chat-body{height:clamp(100px,22vh,170px)}
}
@media(min-width:761px){.chat-edge-toggle{display:none}}
'''
if chat_drawer_css.strip() not in html:
    idx = html.rfind('</style>')
    if idx < 0: raise SystemExit("style closing tag missing for chat drawer")
    html = html[:idx] + chat_drawer_css + html[idx:]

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

path.write_text(html, encoding="utf-8")
print("Correctifs appliqués; bloc GLB et registre des modèles préservés.")
