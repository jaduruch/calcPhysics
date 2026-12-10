<script lang="ts">
 import type {OpampId} from '#lib/physics/opamp.ts';
 import {opampFields} from '#lib/content/opamp.ts';
 import {resourceQuantity} from '#lib/calculators/resource-equations.ts';
 import {text} from '#lib/i18n/runtime.ts';
 import Formula from '../Formula.svelte';
 import '#lib/styles/circuit-diagram.css';
 let {modelId,values,focused=null}:{modelId:OpampId;values:Record<string,number>;focused?:string|null}=$props();
 const noninverting=$derived(modelId==='opamp-noninverting');
 const summing=$derived(modelId==='opamp-summing');
 const difference=$derived(modelId==='opamp-difference');
 const id=$props.id();
 const muted=(...keys:string[])=>focused!==null&&!keys.includes(focused);
</script>
{#snippet symbol(base:string,index:string)}<tspan class="symbol">{base}</tspan><tspan class="subscript">{index}</tspan>{/snippet}
{#snippet ground(x:number,y:number)}<path d={`M${x-10} ${y}H${x+10}`} class="arrow ground"/>{/snippet}
{#snippet source(x:number,y:number,top:number,key:string,index:string)}
 <g class="quantity resistance" class:muted={muted(key)}>
  <path d={`M${x} ${top}V${y-20} M${x} ${y+20}V325`} class="arrow"/>
  <circle cx={x} cy={y} r="20" class="arrow"/>
  <path d={`M${x} ${y-10}V${y-3} M${x-3.5} ${y-6.5}H${x+3.5} M${x-3.5} ${y+7}H${x+3.5}`} class="arrow"/>
  {@render ground(x,325)}
  <path d={`M${x-27} ${top+5}Q${x-46} ${(top+320)/2} ${x-27} 315L${x-34} 308 M${x-27} 315L${x-25} 305`} class="arrow voltage-arrow"/>
  <text class="voltage-label" x={x-42} y={y+5} text-anchor="end">{@render symbol('U',index)}</text>
 </g>
{/snippet}
<figure class="circuit-diagram">
 <figcaption>{text('Ideal operational amplifier circuit')}</figcaption>
 <svg viewBox="-24 0 600 350" role="img" aria-labelledby={`${id}-title ${id}-desc`} class:selection-active={focused!==null}>
  <title id={`${id}-title`}>{text('Ideal operational amplifier circuit')}</title>
  <desc id={`${id}-desc`}>{text('Negative feedback connects the output to the minus input. Input voltages are measured relative to ground. Labels use the same validated values as the calculation.')}</desc>
  <path d="M310 135L405 195L310 255Z M405 195H486 M280 165H310 M280 225H310" class="wire"/>
  <text class="wire-label" x="318" y="172">−</text><text class="wire-label" x="318" y="232">+</text>
  <g class="quantity resistance" class:muted={muted('Rf','g','g1','g2')}>
   <path d={`M280 165V${summing?90:75}H335 M390 ${summing?90:75}H450V195`} class="arrow"/>
   <rect x="335" y={summing?78:63} width="55" height="24" class="resistor"/>
   <text x="345" y={summing?66:51}>{@render symbol('R','2')}</text>
   <circle cx="280" cy="165" r="3" class="junction"/><circle cx="450" cy="195" r="3" class="junction"/>
  </g>
  {#if noninverting}
   <g class="quantity resistance" class:muted={muted('R1','g')}>
    <path d="M280 165V250 M280 300V325" class="arrow"/>
    <rect x="268" y="250" width="24" height="50" class="resistor"/>
    <text x="300" y="285">{@render symbol('R','1')}</text>
    {@render ground(280,325)}
   </g>
   <path d="M70 225H310" class="wire"/>
   {@render source(70,270,225,'Ui','in')}
  {:else if summing}
   <g class="quantity resistance" class:muted={muted('R1','g1')}>
    <path d="M70 90H150 M205 90H280" class="arrow"/>
    <rect x="150" y="78" width="55" height="24" class="resistor"/>
    <text x="157" y="66">{@render symbol('R','11')}</text>
    <circle cx="280" cy="90" r="3" class="junction"/>
   </g>
   <g class="quantity resistance" class:muted={muted('R2','g2')}>
    <path d="M160 165H195 M245 165H280" class="arrow"/>
    <rect x="195" y="153" width="50" height="24" class="resistor"/>
    <text x="202" y="141">{@render symbol('R','12')}</text>
   </g>
   {@render source(70,235,90,'U1','in,1')}
   {@render source(160,270,165,'U2','in,2')}
  {:else}
   <g class="quantity resistance" class:muted={muted('R1','g')}>
    <path d="M70 165H155 M210 165H280" class="arrow"/>
    <rect x="155" y="153" width="55" height="24" class="resistor"/>
    <text x="165" y="141">{@render symbol('R','1')}</text>
   </g>
   {@render source(70,235,165,difference?'U1':'Ui',difference?'in,1':'in')}
  {/if}
  {#if difference}
   <g class="quantity resistance" class:muted={muted('R1','g')}>
    <path d="M160 225H195 M245 225H280" class="arrow"/>
    <rect x="195" y="213" width="50" height="24" class="resistor"/>
    <text x="202" y="201">{@render symbol('R','3')}</text>
   </g>
   <g class="quantity resistance" class:muted={muted('Rf','g')}>
    <path d="M280 225V255 M280 305V325" class="arrow"/>
    <rect x="268" y="255" width="24" height="50" class="resistor"/>
    <text x="300" y="290">{@render symbol('R','4')}</text>
    <circle cx="280" cy="225" r="3" class="junction"/>
    {@render ground(280,325)}
   </g>
   {@render source(160,280,225,'U2','in,2')}
  {:else if !noninverting}
   <g class="quantity resistance" class:muted={focused!==null}>
    <path d="M280 225V325" class="arrow"/>{@render ground(280,325)}
   </g>
  {/if}
  <g class="quantity resistance" class:muted={muted('Uo')}>
   <circle cx="490" cy="195" r="4" class="arrow"/>
   <circle cx="490" cy="285" r="4" class="arrow"/>
   <path d="M490 289V325" class="arrow"/>
   <path d="M505 205Q525 240 505 275L504 266 M505 275L513 270" class="arrow voltage-arrow"/>
   {@render ground(490,325)}
   <text class="voltage-label" x="520" y="245">{@render symbol('U','out')}</text>
  </g>
 </svg>
 <div class="diagram-values">{#each opampFields(modelId) as f}{#if values[f.id]!==undefined}<span class:muted-value={focused!==null&&focused!==f.id}><Formula expression={`${f.symbol}=${resourceQuantity(values[f.id],f.kind)}`}/></span>{/if}{/each}</div>
</figure>
<style>
 .diagram-values{display:flex;flex-wrap:wrap;gap:8px 20px}.diagram-values :global(.formula){background:transparent;padding:0;margin:4px 0;font-size:.8125rem}.muted-value{color:var(--color-diagram-muted)}
</style>
