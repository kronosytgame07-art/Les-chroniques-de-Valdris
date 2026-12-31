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

# Next safe gameplay/mobile fixes.
replace_once('touchez une dalle lumineuse « + » (ou le bouton « Construire »)','touchez une case vide de la grille 8×8 (ou le bouton « Construire »)',"tutorial grid instruction")
replace_once('window.addEventListener("pointerup",s=>{if(Ss){Ss=!1;return}if(!Z.dragging)return;const e=Z.dragMoved;Z.dragging=!1,!(e||s.button===2||!Ln)&&ud(s.clientX,s.clientY)});Cs.addEventListener("touchstart"',
'window.addEventListener("pointerup",s=>{if(Ss){Ss=!1;return}if(!Z.dragging)return;const e=Z.dragMoved;Z.dragging=!1,!(e||s.button===2||!Ln)&&ud(s.clientX,s.clientY)});window.addEventListener("pointercancel",()=>{Z.dragging=!1,Ss=!1,Z.pinchDist=0});Cs.addEventListener("touchcancel",()=>{Z.dragging=!1,Ss=!1,Z.pinchDist=0},{passive:!0});Cs.addEventListener("touchstart"', "touch cancellation")
replace_once('i.shadow.mapSize.set(512,512)','i.shadow.mapSize.set(1024,1024)',"shadow map resolution")
replace_once('ei.shadowMap.type=el;','ei.shadowMap.type=_d;',"soft shadow filtering")
replace_once('Ee.update(Cn,O.time)','Ee.update(Cn,O.time,i)',"building update delta")
replace_once('update(e){const t=window.innerWidth,n=window.innerHeight;this.buildings.forEach','update(e,elapsed=0,delta=0){const t=window.innerWidth,n=window.innerHeight;this.buildings.forEach',"building update signature")

path.write_text(html, encoding="utf-8")
print("Correctifs appliqués; bloc GLB et registre des modèles préservés.")
