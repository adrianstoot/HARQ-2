// Adaptado de adrianstoot/Ronchamp, visita.js · 224ae59. Ejes locales Z arriba.
export const common = `
uniform float time, eye, ev;
uniform sampler2D sky, inside, shade;
uniform highp sampler3D agx;
uniform vec3 sun,localEye;
vec2 pano(vec3 d){
 return vec2(atan(d.x,d.y)*.15915494+.5,.5-asin(clamp(d.z,-1.,1.))*.31830989);
}
vec3 worldLight(vec3 d){
 return 6.5*pow(texture2D(sky,pano(d)).rgb,vec3(2.63158));
}
vec3 exposure(vec3 c){
 vec3 uv=pow(clamp(c*ev/16.,0.,1.),vec3(.25));
 return texture(agx,(.5+uv*47.)/48.).rgb;
}
vec3 groundLight(vec2 p){
 vec3 baked=texture2D(shade,vec2(.5)+(p-vec2(5.,0.))*vec2(1.,-1.)/130.).rgb;
 return 3.*baked*baked;
}
float hash(vec2 p){
 vec3 q=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
 q+=dot(q,q.yzx+33.33);
 return fract((q.x+q.y)*q.z);
}
float noise(vec2 p){
 vec2 a=floor(p),u=fract(p);
 u=u*u*(3.-2.*u);
 return mix(mix(hash(a),hash(a+vec2(1.,0.)),u.x),mix(hash(a+vec2(0.,1.)),hash(a+1.),u.x),u.y);
}
vec3 atmosphere(vec3 c,float d){
 return mix(c,vec3(.60,.68,.77),1.-exp(-.000017*max(0.,d-17.)*max(0.,d-17.)));
}
`;
export const vertex = `
uniform float lift;
attribute float surface;
attribute vec3 base, indirect;
attribute vec2 atlas;
varying vec3 wp, wn, pigment, fill;
varying vec2 lightUV;
flat varying int id;
void main(){
 id=int(surface+.5);
 pigment=base;
 fill=indirect;
 vec3 world=(modelMatrix*vec4(position,1.)).xyz;
 wp=vec3(world.x,-world.z,world.y-lift);
 vec3 norm=mat3(modelMatrix)*normal; wn=vec3(norm.x,-norm.z,norm.y);
 lightUV=atlas;
 gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}`;
export const surface = common + `
uniform sampler2D light, lime, wall, roof, wood, stone, detail;
uniform float hingeAngle, clay, selected, cut, plan, lift;
uniform vec3 warmth;
varying vec3 wp,wn,pigment,fill;
varying vec2 lightUV;
flat varying int id;
vec3 reflectRoom(vec3 r,float gloss){
 // Parallax-corrected reflection in the nave.
 vec3 box=mix(vec3(-10.,-1.6,.06),vec3(16.,11.3,6.8),step(vec3(0.),r));
 vec3 dist=(box-wp)/(r+vec3(.00001));
 vec3 q=wp+max(0.,min(min(dist.x,dist.y),dist.z))*r-vec3(5.28,5.1,1.58);
 vec3 c=texture2D(inside,pano(normalize(q)),gloss).rgb;
 return 4.*pow(c,vec3(2.63158));
}
void main(){
 if(wp.y<cut||wp.z+lift>plan) discard;
 vec3 n=normalize(wn), view=normalize(localEye-wp);
 if(dot(n,view)<0.) n=-n;
 vec3 a=abs(n);
 vec3 c=pigment;
 vec2 plane=(a.z>max(a.x,a.y))?wp.xy:vec2(a.x>a.y?wp.y:wp.x,wp.z);
 vec2 coords=vec2(plane.x,-plane.y);
 vec3 irradiance=fill;
 if(lightUV.x>0.){
  vec3 coef=texture2D(light,lightUV,-.45).rgb;
  irradiance=4.*pow(coef,vec3(2.8169014));
 }
 float ndv=clamp(dot(n,view),0.,1.);
 vec3 refl=reflect(-view,n);
 float fres=.04+.96*pow(1.-ndv,5.);
 float sunDot=max(0.,dot(sun,n));
 float inner=smoothstep(-3.,.5,wp.y)*(1.-smoothstep(15.8,16.9,wp.x));
 vec3 spec=vec3(0.);
 float tooth=texture2D(lime,coords/1.53).r-.588;
 float grain=noise(coords*5.)-.5;
 float patina=noise(coords*.79+grain*.19)-.5;
 if(id<3){
  float age=texture2D(wall,coords/4.).g-.51;
  float ageFactor=mix(1.,.51,inner*eye);
  float zGround=mix(.41,.41-.049*clamp(wp.x,0.,13.),inner*eye);
  float weathering=noise(vec2(plane.x*3.,wp.z*1.1))-.5;
  float foot=max(0.,wp.z-zGround);
  float darkBase=1.-(.28+.16*weathering)*exp(-foot*6.2)-.13*exp(-foot*58.);
  float plaster=texture2D(detail,coords/2.6,-.36).r-.5;
  float pitting=texture2D(detail,coords/.87).r-.5;
  c*=1.+(plaster*.88+pitting*.46)*(.54+.58*sunDot);
  c*=mix(vec3(.84,.80,.69),vec3(1.),smoothstep(0.,.33,foot+weathering*.13));
  c*=darkBase*(1.+(patina*.108+grain*.055+age*.44)*ageFactor+tooth*.6);
  c*=1.+.19*(texture2D(lime,coords*.95+plane*.13).r-.586);
  if(id==0&&eye>.2){
   vec3 indirectSoft=texture2D(light,lightUV,1.8).rgb;
   if(lightUV.x>0.)irradiance=mix(irradiance,pow(indirectSoft,vec3(2.8169014))*4.,.36*eye);
  }
  if(id==0&&wp.x>-.8&&wp.x<13.23&&wp.y<-.104*wp.x-.04&&wp.y>-.104*wp.x-3.94+.35*wp.z)irradiance=max(irradiance,vec3(.078,.073,.065)*(.83+.16*n.z));
  if(id==1) c*=1.-smoothstep(17.,20.2,wp.z)*(.25+.52*noise(coords*vec2(3.2,.36)));
  spec=vec3(.009*fres)*irradiance;
 }else if(id==12||id==3){
  vec2 texcoord=id==12&&a.z>.47?vec2(wp.x,-wp.y):coords;
  vec3 boards=texture2D(roof,texcoord/3.9,-.35).rgb;
  boards*=1.+(texture2D(detail,texcoord/3.9).b-.5)*.51;
  if(id==12){
   float join=texcoord.x/.115;
   float gap=abs(fract(join+.5)-.5);
   float line=1.-smoothstep(.0,max(.028,fwidth(join)),gap);
   float plank=hash(vec2(floor(join),0.));
   c=pow(boards,vec3(2.18))*vec3(.85,.89,.97)*(.79+.39*plank)*(.98+patina*.7+tooth*.31);
   c*=1.-.26*line*(1.-smoothstep(.1,.55,fwidth(join)));
   float boardEnd=abs(fract(texcoord.y/2.42+plank*.6)-.5);
   c*=.98+.09*noise(vec2(texcoord.x*18.,texcoord.y*.84))-.22*(1.-smoothstep(.0,.004,boardEnd));
   if(a.z<.7)c*=1.-.30*noise(vec2(texcoord.x*4.,wp.z*.64));
   float aggregate=texture2D(stone,texcoord/3.2).g-.42;
   float grey=dot(c,vec3(.21,.72,.07));
   c=mix(c,vec3(.96,.95,.93)*(.064+.61*grey+aggregate*.17+tooth*.07),.88);
   if(lightUV.x<0.&&fill.r>.99){
    vec2 joints=abs(fract(wp.xy/vec2(2.4,1.2)+.5)-.5);
    float seam=1.-smoothstep(.0,.005,min(joints.x,joints.y));
    c=vec3(.247,.24,.231)*(.91+.42*patina+aggregate*.69+tooth*.39-.135*seam);
    irradiance=vec3(.33,.35,.37)+sunDot*vec3(1.42,1.34,1.21);
   }
  }else c*=.98+1.55*(boards.g-.41)+grain*.23+tooth*.47;
 }else if(id==11||id==5||id==4){
  vec3 tex=texture2D(stone,coords/4.4).rgb;
  if(id==11){
   c*=vec3(.84,.84,.83)+.89*(tex.g-.425)+.075*grain;
   spec=reflectRoom(refl+vec3(tooth*.021),3.7)*fres*(.26+.53*tex.g)*.62;
   if(a.z>.94&&wp.z<.51){
    vec2 joint=abs(fract(wp.xy/vec2(1.13,.698)+.5)-.5)*vec2(1.13,.698);
    c*=1.-.23*(1.-smoothstep(.001,.006,min(joint.x,joint.y)));
   }
  }else c*=1.+.88*(tex.g-.424)+.16*grain+.39*tooth;
  if(id==5&&wp.z>.405&&wp.z<.416&&wp.y< -2.05&&wp.x<-.92&&wp.x> -4.74){
   float skyFactor=smoothstep(0.,1.4,-wp.y-2.);
   vec2 panel=vec2(cos(hingeAngle),sin(hingeAngle));
   vec2 d=wp.xy-vec2(-2.766,-1.965);
   float across=abs(dot(vec2(-panel.y,panel.x),d));
   float along=abs(dot(panel,d));
   float contact=exp(-5.*length(vec2(across,max(0.,along-1.62))));
   irradiance=max(irradiance,mix(vec3(.21,.22,.24),vec3(.86,.78,.65),skyFactor)*(1.-eye));
   // Remove the static door silhouette and trace the sun to the moving panel.
   vec2 axis=vec2(-panel.y,panel.x);
   float t=-dot(axis,d)/min(-.001,dot(axis,sun.xy));
   float width=abs(dot(panel,d+sun.xy*t));
   float occlusion=(1.-smoothstep(1.59,1.66,width))*smoothstep(-.02,.04,t)*(1.-smoothstep(2.93,3.01,t*sun.z));
   float reveal=smoothstep(.04,.21,-d.y);
   float wallShadow=smoothstep(1.58,1.71,d.x+(-1.92-d.y)*sun.x/sun.y);
   vec3 day=mix(vec3(.48,.49,.50),vec3(1.76,1.58,1.38),1.-wallShadow);
   irradiance=mix(irradiance,day,reveal*(1.-eye));
   irradiance*=(1.-.56*contact)*(1.-.47*occlusion);
  }
 }else if(id==9){
  vec3 timber=texture2D(wood,vec2(-wp.y,wp.z+wp.x)*.39).rgb;
  c=pow(timber,vec3(2.14))*vec3(.87,.64,.56)+vec3(.011,.005,.002);
  spec=reflectRoom(refl,3.8)*fres*.45;
  c*=vec3(.89,.99,1.04);
 }else if(id==7||id==6){
  spec=reflectRoom(refl,1.2)*mix(vec3(.35),c,.62);
 }else if(id==23){
  c=vec3(8.,3.2,.63)*(1.+.14*sin(time*6.+wp.y*12.));
  irradiance=vec3(1.);
 }else if(id==30||id==31||id>=45&&id<=50){
  if(id==31&&eye<.08)discard;
  float glint=max(0.,dot(refl,sun));
  float back=smoothstep(.0,.93,eye);
  float flux=id==31?4.7:id==30?6.:id==45?1.98:.88;
  if(id==45&&wp.x>15.9&&wp.z>3.9&&wp.z<5.35&&abs(wp.y-2.41)<.67&&wp.x<16.8)discard;
  vec3 outdoor=c*(id==45?.028:.72)+worldLight(refl)*(.043+.41*fres);
  c=mix(outdoor,c*flux*(.85+.22*patina),back);
  if(wp.y>15.45&&wp.x>7.8&&wp.x<11.5)c=vec3(.041,.062,.07)+worldLight(refl)*.18;
  irradiance=vec3(1.);
 }else if(id>=64){
  c*=.976+.078*grain+.09*tooth;
  irradiance=mix(vec3(.42,.51,.64)+sunDot*vec3(1.82,1.65,1.33),vec3(.18,.16,.135),eye);
  spec=mix(worldLight(refl)*.42,reflectRoom(refl,1.2),eye)*fres;
 }else if(id==15){
  c+=vec3(.55,.17,.0);
 }
 if(id<=5||id==12){
  float ambient=.212+.149*max(n.z,0.)+.058*max(.0,n.x)+.046*smoothstep(.35,6.,wp.z);
  vec3 bounce=vec3(ambient)*vec3(1.,.992,.98);
  irradiance=mix(irradiance, max(mix(irradiance,vec3(dot(irradiance,vec3(.25,.62,.13))),.36),bounce),1.-eye);
 }
 // Conserve diffuse bounce from the atlas, vary direct gain and grazing highlights.
 vec3 noon=normalize(vec3(.315,-.803,.506));
 float gain=clamp(sunDot-max(dot(n,noon),0.),-.75,.75);
 irradiance*=warmth*exp2(gain*(1.-eye*.55));
 if(id<4||id==12){
   float relief=texture2D(detail,coords/1.35).b-.5;
   vec2 slope=vec2(dFdx(relief),dFdy(relief));
   irradiance*=1.+.23*clamp(dot(slope,sun.xy),-.45,.45);
 }
 if(id<3&&wp.y>10.9&&n.y>.25&&eye<.2){
   // Diffuse sky on the shaded north face. Suppress the baked streak from
   // the old window and add contact shade at the service stair.
   irradiance=mix(irradiance,min(irradiance,vec3(.36,.374,.39)),smoothstep(.25,.65,n.y));
   float landing=clamp(4.73-.9*max(0.,wp.x-9.5),2.39,4.73)-.857143*max(0.,wp.x-13.33);
   float distanceBelow=landing-wp.z;
   if(wp.x>8.&&wp.x<15.64&&wp.y>15.4&&distanceBelow>0.)
     irradiance*=1.-.53*exp(-1.65*distanceBelow);
 }
 if(id==10&&wp.y>15.45&&wp.x>7.8){
   c*=.93+tooth*.27+.12*grain;
   spec=worldLight(refl)*fres*.36;
 }
 if(id==3&&wp.x< -11.2&&wp.z<2.6){
    float facing=dot(n,normalize(vec3(.4,.1,1.)));
    irradiance*=.68+.54*max(.0,facing);
    float ribPhase=fract(atan(wp.y-5.71,wp.x+13.35)*11.46);
    float rib=1.-smoothstep(.0,max(.022,fwidth(ribPhase)),abs(ribPhase-.5));
    float form=smoothstep(2.18,2.37,length(wp.xy-vec2(-13.35,5.71)))*(1.-abs(n.z));
    c*=(.73+.21*smoothstep(.4,.9,wp.z))*(1.+patina*.18-form*(rib*.33-.12*grain));
 }
 if(clay>.5){c=vec3(.69,.64,.54);spec=vec3(0.);irradiance=vec3(.24+.27*max(n.z,0.)+sunDot*.81)*(.72+.28*min(irradiance,vec3(1.)));}
 c=mix(c,vec3(.96,.54,.16),.32*selected);
 vec3 rgb=c*max(irradiance,vec3(.019))+spec;
 gl_FragColor=vec4(exposure(rgb),1.);
}`;
export const field = `
varying vec3 wp;
varying vec2 trail;
void main(){
 wp=position;
 trail=uv;
 gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);
}`;
export const grass = common + `
uniform sampler2D grass,gravel,turf,border,detail,trackMap;
uniform float studio;
varying vec3 wp;
varying vec2 trail;
void main(){
 vec2 p=wp.xy;
 vec3 edge=texture2D(border,vec2(.5)+(p-vec2(5.,0.))/52.).rgb;
 if(max(edge.r,edge.g)>.48)discard;
 float patchy=noise(.63*p)*.55+noise(p*1.72)*.32+.13*noise(p*4.3);
 vec2 alternate=mat2(.707,.707,-.707,.707)*p;
 vec3 g=texture2D(grass,p/2.67,-.2).rgb;
 vec3 blades=texture2D(turf,alternate/1.82,-.28).rgb;
 vec3 dry=texture2D(grass,vec2(-p.y,p.x)*.59).rgb;
 g=mix(g,dry,.20+.26*noise(p*.34));
 vec3 lawn=pow(g,vec3(2.2))*vec3(.57,.98,.69);
 lawn=mix(lawn,pow(blades,vec3(2.2))*vec3(.229,.51,.297),.24+.32*patchy);
 lawn*=.72+.65*patchy;
 lawn*=mix(vec3(1.,1.,1.),vec3(1.34,1.02,.91),smoothstep(.54,.91,patchy));
 float grit=texture2D(detail,p/2.7,-.45).g-.50;
 vec3 stone=texture2D(gravel,p/2.7,-.32).rgb;
 vec3 sand=texture2D(gravel,alternate/1.72).rgb;
 vec3 path=pow(mix(stone,sand,.18+.18*noise(.57*p)),vec3(2.2))*vec3(.72,.74,.77);
 path*=(.82+.31*patchy)*(1.+grit*1.12);
 float track=texture2D(trackMap,(p-vec2(5.,0.))*8./945.+.5).r+(noise(p*15.)-.5)*.29+(g.r-.409)*.85;
 float fringe=smoothstep(.04,.89,track);
 vec3 albedo=mix(lawn,path,fringe);
 albedo*=1.-.14*max(0.,1.-abs(track-.43)*3.);
 float tank=smoothstep(2.44,2.83,length(p-vec2(-13.35,5.71)));
 float groundAO=(.58+.42*smoothstep(.0,.63,edge.b))*(.36+.64*tank);
 vec3 radiance=albedo*max(vec3(.215,.237,.248),groundLight(p))*groundAO;
 if(studio>.5){float tone=dot(albedo,vec3(.24,.6,.16));radiance=vec3(.79,.71,.61)*(.147+tone*.24+grit*.15)*groundAO*mix(vec3(.41),clamp(groundLight(p),vec3(.25),vec3(.78)),.19);}
 gl_FragColor=vec4(atmosphere(exposure(radiance),length(wp-localEye)),1.);
}`;
export const skyVertex = `
varying vec3 ray;
void main(){
 ray=vec3(position.x,-position.z,position.y);
 gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*position,1.)).xyww;
}`;
export const sky = common + `
varying vec3 ray;
void main(){
 vec3 d=normalize(ray);
 vec3 rgb=worldLight(d)*vec3(.98,1.,1.055);
 rgb+=pow(max(0.,dot(d,sun)),192.)*.25;
 gl_FragColor=vec4(exposure(rgb),1.);
}`;
export const trees = `uniform vec3 localEye;

attribute vec4 root;
attribute vec3 sizeAngle;
varying vec2 tile;
varying float distanceToEye,fade;
uniform float time;
void main(){
 vec2 d=localEye.xy-root.xy;
 float dist=length(d);
 distanceToEye=dist;
 vec2 dir=normalize(d);
 float angle=atan(dir.y,dir.x)+1.195;
 float side=mod(angle*0.63661977+4.,4.);
 float facing=floor(side+.5);
 bool flip=facing>2.5;
 tile=vec2((root.w+(flip?1.-uv.x:uv.x))*.25,((flip?1.:mod(facing,4.))+1.-uv.y)/3.);
 vec3 p=root.xyz;
 p.xy+=vec2(-dir.y,dir.x)*position.x*18.*sizeAngle.x;
 p.z+=(7.4+position.y*18.)*sizeAngle.y;
 p.x+=.10*sin(2.1*time+.51*p.x+.26*p.y)*uv.y*uv.y;
 gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(p,1.);
}`;
export const leaves = common + `
uniform sampler2D forest;
varying vec2 tile;
varying float distanceToEye;
void main(){
 vec2 local=fract(tile*vec2(4.,3.));
 if(min(min(local.x,local.y),min(1.-local.x,1.-local.y))<.0035)discard;
 vec4 sp=texture2D(forest,tile,-.35);
 if(sp.a<.32)discard;
 gl_FragColor=vec4(atmosphere(sp.rgb,distanceToEye),1.);
}`;
