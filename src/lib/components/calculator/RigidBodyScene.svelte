<script lang="ts">
 import type {RigidMode,Shape,Values} from '#lib/physics/mechanics/rigid-body.ts';
 import {projectRigid,rigidMesh,rigidDashSegments,type Point3} from '#lib/visualization/rigid-scene.ts';
 import {text} from '#lib/i18n/runtime.ts';
 let {mode,shape,values,active,phase}:{mode:RigidMode;shape:Shape;values:Values;active:string|null;phase:number}=$props();
 let yaw=$state(-.55),pitch=$state(.55);
 const center=$derived(projectRigid([0,0,0],yaw,pitch));
 let drag:{x:number;y:number}|null=null;
 const bodyShape=$derived(mode==='inertia'?shape:'cylinder');
 const mesh=$derived(rigidMesh(bodyShape,values));
 const project=(p:Point3)=>projectRigid(p,yaw,pitch);
 const path=(points:Point3[])=>points.map((p,i)=>{const q=project(p);return `${i?'L':'M'} ${q.x} ${q.y}`;}).join(' ');
 // Arrowheads use the projected direction and shrink for foreshortened dimensions.
 function dimensionPath(points:Point3[]) {
  const start=project(points[0]),end=project(points[1]);
  const length=Math.hypot(end.x-start.x,end.y-start.y);
  if(length<.5)return '';
  const angle=Math.atan2(end.y-start.y,end.x-start.x),size=Math.min(8,length/3);
  const head=(x:number,y:number,direction:number)=>`M ${x-size*Math.cos(direction-.4)} ${y-size*Math.sin(direction-.4)} L ${x} ${y} L ${x-size*Math.cos(direction+.4)} ${y-size*Math.sin(direction+.4)}`;
  return `${path(points)} ${head(start.x,start.y,angle+Math.PI)} ${head(end.x,end.y,angle)}`;
 }
 const dashedPath=(start:Point3,end:Point3,dash=6,gap=5)=>rigidDashSegments(start,end,dash,gap).map(path).join(' ');
 const faces=$derived(mesh.faces.map(points=>({points,depth:points.reduce((sum,p)=>sum+project(p).depth,0)/points.length})).sort((a,b)=>a.depth-b.depth));
 const color=(keys:string[])=>active&&!keys.includes(active)?'var(--color-diagram-muted)':'var(--color-text)';
 const bodyKeys=$derived(mode==='inertia'?['m','I0','IA','R','r','l','a','b']:['m','I','w','Er','L','M','alpha']);
 const reset=()=>{yaw=-.55;pitch=.55;};
 function keydown(e:KeyboardEvent) {
  if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home'].includes(e.key))return;
  e.preventDefault();if(e.key==='Home')reset();
  if(e.key==='ArrowLeft')yaw-=.12;if(e.key==='ArrowRight')yaw+=.12;
  if(e.key==='ArrowUp')pitch=Math.min(1.45,pitch+.12);if(e.key==='ArrowDown')pitch=Math.max(-1.45,pitch-.12);
 }
 function move(e:PointerEvent) {if(!drag)return;yaw+=(e.clientX-drag.x)*.008;pitch=Math.max(-1.45,Math.min(1.45,pitch+(e.clientY-drag.y)*.008));drag={x:e.clientX,y:e.clientY};}
 const dimensions=$derived.by(()=>{
  const r=mesh.radius;
  const lines:{key:string;label:string;points:Point3[]}[]=[];
  if(mode==='inertia') {
   if(shape==='rod'||shape==='cuboid')lines.push({key:shape==='rod'?'l':'a',label:shape==='rod'?'l':'a',points:[[-mesh.a,-mesh.b-15,30],[mesh.a,-mesh.b-15,30]]});
   if(shape==='cuboid')lines.push({key:'b',label:'b',points:[[-mesh.a-15,-mesh.b,30],[-mesh.a-15,mesh.b,30]]});
   if(!['general','rod','cuboid'].includes(shape))lines.push({key:'R',label:'R',points:[[0,0,shape==='cone'?-45:0],[r,0,shape==='cone'?-45:0]]});
   if(shape==='tube')lines.push({key:'r',label:'r',points:[[0,0,45],[0,mesh.inner,45]]});
   if(mesh.offset!==undefined)lines.push({key:'d',label:'d',points:[[0,0,-115],[mesh.offset,0,-115]]});
  }
  return lines;
 });
 const arrows=$derived.by(()=>{
  const list:{key:string;label:string;points:Point3[]}[]=[];
  for(const key of mode==='momentum'?['w','L','M','alpha']:mode==='energy'?['w']:[])if(values[key]!==undefined&&values[key]!==0) {
   const i=list.length,x=(i-1)*38;
   list.push({key,label:key==='w'?'ω':key==='alpha'?'α':key==='L'?'Lz':'Mz',points:[[x,0,110],[x,0,110+Math.sign(values[key])*65]]});
  }
  if(mode==='energy'&&values.v!==undefined&&values.v!==0)list.push({key:'v',label:'vₛ',points:[[0,0,-100],[Math.sign(values.v)*100,0,-100]]});
  return list;
 });
</script>
<div class="scene" role="group" aria-label={text('Interactive 3D rigid body')}>
 <!-- Two independent orbit angles use arrow keys, following the existing Bloch-sphere interaction. -->
 <!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
 <div class="viewport" role="application" tabindex="0" aria-label={text('Rotate the 3D body')} onkeydown={keydown}
 onpointerdown={e=>{if(e.button!==0)return;e.currentTarget.focus();e.currentTarget.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY};}}
 onpointermove={move} onpointerup={()=>drag=null} onpointercancel={()=>drag=null} onlostpointercapture={()=>drag=null}>
 <svg viewBox="0 0 560 370" role="img" aria-label={text('Interactive 3D rigid body')}>
 <title>{text('Interactive 3D rigid body')}</title>
 {#each faces as face}
 <path d={`${path(face.points)} Z`} fill="var(--color-background)" stroke={color(bodyKeys)} stroke-width=".7" stroke-linejoin="round"/>
 {/each}
 <path d={dashedPath([0,0,-110],[0,0,150])} stroke={color(mode==='inertia'?['I0','IA','m']:['I','w','L','M','alpha','Er'])} stroke-width="2"/>
 <circle cx={center.x} cy={center.y} r="3" fill={color(bodyKeys)}/>
 <text x={project([0,0,155]).x+8} y={project([0,0,155]).y} fill={color(mode==='inertia'?['I0']:['I'])}>{mode==='inertia'?'S, I₀':'S, I'}</text>
 {#if mode==='inertia'&&mesh.offset!==undefined}
 <path d={dashedPath([mesh.offset,0,-110],[mesh.offset,0,150])} stroke={color(['d','IA'])} stroke-width="2"/>
 <text x={project([mesh.offset,0,150]).x+8} y={project([mesh.offset,0,150]).y} fill={color(['d','IA'])}>A, I<tspan baseline-shift="sub" font-size="10">A</tspan></text>
 {/if}
 {#each dimensions as dimension}
 <path d={dimensionPath(dimension.points)} fill="none" stroke={color([dimension.key])} stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
 {@const end=project(dimension.points[1])}
 <text x={end.x+8} y={end.y-8} fill={color([dimension.key])}>{dimension.label}</text>
 {/each}
 {#if mode!=='inertia'}
 <path d={dashedPath([0,0,46],[mesh.radius*Math.cos(phase*Math.PI/180),mesh.radius*Math.sin(phase*Math.PI/180),46],4,4)} stroke={color(['w','Er','L'])} stroke-width="2"/>
 {/if}
 {#each arrows as arrow}
 {@const start=project(arrow.points[0])}{@const end=project(arrow.points[1])}
 {@const angle=Math.atan2(end.y-start.y,end.x-start.x)}
 <path d={`M ${start.x} ${start.y} L ${end.x} ${end.y} M ${end.x-10*Math.cos(angle-.45)} ${end.y-10*Math.sin(angle-.45)} L ${end.x} ${end.y} L ${end.x-10*Math.cos(angle+.45)} ${end.y-10*Math.sin(angle+.45)}`} fill="none" stroke={color([arrow.key])} stroke-width="2.5"/>
 <text x={end.x+9} y={end.y} fill={color([arrow.key])}>{#if arrow.key==='L'||arrow.key==='M'}{arrow.key}<tspan baseline-shift="sub" font-size="10">z</tspan>{:else}{arrow.label}{/if}</text>
 {/each}
 </svg>
 </div>
 <button type="button" onclick={reset}>{text('Reset view')}</button>
</div>
<style>
 .viewport{touch-action:none;cursor:grab;user-select:none;border-radius:var(--control-radius)}.viewport:active{cursor:grabbing}.viewport:focus-visible{outline:2px solid var(--color-accent);outline-offset:3px}svg{display:block;width:100%;height:auto}text{font:14px var(--font-sans,sans-serif)}button{display:block;margin:0 0 12px auto;font-size:.8125rem}
</style>
