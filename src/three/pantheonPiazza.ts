import * as THREE from 'three';
import type { PantheonTextureLibrary } from './pantheonTextures';

// The street elevations frame the approach from Piazza della Rotonda. Their
// footprints, shutters and storeys are contextual approximations. They are
// independent of the surveyed fabric and omitted in technical views.
export function buildPantheonPiazza(tex: PantheonTextureLibrary) {
  const town = new THREE.Group();
  town.name = 'Piazza della Rotonda';
  let seed = 552;
  const rand = () => (seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296;
  const matrix = new THREE.Matrix4(), local = new THREE.Matrix4();
  const v = new THREE.Vector3();
  type Slot = [THREE.Matrix4, THREE.Color];
  const walls: Slot[] = [], details: Slot[] = [], iron: Slot[] = [];
  function block(x: number,y: number,z: number,w: number,h: number,d: number,color: number,
                 group = details, sway = 0, tone = 1) {
    local.makeRotationY(sway).scale(v.set(w,h,d)).setPosition(x,y,z);
    group.push([new THREE.Matrix4().multiplyMatrices(matrix,local),
      new THREE.Color(color).multiplyScalar(tone)]);
  }
  const ivory = 0xe7d5b9, stone = 0xcaba9e, travertine = 0xc6ac8b, basalt = 0x564f49;
  const shutter = [0x514c38,0x44332b,0x334039,0x54382a,0x353330];
  const pane = [0x38332e,0x23211f,0x414345,0x63544a,0x312c29,0x899093];
  const metal = 0x292b27;
  function house(cx: number, cz: number, angle: number, width: number, storeys: number,
                 count: number, paint: number, style: number) {
    matrix.makeRotationY(angle).setPosition(cx,0,cz);
    const floorH = 3.43 + rand() * .38, base = 4.1 + rand()*.43;
    const H = base + floorH * storeys, pitch = width/count;
    const wood = shutter[style%5], ledge = style%2 ? stone : ivory;
    const wallDepth = 5.7;
    block(0,H/2-.16,-wallDepth/2,width,H+.32,wallDepth,paint,walls);
    block(0,base/2,-.02,width,base,.22,style%3 ? stone : paint,walls,0,.81);
    block(0,.27,.12,width,.65,.25,basalt);
    for(let i=0;i<9;i++) block(0,.62+i*.41,.105,width,.025,.02,basalt);
    for (const [y,w,h,d,c] of [
      [base,.15,.22,.35,ledge],[base+.19,.11,.08,.28,travertine],
      [H-.38,.14,.13,.28,ledge],[H-.06,.24,.14,.57,ivory],[H+.06,.24,.12,.8,stone],
      [H+.17,.39,.11,.88,0x813e24],
    ]) block(0,y,.09,width+w,h,d,c);
    for(let j=0;j<width*2.35;j++) block(-width/2+j/2.35,H-.23,.139,.17,.22,.34,ledge);
    for (let j=0;j<2;j++) {
      const x = width*(rand()-.5)*.8, h = .95+rand()*1.34;
      block(x,H+h/2,-.92,.74,h,.8,paint,walls);
      block(x,H+h,-.92,.83,.21,.97,0x93492b);
      block(x,H+h+.22,-.92,.61,.29,.66,basalt);
      block(x,H+h+.44,-.92,.82,.16,.86,0x97442a);
    }
    for(const s of [-1,1]) {
      block(s*(width/2-.29),H/2,.132,.097,H,.14,0x715741,iron);
      for(let y=.4;y<H-.44;y+=1.67) block(s*(width/2-.29),y,.128,.16,.048,.22,metal,iron);
    }
    for(let i=0;i<count;i++) {
      const x=(i-(count-1)/2)*pitch;
      const shop = i === 0 || rand() < .31;
      const doorW = shop ? Math.min(1.97, pitch*.65) : 1.31, sill = shop ? .013 : 1.39;
      const dh = base-.72-sill;
      block(x,sill+dh/2,.13,doorW+.38,dh+.33,.16,ledge);
      block(x,sill+dh/2,.228,doorW,dh,.05,basalt);
      block(x,sill+dh/2,.27,doorW-.18,dh-.14,.052,0x282320,details,0,.46+rand()*.65);
      block(x,sill+dh+.22,.125,doorW+.62,.15,.37,travertine);
      if(!shop) {
        for(let b=-3;b<=3;b++) block(x+b*.157,sill+dh/2,.34,.026,dh,.026,metal,iron);
      } else {
        for(const y of [.44,dh-.52]) block(x,y,.345,doorW-.03,.092,.03,wood);
        block(x,dh/2,.349,.086,dh,.04,wood);
        block(x,dh+.21,.33,doorW+.49,.28,.13,wood);
      }
    }
    for(let f=0;f<storeys;f++){
      const lo = base+f*floorH;
      if(f===0 || style%2) block(0,lo+.69,.05,width,.102,.2,ledge);
      for(let i=0;i<count;i++) {
        const x=(i-(count-1)/2)*pitch, w=1.13+style%3*.052;
        const h=f===storeys-1 && style%2 ? 1.65 : 2.19, y=lo+.8+h/2;
        const light=.63+rand()*.48;
        block(x,y,.056,w+.33,h+.32,.16,ledge);
        block(x,y,.15,w+.064,h+.068,.047,basalt);
        block(x,y,.182,w,h,.03,pane[Math.floor(rand()*pane.length)],details,0,light);
        block(x,y,.211,.066,h,.066,wood);
        block(x,y+.282,.206,w,.073,.064,wood);
        block(x,y-h/2-.106,.114,w+.53,.13,.37,ledge);
        if(f===0 || style===1){
          block(x,y+h/2+.18,.132,w+.56,.15,.35,ledge);
          block(x,y+h/2+.263,.133,w+.68,.062,.41,ivory);
        }
        for(const s of [-1,1]) {
          const closed=rand()<.25, twist=closed?0:-s*(.04+rand()*.48);
          const sx=x+s*w*(closed?.242:.904), z=closed?.264:.133+Math.abs(twist)*.26;
          block(sx,y,z,w*.49,h,.08,wood,details,twist,light);
          for(let t=-4;t<=4;t++) block(sx,y+t*h/10,z+.046,w*.424,.047,.048,wood,details,twist,light*1.65);
        }
        if(f===0 && (i===1 || i===count-2) && style!==3) {
          block(x,lo+.53,.39,2.52,.185,1.1,ledge);
          for(const s of [-1,1]) block(x+s*.747,lo+.27,.21,.16,.36,.51,stone);
          for(const y of [lo+.75,lo+1.534]) block(x,y,.91,2.36,.063,.071,metal,iron);
          for(let k=-8;k<=8;k++) block(x+k*.14,lo+1.076,.91,.032,.94,.037,metal,iron);
        }
      }
    }
  }
  for(const s of [-1,1]) {
    const rot=-s*Math.PI/2;
    const paints = s === 1 ? [0xde984f,0xd58449,0xe2bf98,0xe2a05c,0xe6b08a,0xdba669] :
      [0xf8c476,0xffac60,0xe7d5bb,0xbc6344,0xf2bc86,0xce7052];
    let begin = -37;
    for(const [j,w] of [19,18,16,24,18,22].entries()) {
      const z=begin+w/2;
      house(s*(35.5+rand()*1.45),z,rot,w,[4,5,4,4,5,4][j],Math.floor(w/3.08),paints[j],j+(s===1?2:0));
      begin+=w;
    }
    house(s*32,-43,0,21,4,6,0xe4ac67,3);
    matrix.makeRotationY(rot).setPosition(s*34.7,0,18);
    block(0,-.038,-.62,125,.192,3.98,0x998e7c);
    block(0,.069,1.27,125,.105,.25,stone);
    // Retaining walls descend alongside the lateral aisles.
    for(let i=0;i<39;i++){
      const t=i/38, turn=.36+t*.23;
      const x = 17.68+12.1*t, z = 46.72-38.2*t+3.46*Math.sin(t*3.14);
      matrix.makeRotationY(rot+s*turn).setPosition(s*x,0,z);
      const h=.44+t*1.76;
      block(0,h/2-.1,0,1.3,h,.58,0x9a6546,walls);
      block(0,h-.046,0,1.34,.154,.711,stone);
      if(i%8===0){
        block(0,h/2+.03,0,.54,h+.25,.79,travertine);
        block(0,h+.153,0,.63,.127,.877,stone);
      }
    }
  }
  function batch(items:Slot[], mat:THREE.MeshStandardMaterial) {
    const boxes = new THREE.InstancedMesh(new THREE.BoxGeometry(),mat,items.length);
    boxes.castShadow = true;
    boxes.receiveShadow = true;
    items.forEach(([mt,color],i)=>{ boxes.setMatrixAt(i,mt); boxes.setColorAt(i,color); });
    town.add(boxes);
  }
  const paint = new THREE.MeshStandardMaterial({map:tex.weather,roughness:.95});
  paint.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
      diffuseColor.rgb *= .71 + .56 * texture2D(map,vMapUv).g;
    `).replace('#include <aomap_fragment>',`
      #include <aomap_fragment>
      reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(.34,.204,.088);
    `);
  };
  batch(walls,paint);
  batch(details,new THREE.MeshStandardMaterial({roughness:.81}));
  batch(iron,new THREE.MeshStandardMaterial({roughness:.48,metalness:.61}));
  return town;
}
