import * as THREE from 'three';
import type { PantheonMat } from './pantheonDetails';
import type { PantheonTextureLibrary } from './pantheonTextures';

// Photographic control points in the original plates. Units are pixels
// at the widths below. Y increases down the image, local +Z faces the room.
const plates = {
  monaldi:[385,626], benaglia:[385,556],
  order:[1200,900], aedicule:[1052,789], chapelRoyal:[1060,596.25],
  sarcophagus:[530,815], scripture:[500,662], agnes:[306,578], joseph:[306,422],
  josephAltar:[476,825], tomb:[430,573.333], pavonazzetto:[1,1]
} as const;
type Plate=keyof typeof plates;
type Patch=[number,number,number,number] | [number,number,number,number,number,number,number,number];
type Shape=(x:number,y:number)=>number;
const mix=THREE.MathUtils.lerp;
const gaussian=(x:number,w:number)=>Math.exp(-x*x/(w*w));
const half=[-1,1];
export function createSurvey(textures:PantheonTextureLibrary, mat:PantheonMat) {
  const finishes=new Map<string,THREE.MeshStandardMaterial>();
  function stone(id:Plate,light=.59,tint=0xffffff,element='niches'){
    const key=[id,light,tint,element].join('-');
    const existing=finishes.get(key);
    if(existing)return existing;
    const map=id==='pavonazzetto'?textures.pavonazzetto.map:textures.artwork[id]??textures.portraits[id];
    const m=mat(element,null,{map,roughness:.64,side:THREE.FrontSide});
    // The photographs already carry indirect illumination. Retain the
    // relief from local light without doubling its full diffuse response.
    m.color.set(tint).multiplyScalar(.43);
    m.emissiveMap=map;
    m.emissive.set(tint).multiplyScalar(light);
    m.bumpMap=map;
    m.bumpScale=.004;
    // The diffuse term still responds to the moving oculus light. Reduce
    // colour contrast on long shafts only, preserving the carved shadows.
    const fluted=id==='order'&&(light===.405||light===.39||light===.58);
    const gilt=id==='chapelRoyal';
    const cap=id==='order'&&light===.51;
    const marble=id==='pavonazzetto';
    m.customProgramCacheKey=()=>fluted?'slab-shaft':gilt?'slab-royal':marble?'slab-marble':cap?'acanthus':'slab';
    m.onBeforeCompile=shader=>{
      shader.vertexShader='varying vec3 slabPoint;\n'+shader.vertexShader.replace(
        '#include <project_vertex>',`
          #include <project_vertex>
          vec4 slab=vec4(transformed,1.);
          #ifdef USE_INSTANCING
            slab=instanceMatrix*slab;
          #endif
          slabPoint=(modelMatrix*slab).xyz;
        `);
      shader.uniforms.surfaceGrain={value:textures.artwork.Marble010_Color};
      shader.fragmentShader='varying vec3 slabPoint; uniform sampler2D surfaceGrain;\n'+shader.fragmentShader.replace(
        '#include <opaque_fragment>',`
          float h=slabPoint.y;
          float under=exp(-abs(10.65-h)*1.57);
          float groundShade=exp(-max(0.,h-.12)*2.1);
          float warm=smoothstep(20.3,24.,length(slabPoint.xz))*smoothstep(3.,9.,h);
          float pool=.5+.5*cos(.75*slabPoint.x+.29*slabPoint.z+.28*h);
          ${fluted?`
            float lum=dot(outgoingLight,vec3(.28,.61,.11));
            vec3 travertine=vec3(1.097,.98,.915);
            outgoingLight=mix(outgoingLight,travertine*(.09+.78*lum),.56);
            #ifdef USE_COLOR
              outgoingLight*=.45+.57*vColor.rgb;
            #endif
            vec2 cut=vec2(dot(slabPoint.xz,vec2(.81,.55))+.28*h,h-.31*slabPoint.x);
            vec3 grain=texture2D(surfaceGrain,cut*.219).rgb;
            float fine=dot(grain,vec3(.29,.57,.14));
            outgoingLight=mix(outgoingLight,travertine*(.26+.26*fine),.115);
            outgoingLight*=.92+.19*fine;
            vec3 nw=inverseTransformDirection(normal,viewMatrix);
            float rim=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.);
            outgoingLight+=vec3(.049,.031,.023)*pool;
            outgoingLight+=vec3(.151,.073,.02)*rim*(.37+pool)*smoothstep(3.,10.,h);
            outgoingLight*=vec3(1.04,.98,.94)*(.85+.2*max(0.,dot(nw,normalize(vec3(.6,.65,.32)))));
          `:cap?`
            outgoingLight=mix(outgoingLight,vec3(.65,.56,.47),.057)*1.57;
          `:marble?`
            float lum=dot(outgoingLight,vec3(.29,.57,.14));
            outgoingLight=vec3(1.02,.985,.99)*(.08+.89*pow(max(lum,.002),.88));
            outgoingLight*=.69+.31*smoothstep(.03,.24,min(h,2.14-h));
          `:gilt?`
            float gold=smoothstep(7.05,8.01,h)*(1.-smoothstep(9.59,10.8,h));
            vec3 bounce=vec3(1.04,.98,.89)*dot(outgoingLight,vec3(.27,.57,.16));
            outgoingLight=mix(outgoingLight,bounce,.08+.29*gold);
            outgoingLight*=1.+1.06*gold;
            outgoingLight+=vec3(.075,.034,.013)*gold;
          `:''}
          float glow=exp(-.51*pow(abs(h-9.09),2.))*warm;
          outgoingLight+=glow*vec3(.31,.132,.029);
          outgoingLight*=mix(vec3(.94,.955,1.04),vec3(1.16,1.015,.82),warm);
          outgoingLight*=max(.25,.89+.12*pool-.32*under-.55*groundShade);
          #include <opaque_fragment>
        `);
    };
    finishes.set(key,m);
    return m;
  }
  function panel(g:THREE.Group,id:Plate,patch:Patch,
    x:number,y:number,z:number,w:number,h:number,light=.59,shape?:Shape,
    tint=0xffffff,element='niches'){
    const [iw,ih]=plates[id];
    const [a,b,c,d]=patch;
    // Top left, top right, bottom right, bottom left, or a rectangle.
    const corners=patch.length===4?[a,b,c,b,c,d,a,d]:patch;
    const segments=shape?(id==='chapelRoyal'&&h<=2.2?16:56):6;
    const geo=new THREE.PlaneGeometry(w,h,segments,shape?segments:8);
    const {position,uv}=geo.attributes;
    for(let i=0;i<uv.count;i++){
      const u=uv.getX(i),v=1-uv.getY(i);
      // Opposite edges of each side relief have unequal apparent heights.
      // Use reciprocal depth to undo the foreshortening of the far edge.
      const left=corners[7]-corners[1],right=corners[5]-corners[3];
      const t=id==='monaldi'||id==='benaglia'?u*left/mix(right,left,u):u;
      const px=mix(mix(corners[0],corners[2],t),mix(corners[6],corners[4],t),v);
      const py=mix(mix(corners[1],corners[3],t),mix(corners[7],corners[5],t),v);
      uv.setXY(i,px/iw,1-py/ih);
      if(shape){
        const edge=id==='order'||id==='aedicule'?THREE.MathUtils.smoothstep(Math.min(u,1-u,v,1-v),.04,.15):1;
        position.setZ(i,edge*shape(u-.5,.5-v));
      }
    }
    if(shape)geo.computeVertexNormals();
    const m=new THREE.Mesh(geo,stone(id,light,tint,element));
    m.position.set(x,y,z);
    g.add(m);
    return m;
  }

  // Cylindrical registration. Two full-length monoliths from the chapel
  // of the Crucifix. The lower repair and the fluted portion meet at
  // the measured horizontal joint. The back shares the same stone cut.
  function shaft(source:THREE.BufferGeometry,right:boolean,small=false){
    const geo=source.clone();
    const {position:p,uv}=geo.attributes;
    for(let i=0;i<p.count;i++){
      const t=small?p.getY(i)/3.82:p.getY(i)/8.95+.5;
      const sine=p.getX(i)/Math.max(.0001,Math.hypot(p.getX(i),p.getZ(i)));
      if(small){
        const cx=right?mix(746,712,t):mix(334,354,t);
        uv.setXY(i,(cx+mix(28,21,t)*sine)/1052,1-mix(694,290,t)/789);
      }else{
        const f=t/(.872+.128*t);
        const cx=right?mix(790,747,f):mix(534,527,f);
        uv.setXY(i,(cx+mix(38,28,f)*sine)/1200,1-mix(right?751:763,171,f)/900);
      }
    }
    return geo;
  }

  function capital(g:THREE.Group){
    const cap=g.children[0] as THREE.Mesh<THREE.BufferGeometry,THREE.MeshStandardMaterial>;
    cap.geometry=cap.geometry.clone();
    const {position:p,uv}=cap.geometry.attributes;
    for(let i=0;i<p.count;i++){
      const t=p.getY(i),f=p.getX(i)/Math.max(Math.abs(p.getX(i)),Math.abs(p.getZ(i)),.001);
      uv.setXY(i,(526+f*(30+16*t))/1200,1-(162-83*t)/900);
    }
    cap.material=stone('order',.51,0xfffcf4);
    cap.material.vertexColors=true;
  }

  function pilaster(g:THREE.Group,x:number,z:number){
    const source:Patch=x<0?[924,145,991,139,1043,497,972,501]:[281,144,353,148,337,511,261,508];
    // Map to a ribbed face set in front of the rectangular return.
    const face=panel(g,'order',source,x,4.99,z+.202,1.15,9.33,.58,
      u=>.014+.038*Math.pow(.5+.5*Math.cos((u+.5)*Math.PI*16),3));
    face.receiveShadow=true;
    const cross:Patch=x<0?[977,507,1040,504,1057,626,995,632]:[266,517,326,518,317,648,258,644];
    panel(g,'order',cross,x,3.54,z+.257,.873,1.82,.46,
      (u,v)=>.094*gaussian(v-.259,.21)+.063*gaussian(v+.222,.128)*gaussian(u,.29));
  }

  const backing=mat('niches',textures.pavonazzetto,{roughness:.54,bumpScale:.004});
  function inlays(g:THREE.Group,index:number,side:number){
    // A medallion belongs to the thin upper register, clear of the cornice.
    // The circular inlay is flush with the slab. The ovals below are recesses.
    const s=side;
    const face=new THREE.Group();
    face.position.set(s*2.713,0,.293);
    face.rotation.y=-s*.129;
    g.add(face);
    // Back each face with a return to the cylindrical drum. Terminate
    // the veneer above a continuous plinth and recessed bronze fillet.
    const core=new THREE.Mesh(new THREE.BoxGeometry(1.342,9.21,.321),backing);
    core.position.set(0,4.633,-.206);
    face.add(core);
    const base=new THREE.Mesh(new THREE.BoxGeometry(1.386,.284,.45),backing);
    base.position.set(0,.141,-.145);
    face.add(base);
    const block=(patch:Patch,y:number,h:number,w=1.328,light=.59,depth?:Shape)=>
      panel(face,'order',patch,0,y,.003,w,h,light,depth);
    // Set the disk into its own square slab. Only the breccia is sampled
    // through the circular cut, leaving the neighbouring pediment in 3D.
    block([124,107,190,115,184,126,126,118],8.324,1.913,1.493,.49);
    panel(face,'order',[1057,59,1117,48,1127,114,1067,124],0,8.324,.009,1.356,1.768,.38);
    const disk=new THREE.CircleGeometry(.576,80);
    const uv=disk.attributes.uv;
    for(let i=0;i<uv.count;i++){
      const u=uv.getX(i)*2-1,v=uv.getY(i)*2-1;
      uv.setXY(i,(1074+42*u-6*v)/1200,1-(191-36*v-7*u)/900);
    }
    const inlay=new THREE.Mesh(disk,stone('order',.48));
    inlay.position.set(0,8.463,.018);
    face.add(inlay);
    panel(face,'aedicule',[220,172,284,174,283,265,207,260],0,6.872,.003,1.355,1.012,.245);
    block([169,340,246,346,244,392,162,386],6.018,.719);
    block([162,391,246,398,244,412,158,407],5.603,.114);
    if(index===6||index===5){
      const bust=index===6&&s<0;
      const isRaphael=index===5&&s===-1;
      const curve=(u:number,v:number)=>{
        const rr=Math.hypot(u/.448,v/.417);
        const rim=.049*gaussian(rr-.957,.075);
        const recess=-.039*Math.max(0,1-rr*rr);
        const mass=.139*gaussian(u,.166)*gaussian(v-.087,.123)+.167*gaussian(u,.27)*gaussian(v+.095,.117);
        return rim+recess+(bust?mass:0);
      };
      if(bust)panel(face,'aedicule',[211,379,316,381,304,578,190,570],0,4.548,.009,1.334,2.01,.46,curve);
      else if(!isRaphael)block([165,405,248,411,237,556,142,549],4.548,2.01,1.334,.63,curve);
      else block([1054,400,1117,387,1133,524,1067,527],4.548,2.01);
      if(bust||isRaphael)block([156,551,237,558,233,633,139,621],3.08,.94);
      else block([1077,538,1143,527,1154,600,1089,603],3.08,.94);
    }else{
      block([1054,401,1116,391,1135,522,1073,530],4.548,2.01);
      block([1076,536,1141,528,1153,594,1086,597],3.08,.94);
    }
    block([151,635,226,636,225,672,143,672],2.359,.515);
    panel(face,'pavonazzetto',side>0?[.11,.25,.585,.9]:[.97,.16,.5,.81],0,1.195,.003,1.343,1.842,.59);
  }

  function aedicule(g:THREE.Group,index:number){
    for(const s of half)inlays(g,index,s);
    // Mottled green revetment and the warm stone reveal around the shrine.
    // These parts sit behind the forward colonnette, with a deeper soffit.
    for(const side of half){
      const texture:Patch=side<0?[406,320,439,321,435,732,399,732]:[623,317,650,317,672,730,641,730];
      panel(g,'aedicule',texture,side*1.164,4.745,.553,.261,4.268,.53,undefined,0xfffcf5,'aediculae');
    }
    panel(g,'aedicule',[410,310,649,312,650,342,409,341],0,6.966,.556,2.573,.281,.62,undefined,0xffffff,'aediculae');
    panel(g,'aedicule',[346,154,724,158,731,183,337,177],0,7.608,1.521,4,.365,.54,undefined,0xffffff,'aediculae');
    panel(g,'aedicule',[315,116,757,119,739,146,328,143],0,7.869,1.703,4.24,.208,.74,undefined,0xfff8ec,'aediculae');
    panel(g,'aedicule',[351,194,714,198,708,212,362,207],0,7.253,1.54,4.047,.212,.53,undefined,0xfff9f0,'aediculae');
    if(index===6){
      panel(g,'aedicule',[451,349,618,350,616,402,451,402],0,4.747,.223,2.07,3.966,.47,undefined,0xfff9e9,'aediculae');
    }
  }

  function joseph(g:THREE.Group){
    const relief=(u:number,v:number)=>.089*gaussian(v,.28)+.027*Math.cos(v*68);
    // Broken pediment, coloured uprights, inscription and altar front.
    panel(g,'josephAltar',[116,264,341,312],0,6.571,-2.409,3.692,.737,.44,relief);
    for(const s of half){
      const cut:Patch=s<0?[127,235,180,216,180,264,113,268]:[278,218,329,231,345,267,277,265];
      panel(g,'josephAltar',cut,s*1.35,7.197,-2.47,.982,.592,.51,relief);
    }
    for(const s of half){
      const cut:Patch=s<0?[126,313,164,315,159,538,120,537]:[294,312,334,309,340,540,296,538];
      panel(g,'josephAltar',cut,s*1.471,3.828,-2.529,.646,4.542,.51,(u)=>.046*gaussian(u,.24));
    }
    panel(g,'josephAltar',[182,151,274,218],0,8.225,-3.24,2.225,1.132,.41);
    panel(g,'josephAltar',[188,82,269,126],0,9.842,-3.288,1.897,.942,.58);
    panel(g,'josephAltar',[111,645,351,728],0,.769,-1.538,3.422,1.417,.42,relief);
    panel(g,'josephAltar',[148,546,312,565],0,1.802,-2.331,3.143,.365,.54);
  }
  function royalWall(g:THREE.Group,angle:number){
    // Nine radial panels in the chapel. Each strip is bowed to the same
    // ellipse, so the roundels follow the wall without free-standing discs.
    const royal=angle===270;
    for(let i=-4;i<=4;i++){
      const p=new THREE.Group();
      // Same parametrisation for every patch, including the inscription.
      // Shared endpoints prevent cracks and overlaps at oblique view angles.
      const strip=(patch:Patch,y:number,h:number,l:number,relief?:Shape,id:Plate='chapelRoyal')=>{
        const tile=panel(p,id,patch,0,y,0,1,h,l,relief??(()=>0));
        const geo=tile.geometry;
        const pos=geo.attributes.position;
        for(let n=0;n<pos.count;n++){
          const a=(i+pos.getX(n))*Math.PI/9;
          const depth=pos.getZ(n);
          pos.setXYZ(n,(4.086-depth)*Math.sin(a),pos.getY(n),-.143-(3.51-depth)*Math.cos(a));
        }
        geo.computeVertexNormals();
      };
      strip(i%2?[476,57,501,98]:[533,56,553,99],9.975,1.414,.58);
      if(i===0){
        strip([452,115,472,176],8.404,1.732,.53);
        const emblem=new THREE.CircleGeometry(.535,80);
        const {position,uv}=emblem.attributes;
        for(let n=0;n<position.count;n++){
          const u=uv.getX(n)*2-1,v=uv.getY(n)*2-1;
          const a=position.getX(n)/4.086;
          position.setXYZ(n,4.074*Math.sin(a),position.getY(n),-.143-3.498*Math.cos(a));
          uv.setXY(n,(215.4+13.67*u)/430,1-(104.4-15.09*v-3.43*u)/573.333);
        }
        emblem.computeVertexNormals();
        const seal=new THREE.Mesh(emblem,stone('tomb',.51));
        seal.position.y=8.404;
        p.add(seal);
      }
      else if(Math.abs(i)===3)strip(i<0?[277,53,335,81,335,148,275,121]:[699,86,757,56,762,123,701,151],8.404,1.732,.59);
      else strip(i%2?[451,115,471,176]:[562,114,588,175],8.404,1.732,.51);
      strip([449,183,486,230],7.078,.92,.47);
      if(royal){
        // Use the stone cut at metre scale rather than enlarging the
        // narrow area between the barrier and the ledge in the photograph.
        const u=.433*(i+4);
        strip([u,.12,u+.433,.766],1.059,2.118,.62,undefined,'pavonazzetto');
        strip([655,376,754,371,756,417,656,420],2.515,.794,.73);
        if(Math.abs(i)===2){
          // The two flanking figures are bronze reliefs. Follow the heads,
          // wings, torsos and folds individually rather than repeating saints.
          const left=i<0;
          const ref:Patch=left?[324,217,388,229,379,372,321,369]:[646,228,703,215,712,371,655,373];
          strip(ref,4.765,3.706,1.38,(u,v)=>{
            const x=left?u:-u;
            const face=.21*gaussian(x-.16,.118)*gaussian(v-.302,.075);
            const arm=.11*gaussian(x+.017,.215)*gaussian(v-.136,.075);
            const drape=.176*gaussian(x-.067,.275)*gaussian(v+.105,.386);
            const wing=.1*gaussian(x+.253,.088)*gaussian(v-.216,.227);
            return face+arm+drape+wing;
          });
        }else if(Math.abs(i)>2){
          strip(i<0?[272,207,316,218,306,365,254,369]:[715,212,754,201,773,360,726,370],4.765,3.706,.72);
        }else{
          const section=264+i*74;
          strip([section-37,96,section+37,245],4.765,3.706,1.09,
            (_,v)=>.063*gaussian(v-.326,.135),'sarcophagus');
        }
      }
      g.add(p);
    }
  }

  function urn(g:THREE.Group,plum:THREE.Material,onyx:THREE.Material){
    // Stepped base, carved porphyry body, rolled rim, bronze lid and crown.
    // Dimensions use the clear span between the royal chapel's columns.
    const steps=[
      [2.251,1.85,.012,.137],[2.12,1.769,.137,.183],[1.992,1.616,.183,.309],
      [2.035,1.673,.309,.359],[1.666,1.396,.359,.451],[1.566,1.328,.451,.56],
      [1.476,1.211,.56,.643],[1.367,1.12,.643,.687],[1.25,1.04,.687,.751],
      [1.172,.992,.751,1.618],[1.256,1.026,1.618,1.674],[1.328,1.132,1.674,1.725],
      [1.418,1.182,1.725,1.788],[1.188,1.025,1.788,1.866],[1.112,.948,1.866,1.92]
    ];
    steps.forEach(([w,d,b,t],i)=>{
      const piece=new THREE.Mesh(new THREE.BoxGeometry(w,t-b,d),i<2||i===13?onyx:plum);
      piece.position.set(0,(b+t)*.5,.112);
      g.add(piece);
    });
    const body=(u:number,v:number)=>{
      const a=Math.abs(u),y=v+.5;
      const lion=.107*gaussian(a-.391,.103)*gaussian(y-.598,.192);
      const braid=.052*gaussian(y-.39-a*.57,.07)*gaussian(a-.23,.179);
      const wreath=.091*gaussian(u,.156)*gaussian(y-.179,.278);
      return lion+braid+wreath;
    };
    const carving=panel(g,'sarcophagus',[200,350,323,350,322,444,201,444],0,1.184,.615,1.181,.875,.84,body);
    // Folliate masks project past the jambs. Keep the stone silhouette
    // around the cheeks and the shoulders, with the wall clear behind.
    const {position:facePos,uv:coords}=carving.geometry.attributes;
    for(let k=0;k<facePos.count;k++){
      const v=facePos.getY(k)/.875+.5;
      const extent=.176*gaussian(v-.583,.143);
      const u=facePos.getX(k)/1.181;
      facePos.setX(k,u*(1.181+extent));
      coords.setX(k,coords.getX(k)+extent*u*100/530);
    }
    carving.geometry.computeVertexNormals();
    panel(g,'sarcophagus',[200,320,322,343],0,1.745,.707,1.41,.148,.77);
    const laurel=new THREE.CylinderGeometry(.238,.213,.127,40,1,false);
    laurel.rotateX(Math.PI*.5);laurel.scale(1,1.27,1);
    const wreath=new THREE.Mesh(laurel,onyx);
    wreath.position.set(0,.761,.687);
    g.add(wreath);
    const flowers=new THREE.CircleGeometry(.227,64);
    const cut=flowers.attributes.uv;
    for(let i=0;i<cut.count;i++)cut.setXY(i,(121+25*cut.getX(i))/430,1-(381-39*cut.getY(i))/573.333);
    flowers.scale(1,1.27,1);
    const emblem=new THREE.Mesh(flowers,stone('tomb',1.32));
    emblem.position.set(0,.761,.754);
    g.add(emblem);
    const lid=new THREE.LatheGeometry([[0,1.918],[.423,1.918],[.462,1.981],[.512,2.027],[.516,2.114],
      [.469,2.166],[.372,2.196],[.222,2.222],[.122,2.254],[0,2.267]].map(q=>new THREE.Vector2(...q)),96);
    const {position,uv}=lid.attributes;
    for(let k=0;k<uv.count;k++)uv.setXY(k,(262+position.getX(k)*97)/530,1-(308-(position.getY(k)-1.918)*139)/815);
    const cover=new THREE.Mesh(lid,stone('sarcophagus',.76));
    cover.position.z=.112;
    cover.scale.z=.82;
    g.add(cover);
    const crown=new THREE.Mesh(new THREE.TorusGeometry(.144,.026,10,40),onyx);
    crown.rotation.x=Math.PI/2;
    crown.position.set(0,2.253,.112);
    g.add(crown);
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6;
      const ball=new THREE.Mesh(new THREE.SphereGeometry(.023,8,6),onyx);
      ball.position.set(.142*Math.sin(a),2.289,.112+.142*Math.cos(a));
      g.add(ball);
    }
  }
  // Side elevations of the Virtuosi chapel. Shallow lobes in metres at
  // the heads, drapery and foliage. Taper into the stone at the frame.
  function relief(wall:THREE.Group,side:number){
    const dream=side<0;
    const contours=dream
      ? [[-.29,.38,.16,.09,.047],[-.12,.32,.13,.09,.047],[-.05,.17,.13,.082,.094],
         [-.23,.20,.16,.11,.053],[.13,.19,.15,.09,.062],[.103,.019,.13,.08,.096],
         [-.09,-.128,.21,.115,.076],[.109,-.206,.29,.12,.064],[.17,-.28,.19,.117,.052]]
      : [[-.03,.36,.33,.13,.059],[.037,.18,.118,.074,.096],[.199,-.043,.18,.18,.078],
         [-.248,.021,.129,.072,.097],[-.224,-.126,.115,.054,.107],[-.206,-.23,.187,.105,.087],
         [-.387,-.14,.11,.139,.043],[.079,-.26,.126,.184,.073]];
    panel(wall,dream?'benaglia':'monaldi',
      dream?[86,33,254,157,266,552,86,536]:[97,112,335,0,335,564,97,614],
      0,4.52,.044,2.64,4.18,.39,(u,v)=>{
        const edge=THREE.MathUtils.smoothstep(.5-Math.max(Math.abs(u),Math.abs(v)),0,.091);
        return edge*contours.reduce((z,[x,y,w,h,t])=>z+t*gaussian(u-x,w)*gaussian(v-y,h),.006);
      },0xfff0d7);
    if(dream)panel(wall,'scripture',[79,239,109,266,109,300,79,281],0,8.225,.059,2.59,1.14,.46);
  }

  return {relief,panel,stone,shaft,capital,pilaster,aedicule,royalWall,urn,joseph};
}
