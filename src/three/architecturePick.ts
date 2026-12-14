import * as T from 'three';

// Meshes in these reconstructions are static in local space. Batch consecutive
// faces (stone courses and mouldings) in shared local bounds. Only triangles
// under the pointer are tested, including each instance of a repeated bay.
const groups=new WeakMap<T.BufferGeometry,T.Box3[]>();
const batch=64*3;
function bounds(g:T.BufferGeometry){
  const cached=groups.get(g);
  if(cached)return cached;
  const boxes:T.Box3[]=[],p=g.attributes.position,ix=g.index?.array,n=ix?.length??p.count;
  const v=new T.Vector3();
  if(!g.boundingBox)g.computeBoundingBox();
  for(let i=0;i<n;i+=batch){
    const box=new T.Box3();
    for(let j=i;j<Math.min(n,i+batch);j++)box.expandByPoint(v.fromBufferAttribute(p,ix?ix[j]:j));
    boxes.push(box);
  }
  groups.set(g,boxes);
  return boxes;
}

export function pickArchitecture(ray:T.Ray,roots:T.Object3D[],section:boolean,plan=false){
  const world=new T.Matrix4(),inv=new T.Matrix4(),local=new T.Ray();
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),hit=new T.Vector3();
  let closest=Infinity,result:string|null=null;
  function test(obj:T.Object3D){
    if(!(obj instanceof T.Mesh)||!obj.userData.elementId)return;
    const g=obj.geometry as T.BufferGeometry,boxes=bounds(g);
    const instanced=obj instanceof T.InstancedMesh;
    const p=g.attributes.position,ix=g.index?.array,n=ix?.length??p.count;
    for(let i=0;i<(instanced?obj.count:1);i++){
      if(instanced){obj.getMatrixAt(i,world);world.premultiply(obj.matrixWorld)}
      else world.copy(obj.matrixWorld);
      local.copy(ray).applyMatrix4(inv.copy(world).invert());
      if(!local.intersectsBox(g.boundingBox!))continue;
      for(let j=0;j<boxes.length;j++){
        if(!local.intersectsBox(boxes[j]))continue;
        for(let k=j*batch;k<Math.min(n,(j+1)*batch);k+=3){
          a.fromBufferAttribute(p,ix?ix[k]:k);b.fromBufferAttribute(p,ix?ix[k+1]:k+1);c.fromBufferAttribute(p,ix?ix[k+2]:k+2);
          const side=obj.material.side;
          if(!local.intersectTriangle(side===T.BackSide?c:a,b,side===T.BackSide?a:c,side!==T.DoubleSide,hit))continue;
          hit.applyMatrix4(world);
          if((section&&hit.z<.013)||(plan&&hit.y>2.45))continue;
          const d=hit.distanceToSquared(ray.origin);
          if(d<closest){result=obj.userData.elementId;closest=d}
        }
      }
    }
  }
  for(const root of roots){
    let parent=root.parent;
    while(parent?.visible)parent=parent.parent;
    if(!parent)root.traverseVisible(test);
  }
  return result;
}
