/** Z-up, right-handed metric geometry. Positions are relative to a region origin.
 * Attributes are contiguous typed arrays; indices use CCW winding. */
export interface Mesh3D {
  readonly positions: Float32Array;
  readonly normals: Float32Array;
  readonly uv: Float32Array;
  readonly indices: Uint32Array;
}
export type Vec3 = readonly [number, number, number];
export interface Bounds3D { readonly min: Vec3; readonly max: Vec3 }
const cross=(a:Vec3,b:Vec3):Vec3=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const delta=(a:Vec3,b:Vec3):Vec3=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const vector=(a:Float32Array,i:number):Vec3=>[a[i*3]!,a[i*3+1]!,a[i*3+2]!];
export function validateMesh3D(mesh:Mesh3D):Bounds3D {
  const {positions:p,normals:n,uv,indices:idx}=mesh;
  if(!(p instanceof Float32Array)||!(n instanceof Float32Array)||!(uv instanceof Float32Array)||!(idx instanceof Uint32Array)||p.length<9||p.length%3!==0||n.length!==p.length||uv.length!==p.length/3*2||idx.length<3||idx.length%3!==0||p.length>3_000_000||idx.length>6_000_000)throw new RangeError("Invalid mesh attributes");
  const min:[number,number,number]=[Infinity,Infinity,Infinity],max:[number,number,number]=[-Infinity,-Infinity,-Infinity];
  for(let i=0;i<p.length/3;i++){
    const a=vector(p,i),normal=vector(n,i),len=Math.hypot(...normal);
    if(!a.every(Number.isFinite)||!Number.isFinite(len)||Math.abs(len-1)>1e-3||!Number.isFinite(uv[i*2])||!Number.isFinite(uv[i*2+1]))throw new RangeError("Invalid vertex");
    for(const k of [0,1,2] as const){min[k]=Math.min(min[k],a[k]);max[k]=Math.max(max[k],a[k]);}
  }
  for(let i=0;i<idx.length;i+=3){
    const a=idx[i]!,b=idx[i+1]!,c=idx[i+2]!;
    if(Math.max(a,b,c)>=p.length/3)throw new RangeError("Mesh index out of bounds");
    const face=cross(delta(vector(p,b),vector(p,a)),delta(vector(p,c),vector(p,a)));
    if(Math.hypot(...face)<1e-9)throw new RangeError("Degenerate triangle");
    for(const j of [a,b,c]){const normal=vector(n,j);if(face[0]*normal[0]+face[1]*normal[1]+face[2]*normal[2]<=0)throw new RangeError("Winding disagrees with vertex normal");}
  }
  return {min,max};
}
/** Flat-shaded quads, each independently indexed for hard edges. */
export function quadMesh(faces:readonly {readonly corners:readonly [Vec3,Vec3,Vec3,Vec3];readonly uv?:readonly [number,number,number,number,number,number,number,number]}[]):Mesh3D {
  if(!faces.length||faces.length>250_000)throw new RangeError("Invalid face count");
  const p=new Float32Array(faces.length*12),n=new Float32Array(p.length),uv=new Float32Array(faces.length*8),indices=new Uint32Array(faces.length*6);
  for(const [i,face] of faces.entries()){
    const a=cross(delta(face.corners[1],face.corners[0]),delta(face.corners[2],face.corners[0])),len=Math.hypot(...a);
    if(!Number.isFinite(len)||len<1e-9)throw new RangeError("Degenerate quad");
    const normal=a.map(v=>v/len);
    for(const [j,v] of face.corners.entries()){p.set(v,i*12+j*3);n.set(normal,i*12+j*3);}
    uv.set(face.uv??[0,0,1,0,1,1,0,1],i*8);
    const b=i*4;indices.set([b,b+1,b+2,b,b+2,b+3],i*6);
  }
  const mesh={positions:p,normals:n,uv,indices};validateMesh3D(mesh);return mesh;
}
