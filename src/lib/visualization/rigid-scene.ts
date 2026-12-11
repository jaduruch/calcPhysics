import type {Shape,Values} from '../physics/mechanics/rigid-body.ts';
export type Point3 = [number,number,number];
export function projectRigid([x,y,z]:Point3,yaw:number,pitch:number) {
 const c=Math.cos(yaw),s=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
 const horizontal=x*c-y*s,depth=x*s+y*c;
 return {x:280+horizontal,y:180+depth*sp-z*cp,depth:depth*cp+z*sp};
}
/** Known transverse dimensions and axis separation share one scale. Axial depth is schematic. */
export function rigidMesh(shape:Shape,v:Values) {
 const width=shape==='rod'?v.l:shape==='cuboid'?v.a:v.R===undefined?undefined:2*v.R;
 const height=shape==='cuboid'?v.b:width;
 const scale=160/Math.max(width??1,height??width??1,2*(v.d??0),Number.MIN_VALUE);
 const a=width===undefined?80:width*scale/2,b=height===undefined?80:height*scale/2;
 const radius=a,inner=v.r===undefined?radius*.55:v.r*scale;
 const faces:Point3[][]=[];
 const ring=(r:number,z:number,n=40):Point3[]=>Array.from({length:n},(_,i)=>[r*Math.cos(i*2*Math.PI/n),r*Math.sin(i*2*Math.PI/n),z]);
 if(shape==='rod'||shape==='cuboid'||shape==='general') {
  const y=shape==='rod'?3:shape==='general'?58:b,z=shape==='rod'?3:25;
  const p:Point3[]=[[-a,-y,-z],[a,-y,-z],[a,y,-z],[-a,y,-z],[-a,-y,z],[a,-y,z],[a,y,z],[-a,y,z]];
  for(const ids of [[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]])faces.push(ids.map(i=>p[i]));
 } else if(shape==='sphere'||shape==='shell') {
  // A quarter cutaway makes the thin spherical shell distinct from a solid sphere.
  for(let j=0;j<16;j++)for(let i=0;i<32;i++) {
   if(shape==='shell'&&i<8)continue;
   const point=(u:number,t:number):Point3=>[radius*Math.sin(t)*Math.cos(u),radius*Math.sin(t)*Math.sin(u),radius*Math.cos(t)];
   faces.push([[i,j],[i+1,j],[i+1,j+1],[i,j+1]].map(([u,t])=>point(u*Math.PI/16,t*Math.PI/16)));
  }
 } else {
  const h=shape==='ring'?5:45,top=ring(radius,h),bottom=ring(radius,-h);
  const bore=shape==='ring'?radius*.94:inner,insideTop=ring(bore,h),insideBottom=ring(bore,-h);
  for(let i=0;i<40;i++) {
   const n=(i+1)%40;
   if(shape==='cone')faces.push([bottom[i],bottom[n],[0,0,h*3]]);
   else {
    faces.push([bottom[i],bottom[n],top[n],top[i]]);
    if(shape==='tube'||shape==='ring') {
     faces.push([top[i],top[n],insideTop[n],insideTop[i]],[insideBottom[i],insideTop[i],insideTop[n],insideBottom[n]],[bottom[n],bottom[i],insideBottom[i],insideBottom[n]]);
    }
   }
  }
  if(shape!=='ring'&&shape!=='tube') {faces.push(bottom);if(shape!=='cone')faces.push(top);}
 }
 return {faces,radius,a,b,inner,offset:v.d===undefined?undefined:v.d*scale};
}

/** Dash endpoints live in model coordinates, so orbiting cannot slide the pattern. */
export function rigidDashSegments(start:Point3,end:Point3,dash=6,gap=5):Point3[][] {
 const delta=end.map((value,i)=>value-start[i]);
 const length=Math.hypot(...delta);
 if(!Number.isFinite(length)||length===0||dash<=0||gap<0)return [];
 const at=(distance:number):Point3=>start.map((value,i)=>value+delta[i]*distance/length) as Point3;
 const segments:Point3[][]=[];
 for(let distance=0;distance<length;distance+=dash+gap)segments.push([at(distance),at(Math.min(distance+dash,length))]);
 return segments;
}
