import * as THREE from 'three';
export type Point = [number,number,number];
export type Layer = 'site' | 'structure' | 'envelope' | 'roof' | 'ornament';
export type Finish = 'stone' | 'limestone' | 'marble' | 'plaster' | 'ochre' | 'brick' | 'red' | 'terracotta' |
  'slate' | 'lead' | 'copper' | 'bronze' | 'gold' | 'iron' | 'steel' | 'dark' | 'timber' | 'oak' |
  'glass' | 'water' | 'grass' | 'paving' | 'concrete' | 'green' | number;

// Dimensions in metres, +Y up, +Z toward viewer. All points LOCAL to the active group.
// Primitive coordinates are CENTRES. Rotation angles in radians. All primitives return Mesh.
// number material = hex colour over neutral lightly textured stone.
// Glass and water are reflective. Dark = nearly black opening. red = red marble.
export interface Builder {
  box(m:Finish, x:number,y:number,z:number, w:number,h:number,d:number, rotationY?:number): THREE.Mesh;
  cyl(m:Finish, x:number,y:number,z:number, rBottom:number,h:number,rTop?:number,segments?:number): THREE.Mesh;
  ball(m:Finish, x:number,y:number,z:number, rx:number,ry:number,rz:number): THREE.Mesh;
  beam(m:Finish, a:Point,b:Point, width:number,depth?:number): THREE.Mesh; // rectangular beam
  rod(m:Finish, a:Point,b:Point, radius:number, segments?:number): THREE.Mesh;
  torus(m:Finish,x:number,y:number,z:number,radius:number,tube:number): THREE.Mesh; // horizontal
  mesh(m:Finish, geometry:THREE.BufferGeometry,x?:number,y?:number,z?:number): THREE.Mesh;
  // semi-elliptical arch band in XY, centred at springing, thickness extends outwards
  arch(m:Finish,x:number,y:number,z:number,innerRadius:number,thickness:number,depth:number,rise?:number): THREE.Mesh;
  // Upper half ellipsoid, base at y
  dome(m:Finish,x:number,y:number,z:number,rx:number,height:number,rz?:number): THREE.Mesh;
  group(x:number,y:number,z:number,rotationY:number,draw:()=>void): void;
  layer(id:Layer,draw:()=>void): void; // defaults to structure
  view(position:Point,target:Point,fov?:number): void; // optional main view (default auto framed)
  detail(position:Point,target:Point,fov?:number): void; // optional second view
  plan(height:number):void; // horizontal section cut height in m
}
