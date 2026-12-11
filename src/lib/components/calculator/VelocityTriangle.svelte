<script lang="ts">
 import {text} from '#lib/i18n/runtime.ts';
 import {formatMeasurement} from '#lib/calculators/quantities.ts';
 import type {Values} from '#lib/physics/resources/solver.ts';
 let {values,focused}:{values:Values;focused:string|null}=$props();
 const geometry=$derived.by(()=>{
  const {vx,vy,alpha}=values;
  const determined=(vx!==undefined&&vy!==undefined&&(vx>0||vy>0))||alpha!==undefined;
  const angle=vx!==undefined&&vy!==undefined&&(vx>0||vy>0)?Math.atan2(vy,vx):alpha??Math.PI/6;
  const zero=values.v===0||(vx===0&&vy===0);
  return {x:zero?0:260*Math.cos(angle),y:zero?0:260*Math.sin(angle),angle,determined,zero};
 });
 const color=(keys:string[])=>focused&&!keys.includes(focused)?'var(--color-diagram-muted)':'var(--color-text)';
 const value=(key:string)=>{if(key==='alpha')return `${(values[key]*180/Math.PI).toPrecision(3)}°`;const q=formatMeasurement(values[key],'m/s');return `${q.number} ${q.prefix}m/s`;};
 function arrow(x1:number,y1:number,x2:number,y2:number) {
  const length=Math.hypot(x2-x1,y2-y1);if(length<.5)return '';
  const angle=Math.atan2(y2-y1,x2-x1),size=Math.min(9,length/3);
  return `M ${x1} ${y1} L ${x2} ${y2} M ${x2-size*Math.cos(angle-.4)} ${y2-size*Math.sin(angle-.4)} L ${x2} ${y2} L ${x2-size*Math.cos(angle+.4)} ${y2-size*Math.sin(angle+.4)}`;
 }
</script>
<figure>
 <svg viewBox="0 0 420 350" role="img" aria-label={text('Velocity triangle with horizontal and vertical components and direction angle')}>
 <title>{text('Velocity triangle with horizontal and vertical components and direction angle')}</title>
 <g transform="translate(65 295)" fill="none" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">
 <path d={arrow(0,0,geometry.x,0)} stroke={color(['vx'])}/>
 <path d={arrow(geometry.x,0,geometry.x,-geometry.y)} stroke={color(['vy'])}/>
 <path d={arrow(0,0,geometry.x,-geometry.y)} stroke={color(['v'])}/>
 {#if geometry.x>16&&geometry.y>16}<path d={`M ${geometry.x-12} 0 V -12 H ${geometry.x}`} stroke={color(['vx','vy'])}/>{/if}
 {#if !geometry.zero&&geometry.angle>0}<path d={`M 38 0 A 38 38 0 0 0 ${38*Math.cos(geometry.angle)} ${-38*Math.sin(geometry.angle)}`} stroke={color(['alpha'])}/>{/if}
 <circle r="3" fill={color(['v','vx','vy'])} stroke="none"/>
 <g stroke="none" font-size="17">
 <text x={geometry.x/2} y="27" text-anchor="middle" fill={color(['vx'])}>v<tspan baseline-shift="sub" font-size="12">x</tspan></text>
 <text x={geometry.x+18} y={-geometry.y/2} fill={color(['vy'])}>v<tspan baseline-shift="sub" font-size="12">y</tspan></text>
 <text x={geometry.x/2-12} y={-geometry.y/2-13} text-anchor="end" fill={color(['v'])}>v</text>
 {#if !geometry.zero}<text x={54*Math.cos(geometry.angle/2)} y={-54*Math.sin(geometry.angle/2)-3} fill={color(['alpha'])}>α</text>{/if}
 </g>
 </g>
 </svg>
 <div class="values">{#each [['v','speed'],['vx','horizontal velocity magnitude'],['vy','vertical velocity magnitude'],['alpha','angle']] as [key,label]}{#if values[key]!==undefined}<span style:color={color([key])}>{text(label)}: {value(key)}</span>{/if}{/each}</div>
 <figcaption>{text(geometry.zero?'Zero speed: the velocity triangle collapses to a point.':geometry.determined?'The triangle shows the direction and relative component lengths; its size is normalized.':'Schematic triangle: the direction is not yet determined.')}</figcaption>
</figure>
<style>
 figure{max-width:560px;margin:24px auto 0}svg{display:block;width:100%;height:auto}text{font-family:var(--font-sans,sans-serif)}figcaption,.values{font-size:.8125rem;color:var(--color-text-muted)}.values{display:flex;flex-wrap:wrap;gap:8px 18px;margin-top:10px}
</style>
