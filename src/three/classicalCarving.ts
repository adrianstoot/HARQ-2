import * as THREE from 'three';
import { mergeSafe } from './colosseumGeometry';

type Pt = [number,number,number];
const circle = Math.PI * 2;

// Sculptures use local +Z as the viewing side and local Y=0 at the feet.
// The contours are reconstructions for reading at architectural scale.
export function carvedFigure(height: number, pose = 0, simplified = false) {
  const parts: THREE.BufferGeometry[] = [];
  function oval(r: Pt, centre: Pt, tilt = 0) {
    const g = new THREE.SphereGeometry(1, simplified ? 6 : 12, simplified ? 4 : 9);
    g.scale(...r).rotateZ(tilt).translate(...centre);
    parts.push(g);
  }
  function limb(a: Pt, b: Pt, low: number, high: number) {
    const v = new THREE.Vector3(...a), w = new THREE.Vector3(...b);
    const geo = new THREE.CylinderGeometry(high, low, v.distanceTo(w), simplified ? 6 : 10, 1, true);
    geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 1, 0), w.clone().sub(v).normalize()));
    const m = v.lerp(w, .5);
    parts.push(geo.translate(m.x, m.y, m.z));
  }
  const stride = pose % 2 ? 1 : -1;
  const raised = pose % 3;
  const profile = [
    [.14, .028], [.147, .072], [.128, .18], [.129, .30], [.127, .395],
    [.121, .484], [.103, .541], [.096, .555], [.135, .567], [.144, .59],
    [.116, .634], [.104, .646], [.122, .704], [.146, .762], [.13, .80],
    [.073, .833], [.042, .843],
  ].map(([x,y])=>new THREE.Vector2(x,y));
  const body = new THREE.LatheGeometry(profile, simplified ? 24 : 72);
  const p = body.attributes.position;
  for (let i=0;i<p.count;i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const a = Math.atan2(x,z);
    const pleat = (1 + Math.cos(a * (simplified ? 8 : 16) + y * 1.8 + .26 * Math.sin(17*y + 2*a))) ** 2;
    const r = 1 - .047 * pleat + .034 * Math.sin(a * 5 + y * 3);
    const support = Math.sin(Math.PI*y/.85);
    p.setXYZ(i, x*r + stride*.026*support, y + .021 * Math.sin(2*a + 4*y) * support,
      z*r*.706 + .031*Math.max(0, z/.14)*Math.exp(-((y-.266)**2)/.012)*Math.max(0,x*stride/.12));
  }
  body.computeVertexNormals();
  parts.push(body);
  limb([0,.81,0],[0,.889,.004],.046,.036);
  oval([.059,.078,.062],[0,.915,.011],stride*.07);
  oval([.068,.068,.071],[0,.941,-.012]);
  oval([.013,.018,.016],[0,.906,.066]);
  for (const sign of [-1,1]) {
    const arm = (raised===1 && sign===stride);
    const elbow: Pt = [sign*(arm?.209:.154),arm?.72:.619,.006];
    const hand: Pt = [sign*(arm?.243:raised===2?.093:.143),arm?.846:raised===2?.676:.471,arm?.099:.085];
    limb([.111*sign,.785,0],elbow,.046,.031);
    limb(elbow,hand,.031,.021);
    oval([.028,.04,.025],hand,-sign*.12);
    oval([.046,.026,.084],[sign*.064,.027,sign===stride?.07:.031]);
    if (simplified) continue;
    oval([.047,.062,.047],[.12*sign,.773,.002],sign*.214);
    oval([.020,.007,.008],[.025*sign,.924,.065],sign*.077);
    oval([.014,.016,.009],[.025*sign,.915,.060]);
    oval([.017,.005,.006],[0,.884,.066]);
    for (let k=0;k<6;k++) {
      const t=k*.31;
      oval([.015,.021,.017],[sign*Math.sin(t)*.059,.97-.029*t*t,Math.cos(t)*.066-.003]);
    }
    oval([.029,.074,.035],[sign*.052,.859,-.047]);
  }
  if (!simplified) {
    for(let i=0;i<5;i++){
      const path = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-stride*.124,.794-i*.013,0),
        new THREE.Vector3(-stride*.047,.713-i*.015,.088),
        new THREE.Vector3(stride*.092,.693-i*.02,.062),
        new THREE.Vector3(stride*.128,.714-i*.02,.006)]);
      parts.push(new THREE.TubeGeometry(path,10,.0115,5));
    }
  }
  return mergeSafe(parts).scale(height,height,height);
}

// Palmette in the XY plane. Each leaf has a distinct pointed, ridged face.
export function palmette(height:number) {
  const parts:THREE.BufferGeometry[]=[];
  for(let i=-5;i<=5;i++){
    const angle=i*.243, h=height*(.84-Math.abs(i)*.047);
    const blade=new THREE.SphereGeometry(1,8,7);
    blade.scale(.062*height,h/2,.055*height).translate(0,h/2,0).rotateZ(angle).translate(0,.15*height,0);
    parts.push(blade);
  }
  for(const s of [-1,1]) parts.push(new THREE.TorusGeometry(.117*height,.034*height,6,16)
    .translate(s*.127*height,.135*height,.026*height));
  return mergeSafe(parts);
}
