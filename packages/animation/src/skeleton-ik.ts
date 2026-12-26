import {resolveSkeleton,type Bone2D} from "./skeleton";
import {solveTwoBoneIK} from "./inverse-kinematics";
/** Solve a chain whose child and tip offsets lie along their local positive X axes. */
export function applySkeletonIK(bones:readonly Bone2D[],rootName:string,jointName:string,tipName:string,targetX:number,targetY:number,bend:1|-1=1):{bones:Bone2D[];reached:boolean}{
 const pose=resolveSkeleton(bones);
 const root=bones.find(b=>b.name===rootName),joint=bones.find(b=>b.name===jointName),tip=bones.find(b=>b.name===tipName);
 if(!root||!joint||!tip||joint.parent!==rootName||tip.parent!==jointName||joint.y!==0||tip.y!==0||joint.x<=0||tip.x<=0)throw new Error("Invalid IK chain");
 const origin=pose.get(rootName)!;
 const parentRotation=root.parent===null?0:pose.get(root.parent)!.rotation;
 const dx=targetX-origin.x,dy=targetY-origin.y,c=Math.cos(parentRotation),s=Math.sin(parentRotation);
 const result=solveTwoBoneIK(dx*c+dy*s,-dx*s+dy*c,joint.x,tip.x,bend);
 return {bones:bones.map(b=>b.name===rootName?{...b,rotation:result.shoulder}:b.name===jointName?{...b,rotation:result.elbow}:{...b}),reached:result.reached};
}
