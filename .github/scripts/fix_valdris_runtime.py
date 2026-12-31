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

# Make the opening lore overlay resilient to missing/late DOM nodes.
replace_once(
    'function Nv(){document.getElementById("prol-era").textContent=Ja.era,document.getElementById("prol-title").textContent=Ja.title,document.getElementById("prol-body").innerHTML=Ja.paragraphs.map(e=>`<p style="margin:0">${e}</p>`).join("");const s=document.getElementById("prologue-screen");s.classList.remove("hidden"),document.getElementById("btn-start-journey").onclick=()=>{s.classList.add("hidden"),Ge("Départ de zéro ! Suivez Lyra : touchez votre Village pour construire votre 1er bâtiment 3D.","good")}}',
    'function Nv(){const e=document.getElementById("prol-era"),t=document.getElementById("prol-title"),n=document.getElementById("prol-body"),i=document.getElementById("prologue-screen"),r=document.getElementById("btn-start-journey");if(!e||!t||!n||!i||!r){console.error("Prologue Valdris incomplet : éléments HTML manquants");return}e.textContent=Ja.era,t.textContent=Ja.title,n.innerHTML=Ja.paragraphs.map(e=>`<p style="margin:0">${e}</p>`).join(""),i.classList.remove("hidden"),r.onclick=()=>{i.classList.add("hidden"),Ge("Départ de zéro ! Suivez Lyra : touchez votre Village pour construire votre 1er bâtiment 3D.","good")}}',
    "prologue DOM guards"
)

# Compact the mobile top HUD into icon-sized actions so the map remains visible.
replace_once(
    '<button class="hud-btn panel cmd-glow" id="btn-commanders">👑 Commandants <span class="cmd-badge" id="ui-cmd-pts">3</span></button>\n      <button class="hud-btn panel event-glow" id="btn-events"><span class="notif-dot"></span>Événements</button>\n      <button class="hud-btn panel" id="btn-lore">Lore</button>\n      <button class="hud-btn panel" id="btn-online"><span class="online-dot"></span>IA (3)</button>',
    '<button class="hud-btn panel cmd-glow" id="btn-commanders" title="Commandants" aria-label="Commandants">👑<span class="cmd-badge" id="ui-cmd-pts">3</span></button>\n      <button class="hud-btn panel event-glow" id="btn-events" title="Événements" aria-label="Événements">⚑<span class="notif-dot"></span></button>\n      <button class="hud-btn panel" id="btn-lore" title="Chroniques" aria-label="Chroniques">📜</button>\n      <button class="hud-btn panel" id="btn-online" title="Seigneurs IA" aria-label="Seigneurs IA">🤖<span class="online-dot"></span></button>',
    "compact top HUD buttons"
)

mobile_css = '\\n@media(max-width:760px){.hud-top{top:max(5px,env(safe-area-inset-top));left:5px;right:5px;gap:4px;align-items:flex-start}.lord-badge{padding:4px 6px;min-width:34px;min-height:34px;justify-content:center}.lord-meta{display:none}.avatar-emblem{width:26px;height:26px;font-size:13px}.res-bar{gap:3px;padding:5px 6px;border-radius:12px;flex:1;min-width:0;justify-content:space-around}.res-pill{gap:3px;font-size:10px;padding:0}.res-pill small{display:none}.dot{width:6px;height:6px}.top-actions{gap:3px}.hud-btn{width:32px;height:32px;padding:0;justify-content:center;border-radius:8px;font-size:14px}.cmd-badge{position:absolute;top:-5px;right:-5px;min-width:13px;height:13px;font-size:8px;padding:0 3px}.left-stack{top:48px;left:5px;width:min(210px,55vw);gap:4px}.tutorial-card{padding:6px 8px}.tutorial-card .tut-text,.tutorial-card .tut-desc{font-size:10px}}\\n'
if mobile_css.strip() not in html:
    idx = html.rfind('</style>')
    if idx < 0: raise SystemExit("style closing tag missing for mobile HUD")
    html = html[:idx] + mobile_css.replace('\\\\n','\\n') + html[idx:]

# Next safe gameplay/mobile fixes.
replace_once('touchez une dalle lumineuse « + » (ou le bouton « Construire »)','touchez une case vide de la grille 8×8 (ou le bouton « Construire »)',"tutorial grid instruction")
replace_once('window.addEventListener("pointerup",s=>{if(Ss){Ss=!1;return}if(!Z.dragging)return;const e=Z.dragMoved;Z.dragging=!1,!(e||s.button===2||!Ln)&&ud(s.clientX,s.clientY)});Cs.addEventListener("touchstart"',
'window.addEventListener("pointerup",s=>{if(Ss){Ss=!1;return}if(!Z.dragging)return;const e=Z.dragMoved;Z.dragging=!1,!(e||s.button===2||!Ln)&&ud(s.clientX,s.clientY)});window.addEventListener("pointercancel",()=>{Z.dragging=!1,Ss=!1,Z.pinchDist=0});Cs.addEventListener("touchcancel",()=>{Z.dragging=!1,Ss=!1,Z.pinchDist=0},{passive:!0});Cs.addEventListener("touchstart"', "touch cancellation")
replace_once('i.shadow.mapSize.set(512,512)','i.shadow.mapSize.set(1024,1024)',"shadow map resolution")
replace_once('ei.shadowMap.type=el;','ei.shadowMap.type=_d;',"soft shadow filtering")
replace_once('Ee.update(Cn,O.time)','Ee.update(Cn,O.time,i)',"building update delta")
replace_once('update(e){const t=window.innerWidth,n=window.innerHeight;this.buildings.forEach','update(e,elapsed=0,delta=0){const t=window.innerWidth,n=window.innerHeight;this.buildings.forEach',"building update signature")

# Interactive comic-book prologue: capture lore before replacing the overlay DOM.
replace_once("function Nv(){document.getElementById(\"prol-era\").textContent=Ja.era,document.getElementById(\"prol-title\").textContent=Ja.title,document.getElementById(\"prol-body\").innerHTML=Ja.paragraphs.map(e=>`<p style=\"margin:0\">${e}</p>`).join(\"\");const s=document.getElementById(\"prologue-screen\");s.classList.remove(\"hidden\"),document.getElementById(\"btn-start-journey\").onclick=()=>{s.classList.add(\"hidden\"),Ge(\"Départ de zéro ! Suivez Lyra : touchez votre Village pour construire votre 1er bâtiment 3D.\",\"good\")}}", "function Nv(){\n const comicEra=Ja.era,comicTitle=Ja.title,slides=Ja.paragraphs.map((text,index)=>({text:text,caption:[\"La Couronne d’Aurore\",\"La Nuit Rouge\",\"Un royaume à rebâtir\"][index]||\"Chronique de Valdris\"}));\n const screen=document.getElementById(\"prologue-screen\");let page=0,muted=true,audio=null;\n screen.innerHTML='<section class=\"prologue-card panel comic-card\" role=\"dialog\" aria-modal=\"true\" aria-label=\"Prologue des Chroniques de Valdris\"><header class=\"comic-heading\"><div class=\"comic-era\" id=\"comic-era\"></div><h2 id=\"comic-title\"></h2><div class=\"prol-divider\"></div></header><div class=\"comic-frame\"><div class=\"comic-frame-no\" id=\"comic-count\"></div><div class=\"comic-art\" aria-hidden=\"true\"><span class=\"comic-sigil\">✦</span><span class=\"comic-sun\"></span><span class=\"comic-mountains\"></span></div><div class=\"comic-caption\" id=\"comic-caption\"></div><div class=\"comic-copy\" id=\"comic-copy\"></div></div><nav class=\"comic-dots\" id=\"comic-dots\" aria-label=\"Navigation des planches\"></nav><div class=\"comic-controls\"><button class=\"btn btn-ghost\" id=\"comic-prev\" type=\"button\">← Précédent</button><button class=\"btn btn-ghost\" id=\"comic-sound\" type=\"button\" aria-pressed=\"false\">♫ Son : Muet</button><button class=\"btn btn-primary\" id=\"comic-next\" type=\"button\">Suivant →</button></div><button class=\"btn btn-primary prol-start-btn comic-start\" id=\"btn-start-journey\" type=\"button\">⚔ Bâtir mon Royaume (Didacticiel)</button><div class=\"comic-hint\">← → naviguer · Entrée continuer · Échap commencer</div></section>';\n const era=screen.querySelector(\"#comic-era\"),title=screen.querySelector(\"#comic-title\"),copy=screen.querySelector(\"#comic-copy\"),caption=screen.querySelector(\"#comic-caption\"),count=screen.querySelector(\"#comic-count\"),dots=screen.querySelector(\"#comic-dots\"),prev=screen.querySelector(\"#comic-prev\"),next=screen.querySelector(\"#comic-next\"),sound=screen.querySelector(\"#comic-sound\"),start=screen.querySelector(\"#btn-start-journey\");\n era.textContent=comicEra;title.textContent=comicTitle;\n function tone(freq,duration){if(muted)return;try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return;audio=audio||new C();if(audio.state===\"suspended\")audio.resume();const osc=audio.createOscillator(),gain=audio.createGain();osc.type=\"sine\";osc.frequency.value=freq;gain.gain.setValueAtTime(.0001,audio.currentTime);gain.gain.exponentialRampToValueAtTime(.07,audio.currentTime+.015);gain.gain.exponentialRampToValueAtTime(.0001,audio.currentTime+duration);osc.connect(gain);gain.connect(audio.destination);osc.start();osc.stop(audio.currentTime+duration)}catch(e){}}\n function renderComic(){const slide=slides[page];count.textContent=\"PLANCHE \"+(page+1)+\" / \"+slides.length;caption.textContent=slide.caption;copy.textContent=slide.text;copy.classList.remove(\"comic-enter\");void copy.offsetWidth;copy.classList.add(\"comic-enter\");prev.disabled=page===0;next.textContent=page===slides.length-1?\"Terminer ✓\":\"Suivant →\";dots.innerHTML=slides.map((_,i)=>'<button type=\"button\" class=\"comic-dot '+(i===page?\"is-active\":i<page?\"is-done\":\"is-locked\")+'\" data-page=\"'+i+'\" aria-label=\"Aller à la planche '+(i+1)+'\" aria-current=\"'+(i===page?\"step\":\"false\")+'\"><span></span></button>').join(\"\")}\n function goTo(n){page=Math.max(0,Math.min(slides.length-1,n));renderComic();tone(360+page*85,.1)}\n function begin(){screen.classList.add(\"hidden\");document.removeEventListener(\"keydown\",onKey,true);tone(660,.16);if(audio&&audio.state===\"running\")audio.close().catch(()=>{});Ge(\"Départ de zéro ! Suivez Lyra : touchez une case vide de la grille 8×8 pour construire votre premier bâtiment 3D.\",\"good\")}\n function onKey(e){if(screen.classList.contains(\"hidden\"))return;if(e.key===\"ArrowLeft\"){e.preventDefault();goTo(page-1)}else if(e.key===\"ArrowRight\"||e.key===\"Enter\"){e.preventDefault();page===slides.length-1?begin():goTo(page+1)}else if(e.key===\"Escape\"){e.preventDefault();begin()}}\n prev.addEventListener(\"click\",()=>goTo(page-1));next.addEventListener(\"click\",()=>page===slides.length-1?begin():goTo(page+1));dots.addEventListener(\"click\",e=>{const b=e.target.closest(\"[data-page]\");if(b)goTo(Number(b.dataset.page))});sound.addEventListener(\"click\",()=>{muted=!muted;sound.textContent=muted?\"♫ Son : Muet\":\"♫ Son : Activé\";sound.setAttribute(\"aria-pressed\",String(!muted));if(!muted)tone(520,.1)});start.addEventListener(\"click\",begin);document.addEventListener(\"keydown\",onKey,true);screen.classList.remove(\"hidden\");renderComic()\n}", "interactive comic prologue")
replace_once(".prol-start-btn{width:100%;padding:12px 16px;font-size:14px;border-radius:11px}", ".prol-start-btn{width:100%;padding:12px 16px;font-size:14px;border-radius:11px}\n.comic-card{width:min(620px,95vw);padding:clamp(14px,3vw,24px);background:linear-gradient(155deg,#15253af7,#080f1cfb 78%);box-shadow:0 24px 80px #000b,inset 0 1px #fff3;animation:comic-rise .45s cubic-bezier(.2,.8,.2,1) both}\n.comic-heading h2{font-size:clamp(17px,3.8vw,23px);line-height:1.2;margin:5px 0 8px}.comic-era{font-size:10px;font-weight:900;letter-spacing:1.8px;color:#75dff2}\n.comic-frame{position:relative;min-height:clamp(250px,40vh,390px);overflow:hidden;border:1px solid #d9b25f88;border-radius:13px;background:linear-gradient(180deg,#172e4a 0%,#304b66 44%,#a56b3e 100%);box-shadow:inset 0 0 50px #07111b99;text-align:left;padding:16px;display:flex;flex-direction:column;justify-content:flex-end;isolation:isolate}\n.comic-art{position:absolute;inset:0;z-index:-1;overflow:hidden;background:radial-gradient(ellipse at 75% 22%,#ffd98566 0 7%,transparent 8%),linear-gradient(160deg,transparent 55%,#111d2a 56%);opacity:.95}\n.comic-sigil{position:absolute;top:13%;left:17%;font-size:clamp(38px,9vw,76px);color:#ffe8a6;text-shadow:0 0 28px #ffbd52;animation:comic-glow 3s ease-in-out infinite}\n.comic-sun{position:absolute;width:26vw;height:26vw;max-width:180px;max-height:180px;min-width:100px;min-height:100px;border-radius:50%;right:12%;top:12%;background:radial-gradient(circle,#fff0bd,#ffbd5b 48%,#ed784c88 70%,transparent 72%)}\n.comic-mountains{position:absolute;left:-10%;right:-10%;bottom:22%;height:43%;background:linear-gradient(145deg,transparent 0 18%,#26364a 18.5% 35%,transparent 35.5%),linear-gradient(35deg,transparent 0 35%,#17283a 35.5% 58%,transparent 58.5%);filter:drop-shadow(0 10px 12px #080e18)}\n.comic-frame-no{position:absolute;top:12px;left:14px;font-size:9px;font-weight:900;letter-spacing:1.5px;color:#ffe4a1}\n.comic-caption{font-size:clamp(12px,2.7vw,15px);font-weight:900;letter-spacing:1.1px;text-transform:uppercase;color:#ffe7a9;text-shadow:0 2px 6px #000;margin-bottom:8px}\n.comic-copy{font-size:clamp(13px,2.8vw,16px);line-height:1.55;color:#fff;text-shadow:0 2px 5px #000;background:linear-gradient(90deg,#09121de8,#09121dbb);border-left:3px solid #f1c96e;border-radius:0 8px 8px 0;padding:12px 14px}\n.comic-enter{animation:comic-copy-in .35s ease both}.comic-dots{display:flex;justify-content:center;gap:10px;padding:13px 0 8px}\n.comic-dot{width:24px;height:24px;border:0;border-radius:50%;background:transparent;display:grid;place-items:center;cursor:pointer}.comic-dot span{width:9px;height:9px;border-radius:50%;background:#526176;transition:all .2s}\n.comic-dot.is-active span{width:22px;border-radius:8px;background:#ffdc8a;box-shadow:0 0 13px #ffca64}.comic-dot.is-done span{background:#62d9b1;box-shadow:0 0 8px #62d9b188}.comic-dot.is-locked span{background:#526176}\n.comic-controls{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px}.comic-controls .btn{min-width:0;padding:10px 6px;font-size:11px}.comic-controls button:disabled{opacity:.35;cursor:not-allowed}\n.comic-start{margin-top:10px}.comic-hint{margin-top:9px;color:#8fa4ba;font-size:9px;letter-spacing:.3px}\n@keyframes comic-rise{from{opacity:0;transform:translateY(16px) scale(.98)}to{opacity:1;transform:none}}@keyframes comic-copy-in{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}@keyframes comic-glow{0%,100%{opacity:.65;transform:scale(.96)}50%{opacity:1;transform:scale(1.05)}}\n@media(max-width:520px){.comic-card{max-height:94dvh;overflow-y:auto}.comic-frame{min-height:250px}.comic-controls{gap:5px}.comic-controls .btn{font-size:10px}.comic-copy{padding:10px 11px}}", "interactive comic styles")

path.write_text(html, encoding="utf-8")
print("Correctifs appliqués; bloc GLB et registre des modèles préservés.")
