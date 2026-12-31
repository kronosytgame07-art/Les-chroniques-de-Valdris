from pathlib import Path
import re

path = Path("chroniques_de_valdris_3d.html")
html = path.read_text(encoding="utf-8")
original = html

def replace_once(old, new, label):
    global html
    count = html.count(old)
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

path.write_text(html, encoding="utf-8")
print("Correctifs appliqués; bloc GLB et registre des modèles préservés.")
