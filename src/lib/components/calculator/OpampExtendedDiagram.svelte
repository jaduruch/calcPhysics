<script lang="ts">
 import type {OpampId} from '#lib/physics/opamp.ts';
 import {isSchmitt} from '#lib/physics/opamp-extended.ts';
 import {opampFields} from '#lib/content/opamp.ts';
 import {resourceQuantity} from '#lib/calculators/resource-equations.ts';
 import {text} from '#lib/i18n/runtime.ts';
 import Formula from '../Formula.svelte';
 import '#lib/styles/circuit-diagram.css';
 let {modelId,values,focused=null}:{modelId:OpampId;values:Record<string,number>;focused?:string|null}=$props();
 const schmitt=$derived(isSchmitt(modelId));
 const invSchmitt=$derived(modelId==='opamp-schmitt-inverting');
 const integrator=$derived(modelId==='opamp-integrator');
 const differentiator=$derived(modelId==='opamp-differentiator');
 const id=$props.id();
 const muted=(...keys:string[])=>focused!==null&&!keys.includes(focused);
 const inputKeys=$derived(schmitt?['Ui']:integrator?['Ai','u']:['Ai','slope','du']);
 const outputKeys=$derived(schmitt?['Uo','Uh','Ul']:integrator?['Ao','slope','du','Ustart','Uend']:['Ao','u']);
</script>
{#snippet label(base:string,index:string)}<tspan class="symbol">{base}</tspan><tspan class="subscript">{index}</tspan>{/snippet}
{#snippet ground(x:number,y:number)}<path d={`M${x-10} ${y}H${x+10}`} class="arrow ground"/>{/snippet}
{#snippet capacitor(x:number,y:number,index:string)}<path d={`M${x-6} ${y-14}V${y+14} M${x+6} ${y-14}V${y+14}`} class="arrow"/><text x={x-12} y={y-23}>{@render label('C',index)}</text>{/snippet}
{#snippet reference(x:number,y:number)}
 <g class="quantity resistance" class:muted={muted('Ur')}><path d={`M${x} ${y}H310`} class="arrow"/><circle cx={x} cy={y} r="4" class="arrow"/><text class="voltage-label" x={x-8} y={y-14} text-anchor="end">{@render label('U','ref')}</text></g>
{/snippet}
<figure class="circuit-diagram">
 <figcaption>{text(schmitt?'Positive-feedback Schmitt trigger circuit':'Active RC operational amplifier circuit')}</figcaption>
 <svg viewBox="-24 0 600 350" role="img" aria-labelledby={`${id}-title ${id}-desc`} class:selection-active={focused!==null}>
  <title id={`${id}-title`}>{text(schmitt?'Positive-feedback Schmitt trigger circuit':'Active RC operational amplifier circuit')}</title>
  <desc id={`${id}-desc`}>{text(schmitt?'The feedback resistor connects the output to the plus input. Reference and input terminals match the threshold equations.':'Integrator: input resistor and feedback capacitor. Differentiator: input capacitor and feedback resistor. The plus input is grounded.')}</desc>
  <path d="M310 135L405 195L310 255Z M280 165H310 M280 225H310" class="wire"/>
  <text class="wire-label" x="318" y="172">{schmitt&&!invSchmitt?'+':'−'}</text><text class="wire-label" x="318" y="232">{schmitt&&!invSchmitt?'−':'+'}</text>
  <g class="quantity resistance" class:muted={muted(...(schmitt?['R2','k']:integrator?['C','tau','f','fd','Xc','G']:['R','tau','f','fd','G']))}>
   <path d={`M280 ${invSchmitt?225:165}V75H${integrator?356:335} M${integrator?368:390} 75H450V195`} class="arrow"/>
   {#if integrator}{@render capacitor(362,75,'2')}{:else}<rect x="335" y="63" width="55" height="24" class="resistor"/><text x="345" y="51">{@render label('R','2')}</text>{/if}
   <circle cx="280" cy={invSchmitt?225:165} r="3" class="junction"/><circle cx="450" cy="195" r="3" class="junction"/>
  </g>
  {#if invSchmitt}
   <g class="quantity resistance" class:muted={muted('R1','k','Ur')}>
    <path d="M170 225H195 M245 225H280" class="arrow"/><rect x="195" y="213" width="50" height="24" class="resistor"/><text x="200" y="200">{@render label('R','1')}</text>
    <circle cx="170" cy="225" r="4" class="arrow"/>
    <text class="voltage-label" x="162" y="260" text-anchor="end">{@render label('U','ref')}</text>
   </g>
  {:else}
   <g class="quantity resistance" class:muted={muted(...(schmitt?['R1','k']:integrator?['R','tau','fd','G']:['C','tau','f','fd','Xc','G']))}>
    <path d={`M70 165H${differentiator?176:155} M${differentiator?188:210} 165H280`} class="arrow"/>
    {#if differentiator}{@render capacitor(182,165,'1')}{:else}<rect x="155" y="153" width="55" height="24" class="resistor"/><text x="165" y="141">{@render label('R','1')}</text>{/if}
   </g>
   {#if schmitt}{@render reference(170,225)}{:else}<g class="quantity resistance" class:muted={focused!==null}><path d="M280 225V325" class="arrow"/>{@render ground(280,325)}</g>{/if}
  {/if}
  <g class="quantity resistance" class:muted={muted(...inputKeys)}>
   {#if invSchmitt}<path d="M70 165H310" class="arrow"/>{/if}
   <path d="M70 165V215 M70 255V325" class="arrow"/><circle cx="70" cy="235" r="20" class="arrow"/>
   <path d="M70 225V232 M66.5 228.5H73.5 M66.5 242H73.5" class="arrow"/>{@render ground(70,325)}
   <path d="M43 170Q24 245 43 315L36 308 M43 315L45 305" class="arrow voltage-arrow"/><text class="voltage-label" x="28" y="240" text-anchor="end">{@render label('U','in')}</text>
  </g>
  <g class="quantity resistance" class:muted={muted(...outputKeys)}>
   <path d="M405 195H486" class="arrow"/>
   <circle cx="490" cy="195" r="4" class="arrow"/><circle cx="490" cy="285" r="4" class="arrow"/><path d="M490 289V325" class="arrow"/>{@render ground(490,325)}
   <path d="M505 205Q525 240 505 275L504 266 M505 275L513 270" class="arrow voltage-arrow"/><text class="voltage-label" x="520" y="245">{@render label('U','out')}</text>
  </g>
 </svg>
 <div class="diagram-values">{#each opampFields(modelId) as f}{#if values[f.id]!==undefined}<span class:muted-value={focused!==null&&focused!==f.id}><Formula expression={`${f.symbol}=${resourceQuantity(values[f.id],f.kind)}`} wrap/></span>{/if}{/each}</div>
</figure>
<style>
 .diagram-values{display:flex;flex-wrap:wrap;gap:8px 20px}.diagram-values :global(.formula){background:transparent;padding:0;margin:4px 0;font-size:.8125rem}.muted-value{color:var(--color-diagram-muted)}
</style>
