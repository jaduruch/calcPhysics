<script lang="ts">
 import {onMount} from 'svelte';
 let Scene=$state<typeof import('./RigidBodyScene.svelte').default>();
 onMount(()=>{let mounted=true;void import('./RigidBodyScene.svelte').then(module=>{if(mounted)Scene=module.default;});return ()=>{mounted=false;};});
 import RangeSlider from '../ui/RangeSlider.svelte';
 import type {RigidMode,Shape,Values} from '#lib/physics/mechanics/rigid-body.ts';
 import {rigidGeometry} from '#lib/visualization/rigid-body.ts';
 import {rigidFields} from '#lib/content/rigid-body.ts';
 import {formatMeasurement} from '#lib/calculators/quantities.ts';
 import {unitGroups} from '#lib/physics/units.ts';
 import {text} from '#lib/i18n/runtime.ts';
 let {mode,shape,values,active}:{mode:RigidMode;shape:Shape;values:Values;active:string|null}=$props();
 const id=$props.id();
 let phase=$state(25);
 const geometry=$derived(rigidGeometry(mode==='inertia'?shape:'cylinder',values,phase));
 const color=(keys:string[])=>active&&!keys.includes(active)?'var(--color-diagram-muted)':'var(--color-text)';
 const label=(key:string)=>{const f=rigidFields[mode].find(f=>f.id===key);if(!f)return '';const value=values[key];if(value===undefined)return `${f.symbol.replaceAll('\\','')} —`;const q=formatMeasurement(value,unitGroups[f.kind].si);return `${f.symbol.replaceAll('\\','')} = ${q.number} ${q.prefix}${unitGroups[f.kind].si}`;};
</script>
<div class="rigid-diagram">
 <p class="status">{text('Drag to rotate the 3D view. Arrow keys rotate; Home resets the view. Unknown dimensions and axial depths are schematic.')}</p>
 {#if Scene}<Scene {mode} {shape} {values} {active} {phase}/>{/if}
 {#if mode!=='inertia'}<label class="phase-label" for={`${id}-phase`}>{text('Reference marker angle')}<RangeSlider id={`${id}-phase`} label={text('Reference marker angle')} min={0} max={360} step={1} value={phase} valueText={`${phase}°`} onvalue={value=>phase=value}/></label>{/if}
 <div class="diagram-values">{#each rigidFields[mode] as f}{#if values[f.id]!==undefined}<span style:color={color([f.id])}>{text(f.name)}: {label(f.id).split(' = ')[1]}</span>{/if}{/each}</div>
 {#if mode==='energy'&&geometry.energyRatio!==undefined}<div class="energy-bars" role="img" aria-label={text('Fraction of rotational and translational kinetic energy')}><span style:width={`${100*geometry.energyRatio}%`} style:background={color(['Er','E'])}></span><span style:flex="1" style:background={active&&!['Et','E'].includes(active)?'var(--color-diagram-muted)':'var(--color-accent)'}></span></div><p class="status">{text('Rotational fraction')} {(100*geometry.energyRatio).toPrecision(3)}% · {text('Translational fraction')} {(100*(1-geometry.energyRatio)).toPrecision(3)}%</p>{/if}
 {#if mode==='momentum'}<p class="status">{text('Dot: positive axial component toward you. Cross: negative axial component away from you. Zero and unknown components have no arrow.')}</p>{/if}
</div>
<style>
 .rigid-diagram{max-width:640px;margin:24px auto 0}.phase-label{display:flex;flex-wrap:wrap;align-items:center;gap:12px;font-size:.8125rem}.phase-label :global(.range-control){flex:1;min-width:140px;max-width:100%}.diagram-values{display:flex;flex-wrap:wrap;gap:8px 18px;font-size:.8125rem;margin:12px 0}.energy-bars{height:14px;display:flex;gap:3px}.energy-bars span{display:block;min-width:0}
</style>
