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

