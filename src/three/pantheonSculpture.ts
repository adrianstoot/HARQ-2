import * as THREE from 'three';
import type { PantheonMat } from './pantheonDetails';

// Silhouettes digitised in the image plane, at 768 units across (500 for Joseph, Anastasius and Rasio).
// Cross sections are [elevation in photo, left, right, axial radius, depth].
// The last two dimensions are estimates. Parts overlap in depth and do
// not rotate to face the camera. See public/assets/pantheon/CREDITS.md.
type Section = [number, number, number, number, number];
type Model = { height: number; top: number; base: number; x: number; width: number; parts: Section[][] };

const models: Record<string, Model> = {
  // Survey at 500 units across. The palms and the outstretched hands
  // are separate volumes, with their own space between stem and sleeve.
  anastasius: {
    height:745,top:52,base:695,x:255,width:1,parts:[
      [[52,260,271,1,1],[59,240,281,18,3],[75,226,298,31,9],[95,232,300,35,12],
      [119,232,290,31,17],[145,225,282,29,14],[157,211,295,36,2],[176,182,323,57,0],
      [204,154,341,74,0],[238,153,347,74,4],[283,175,365,69,4],[330,168,353,74,9],
      [387,146,340,86,11],[430,132,343,86,17],[478,145,355,76,15],[532,156,368,73,4],
      [549,178,357,79,0],[601,186,382,82,2],[638,186,411,76,4],[656,183,400,72,8],
      [676,184,343,69,1],[690,209,329,56,0],[695,238,310,25,0]],
      [[196,160,169,6,-5],[214,146,193,25,3],[231,109,191,35,8],[253,118,184,33,12],[272,148,174,11,12]],
      [[178,95,98,1,18],[188,77,98,8,24],[203,72,111,14,30],[216,69,109,17,28],[236,72,95,10,22],[242,83,91,5,21]],
      [[55,70,72,1,16],[85,68,84,8,18],[135,98,115,8,15],[162,99,117,6,14],[198,92,102,4,16],
      [235,88,108,7,23],[278,97,118,8,23],[331,119,135,6,29],[375,140,151,5,26],[392,154,158,2,20]],
      [[196,124,128,1,27],[216,109,117,4,27],[242,102,107,2,26],[266,104,108,2,25]],
      [[219,299,314,13,39],[248,278,339,31,46],[272,259,323,37,62],[294,215,305,36,78],
      [307,209,277,28,85],[318,223,248,8,84]],
      [[280,197,208,3,111],[291,170,231,15,113],[298,158,227,17,115],[309,157,212,15,114],[321,179,187,4,112]],
      [[637,349,362,7,40],[653,344,378,21,55],[667,346,383,26,55],[679,357,372,5,54]],
      [[664,242,255,9,38],[681,228,260,24,51],[692,224,262,23,56],[695,234,254,5,53]],
    ]
  },
  rasio: {
    height:667,top:118,base:595,x:283,width:1,parts:[
      [[118,292,304,2,2],[125,282,316,14,2],[143,272,324,21,8],[160,267,328,26,12],
      [177,275,323,24,10],[191,280,317,23,1],[199,256,331,33,0],[222,210,358,55,0],
      [255,227,368,64,5],[299,233,357,60,8],[341,239,372,68,4],[367,254,378,71,7],
      [412,238,386,71,13],[464,236,383,63,5],[480,248,372,57,1],[548,246,371,65,1],
      [577,230,375,65,1],[586,228,362,58,4],[593,280,318,12,8]],
      [[191,157,169,6,20],[212,160,187,17,26],[228,166,224,22,22],[252,181,232,29,23],[267,190,224,13,21],[272,203,210,4,17]],
      [[155,143,147,2,31],[165,120,157,8,38],[179,123,164,13,41],[188,139,166,12,38],[197,158,167,6,37],[203,160,166,3,32]],
      [[213,343,351,7,-4],[244,340,374,24,3],[269,343,387,21,5],[310,375,402,17,10],[330,382,407,12,20],[348,394,411,7,18],[355,397,405,4,15]],
      [[163,352,355,1,21],[199,365,378,4,24],[234,380,403,7,26],[266,390,405,6,32],[322,392,401,4,33],
      [366,392,403,4,28],[394,388,417,8,22],[397,402,409,2,22]],
      [[194,404,406,1,23],[215,395,403,4,23],[252,394,401,3,27],[271,396,400,2,26]],
      [[564,290,300,3,21],[579,282,310,19,32],[591,281,309,17,39],[595,286,303,7,38]],
    ]
  },
  // Pixel coordinates on Jebulon's 500px plate. Distinct masses for the
  // child, plinth, lower leg, raised hand, staff and lily.
  joseph: {
    height:689,top:103,base:652,x:248,width:1,parts:[
      [[178,249,258,2,7],[184,241,269,11,8],[191,237,281,18,10],[200,236,288,23,10],[216,236,287,25,12],
      [230,239,284,24,12],[245,246,283,22,10],[255,251,282,18,7],[262,253,287,15,4],[274,246,301,20,0],[288,216,329,40,0],
      [302,198,354,48,0],[319,183,371,51,0],[355,192,387,54,1],[390,194,387,52,3],[414,192,386,59,8],
      [447,184,369,72,8],[481,188,371,81,12],[517,199,346,75,12],[564,207,336,56,8],
      [608,230,335,51,2],[638,240,324,37,5],[652,234,322,25,5]],
      [[264,174,183,3,47],[274,162,192,17,51],[290,153,194,21,55],[309,162,186,14,55],
      [320,161,185,12,52],[334,127,210,29,53],[360,143,218,36,55],[388,126,228,41,57],
      [419,139,220,43,59],[442,132,215,42,62],[481,122,221,48,62],[532,117,199,36,60],[550,111,193,23,54]],
      [[549,106,200,39,55],[562,101,204,43,55],[579,106,199,41,55],[588,110,197,35,55],[652,110,197,35,55]],
      [[266,104,109,2,64],[277,97,115,7,66],[285,95,116,8,66],[298,99,108,5,62],[305,94,110,8,60],[323,93,115,11,57],[332,94,134,14,57],[344,96,152,16,56],[352,102,151,15,55],[356,123,148,11,51]],
      [[428,314,346,20,50],[447,308,365,33,60],[481,313,375,37,63],[539,326,379,28,63],
       [586,333,376,22,62],[608,342,360,14,68],[619,342,374,12,78],[628,326,373,22,66],[652,324,372,22,66]],
      [[241,387,396,4,50],[250,385,405,11,56],[262,384,403,12,59],[272,377,403,15,61],[287,374,408,16,61],[315,371,411,16,58],[330,351,403,19,51],[352,342,391,20,43],[366,355,378,11,34]],
      [[169,397,407,5,56],[212,392,406,7,56],[243,387,399,7,54],[323,375,383,5,55],[360,369,378,5,61],[441,356,364,4,53]],
      [[145,399,409,4,56],[153,381,420,12,57],[163,381,417,16,58],[179,383,414,14,57],[188,391,408,10,56],[200,396,404,5,56]],
      [[105,390,394,2,53],[111,387,403,7,53],[120,397,412,8,53],[129,410,421,5,53],[153,407,411,2,53]],
      [[114,420,425,2,56],[125,406,434,9,57],[135,402,437,10,57],[142,411,425,7,57],[154,405,412,3,57]],
      [[125,375,379,2,55],[132,372,389,7,55],[142,387,397,6,55],[160,396,403,5,56]],
      [[149,436,439,2,56],[157,429,444,8,56],[165,406,448,6,56],[173,423,447,5,56],[181,440,445,2,56]],
      [[145,377,381,2,53],[153,371,388,6,54],[164,365,397,7,54],[170,363,383,4,55],[176,358,366,2,55]],
      [[367,154,211,12,86],[391,129,231,20,90],[402,144,246,18,92],[412,188,238,12,91],[417,218,228,4,90]],
    ]
  },
  madonna: {
    height: 1156, top: 35, base: 587, x: 375, width: .90,
    parts: [
      // Lorenzetto's mantle and the rock under the lifted foot.
      [[35,346,361,6,9],[39,336,370,15,10],[47,328,379,23,11],[60,321,384,29,12],
       [73,317,381,29,12],[82,315,382,30,11],[98,308,373,26,8],[111,301,357,24,2],
       [119,290,357,28,2],[133,282,360,38,0],[150,279,375,43,0],[179,274,400,54,1],
       [205,271,399,58,0],[223,271,399,56,-1],[249,275,408,53,0],[267,274,422,56,1],
       [290,268,436,61,1],[311,266,451,62,1],[327,269,455,65,3],[340,276,461,65,5],
       [358,279,465,63,5],[380,274,469,57,4],[412,269,475,55,0],[455,264,488,55,-1],
       [466,269,480,55,-2],[490,264,482,55,-3],[508,271,478,54,-3],
       [531,273,481,54,-3],[537,286,482,55,-3],[553,286,485,54,-1],[563,289,480,55,-1],
       [575,301,473,53,-1],[587,302,471,53,-1]],
      [[549,479,489,9,23],[557,462,511,28,23],[567,442,509,32,18],[575,424,516,34,11],[587,419,512,41,9]],
      // The child's torso, head, legs, the supporting and reaching arms.
      [[89,417,424,5,50],[92,412,434,12,50],[101,407,440,17,51],[111,404,442,19,51],
       [120,405,440,18,50],[126,409,438,17,48],[134,405,442,16,50],[154,406,447,17,53],
       [171,412,448,19,56],[186,410,454,20,57],[199,402,461,21,56],[213,402,452,20,57],
       [233,405,438,16,54],[259,412,435,10,57],[271,415,433,8,56],[277,417,431,5,56]],
      [[187,448,455,5,68],[192,438,461,12,68],[203,432,458,13,70],[230,434,451,10,72],
       [246,432,444,8,74],[253,434,447,8,74],[261,434,452,8,73],[265,440,450,6,73]],
      [[125,427,435,5,71],[132,411,443,10,71],[140,389,439,12,70],[150,407,434,9,70]],
      [[130,350,354,5,31],[136,354,419,8,33],[141,361,422,8,34],[145,376,416,7,34],[149,385,407,5,34]],
      [[126,428,434,5,78],[136,415,445,12,79],[148,409,438,14,80],
       [157,359,429,14,79],[166,337,420,18,77],[176,346,408,18,75],[188,373,394,9,70]],
    ],
  },
  anne: {
    height: 1152, top: 407, base: 981, x: 357, width: .97,
    parts: [
      [[407,388,393,5,11],[419,374,412,18,11],[440,362,422,28,14],[464,353,422,30,14],
       [485,337,427,33,10],[498,319,438,42,6],[513,325,443,48,2],[534,310,447,53,0],
       [569,280,463,57,0],[591,258,473,57,0],[609,247,478,57,0],[625,239,461,56,0],
       [648,233,464,61,0],[662,254,464,58,0],[685,273,454,56,0],[717,309,457,53,0],
       [797,307,458,53,0],[855,310,450,56,0],[936,315,435,55,0],[966,314,454,60,0],[981,306,474,60,0]],
      [[625,292,303,7,71],[633,282,312,17,71],[651,277,315,20,72],[666,283,310,17,72],
       [675,280,319,18,70],[696,262,340,24,70],[726,246,354,30,71],[745,241,361,29,71],
       [760,237,353,26,71],[779,236,351,26,70],[809,242,338,28,69],[857,254,339,28,66],
       [880,260,337,26,65],[919,257,334,27,64],[967,257,335,29,63],[981,250,341,32,63]],
    ],
  },
  agnes: {
    height: 1450, top: 171, base: 1411, x: 407, width: 1.006,
    parts: [
      [[171,341,370,20,20],[178,326,393,45,21],[196,298,413,68,22],[217,284,445,72,24],
       [239,280,458,80,24],[266,288,463,80,24],[291,305,440,72,24],[320,323,422,62,23],
       [343,348,435,54,17],[364,349,480,65,11],[393,282,568,84,6],[425,244,611,111,3],
       [463,219,631,119,1],[508,190,645,122,1],[551,171,623,125,1],[602,158,615,121,1],
       [657,185,616,119,1],[684,195,653,107,0],[730,212,676,119,2],[764,199,678,123,4],
       [804,213,679,119,4],[841,226,678,118,5],[893,236,666,118,4],[989,236,620,113,3],
       [1051,239,623,105,1],[1090,237,600,108,0],[1114,235,560,106,0],[1129,232,595,106,0],
       [1154,236,558,105,0],[1200,241,549,110,1],[1258,243,527,112,0],[1299,233,503,114,1],
       [1333,229,500,118,1],[1360,207,501,115,3],[1385,178,502,119,6],[1402,154,504,121,9],[1411,152,508,125,10]],
      // Lamb and palm attribute.
      [[1188,585,611,11,54],[1199,571,627,30,55],[1220,563,648,42,56],[1243,557,641,44,55],
       [1261,570,638,40,52],[1295,545,640,45,50],[1332,516,643,51,50],[1370,510,640,50,53],
       [1400,516,648,43,53],[1411,530,652,42,52]],
      [[415,746,758,4,125],[427,721,756,8,126],[461,681,743,11,127],[504,640,715,14,129],
       [540,613,693,17,131],[604,591,668,17,130],[672,583,614,17,128],[700,579,601,12,125],
       [781,563,578,11,125],[852,538,549,7,125]],
    ],
  },
};

export function portraitSculpture(name: string, map: THREE.Texture, mat: PantheonMat) {
  const model = models[name];
  const joseph=name==='joseph';
  const agnes=name==='agnes';
  const survey500=joseph||name==='anastasius'||name==='rasio';
  const geometry = new THREE.BufferGeometry();
  const positions: number[] = [], uv: number[] = [], colors: number[] = [], indices: number[] = [];
  const step = 1.77 / (model.base - model.top);
  const relief = (x: number, y: number, dx: number, dy: number, x0: number, y0: number) =>
    Math.exp(-(((x-x0)/dx)**2 + ((y-y0)/dy)**2));
  for (const [part, rings] of model.parts.entries()) {
    const n = part === 0 ? 136 : 52;
    const rows = Math.max(12, Math.ceil(278 * step * (rings[rings.length-1][0] - rings[0][0]) / 1.77));
    let segment = 0;
    for (let j = 0; j <= rows; j++) {
      const y = THREE.MathUtils.lerp(rings[0][0], rings[rings.length-1][0], j / rows);
      while (segment < rings.length-2 && rings[segment+1][0] < y) segment++;
      const l = rings[segment], r = rings[segment+1];
      const at = (i: number) => THREE.MathUtils.lerp(l[i],r[i],(y-l[0])/(r[0]-l[0]));
      const left = at(1), right = at(2), radius = at(3), center = at(4);
      for (let i = 0; i < n; i++) {
        const a = i * Math.PI * 2 / n;
        const x = THREE.MathUtils.lerp(left, right, .5 + .5*Math.sin(a));
        const f = Math.cos(a);
        const t = (y-model.top)/(model.base-model.top);
        let z = center + radius*f;
        if (part === 0 && f > 0) {
          if (name === 'madonna') {
            z += f*(39*relief(x,y,45,64,425,323) + 18*relief(x,y,32,36,320,158)
              + 13*relief(x,y,13,15,377,78) - 13*relief(x,y,22,32,386,224));
          } else if (name === 'anne') {
            z += f*(21*relief(x,y,45,33,382,565) + 22*relief(x,y,27,116,426,814)
              + 11*relief(x,y,13,13,387,444));
          } else if(name==='joseph'){
            z+=f*(4*relief(x,y,5,8,250,218)+2*relief(x,y,13,6,253,207)
              - 1.4*relief(x,y,6,3,259,214)-1.4*relief(x,y,4,3,244,215)+4*relief(x,y,13,12,252,238));
          } else if(name==='anastasius'){
            z+=f*(9*relief(x,y,7,13,259,106)+9*relief(x,y,24,21,248,137)+29*relief(x,y,38,77,199,418));
          } else if(name==='rasio'){
            z+=f*(9*relief(x,y,6,9,274,157)+8*relief(x,y,14,22,278,175)+22*relief(x,y,34,48,288,399));
          } else if(name==="agnes") {
            z+=f*(16*relief(x,y,12,19,316,274)-8*relief(x,y,11,7,336,259)+9*relief(x,y,23,10,337,245));
            z += f*(59*relief(x,y,72,157,301,971) + 33*relief(x,y,99,66,325,572));
          }
        }
        z += radius*(survey500?.014:.041)*Math.sin(16*a + 3*t + .64*Math.cos(21*a-9*t)) * THREE.MathUtils.smoothstep(t, .11, .33);
        const depth = z*step;
        // Correct for the elevated niche when reprojecting from below.
        const dx = (x-model.x) * model.width;
        if(agnes){
          // Inverse perspective at the chapel axis. Keep the frontal plate
          // registered across the face, folded mantle, palm and lamb.
          const ratio=1-depth*1.831/5.35*(1-THREE.MathUtils.smoothstep(t,.84,1));
          const offset=(3.17-2.802)/1.831;
          positions.push(dx*step*ratio,offset+((model.base-y)*step-offset)*ratio,depth);
        }else if(survey500){
          // Project from a fixed viewing station at the altar. The relief keeps
          // its parallax while the fingers and staff meet the folds of the cloak.
          const ratio=1-depth*(joseph?1.883/5.75:1.831/5)*(1-THREE.MathUtils.smoothstep(t,.79,1));
          const offset=joseph?(2.66-1.66)/1.883:(4.25-2.802)/1.831;
          positions.push(dx*step*ratio,offset+((model.base-y)*step-offset)*ratio,depth);
        }else positions.push(dx*step*(1+.11*(.5-t)),(model.base-y)*step-depth*(.12+.36*(1-t)),depth);
        uv.push(x/(survey500?500:768), 1-y/model.height);
        const loss = (.4 + .6*THREE.MathUtils.smoothstep(f,-.09,.5)) * (name==='madonna' ? 1.21 - .43*t : 1);
        const lift=joseph ? (part===0 ? 1+.16*(1-THREE.MathUtils.smoothstep(y,245,325)) : part>=6 && part<13 ? .54 : 1) : 1;
        colors.push(lift*loss*.7,lift*loss*.55,lift*loss*.395);
        if (j === rows) continue;
        const k = positions.length/3-1, next = i===n-1 ? k-n+1 : k+1;
        indices.push(k,k+n,next, next,k+n,next+n);
      }
    }
  }
  geometry.setIndex(indices);
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geometry.computeVertexNormals();
  const marble = mat('aediculae',null,{map,roughness:.7,side:THREE.DoubleSide});
  marble.vertexColors = true;
  if(agnes||joseph){
    marble.bumpMap=map;
    marble.bumpScale=.003;
  }
  marble.customProgramCacheKey=()=>agnes?'agnes-plate':joseph?'joseph-plate':'niche-plate';
  // Preserve medium-scale folds in the silhouette and finer carving in
  // the normal perturbation. Balance the original stone's uneven lighting.
  marble.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader.replace('#include <common>', `
      #include <common>
      uniform sampler2D profileMap;
    `).replace('#include <begin_vertex>', `
      #include <begin_vertex>
      #ifdef USE_MAP
        float fine = textureLod(profileMap, uv, 1.8).g;
        float broad = textureLod(profileMap, uv, 4.8).g;
        transformed += normal * clamp((fine-broad)*.021, -.007, .007);
      #endif
    `);
    shader.uniforms.profileMap = { value: map };
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
      #ifdef USE_MAP
        vec3 samplePhoto = texture2D(map,vMapUv).rgb;
        float value = dot(samplePhoto,vec3(.27,.58,.15));
        float local = textureLod(map,vMapUv,5.).g;
        float textureValue = pow(clamp(value/(.11+.78*local),0.,1.24),.92);
        float micro = value-textureLod(map,vMapUv,3.).g;
        textureValue = max(.035,textureValue + clamp(micro*.95,-.22,.22));
        ${agnes||joseph?`
          // Retain broad light and dark shapes from the carving, including
          // shadows that describe eyes, fingers and the hem of the cloak.
          float lift = ${agnes?'1.03':'1.38'};
          vec3 marbleTone=mix(vec3(value),samplePhoto,.67);
          vec3 pigment=pow(marbleTone,vec3(${agnes?'1.11':'.88'}))*lift;
          ${joseph?`
            // Preserve the eye sockets and beard in the shadow of the hood.
            vec2 head=(vMapUv-vec2(.521,.683))*vec2(16.1,13.2);
            float mask=1.-smoothstep(.72,1.42,length(head));
            vec3 localTone=vec3(clamp((value-.54*local)*3.3+.088,.044,.52));
            pigment=mix(mix(vec3(dot(pigment,vec3(.28,.61,.11))),pigment,.38),localTone,mask);
            diffuseColor.rgb *= .036 + pigment*.39;
          `:'diffuseColor.rgb *= .106 + pigment*.58;'}
          totalEmissiveRadiance += (pigment*.88+vec3(clamp(micro*.286,-.025,.045)))*vColor.rgb;
        `:`diffuseColor.rgb *= mix(vec3(value),samplePhoto,.33)*.27 + textureValue*vec3(.76,.78,.79) + .021;`}
      #endif
    `);
  };
  return new THREE.Mesh(geometry,marble);
}
