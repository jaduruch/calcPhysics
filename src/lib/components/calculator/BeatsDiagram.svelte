<script lang="ts">
 import {beatsPlot} from '#lib/visualization/beats.ts';
 import {text} from '#lib/i18n/runtime.ts';
 import {quantityLatex} from '#lib/calculators/quantities.ts';
 import Formula from '../Formula.svelte';
 let {f1,f2,focused=null}:{f1?:number;f2?:number;focused?:string|null}=$props();
 const plot=$derived(beatsPlot(f1,f2));
 const id=$props.id();
 const time=(value:number|undefined)=>value!==undefined&&Number.isFinite(value)?quantityLatex(value,'s'):null;
</script>
<figure>
 <figcaption>{text('Two-tone superposition and beat envelope')}</figcaption>
 {#if plot}
 <svg viewBox="0 0 620 420" role="img" aria-labelledby={`${id}-title ${id}-desc`}>
  <title id={`${id}-title`}>{text('Two-tone superposition and beat envelope')}</title>
  <desc id={`${id}-desc`}>{text('Equal normalized amplitudes and zero initial phase. Waveforms and envelope use the same time scale. Missing frequencies leave their curves empty.')}</desc>
  {#each [65,135,220,350] as y}<path d={`M48 ${y}H592`} class="axis" />{/each}
  <g class:muted={focused!==null&&focused!=='f1'}><text x="8" y="69">f₁</text>{#if plot.first}<path d={plot.first}/>{/if}</g>
  <g class:muted={focused!==null&&focused!=='f2'}><text x="8" y="139">f₂</text>{#if plot.second}<path d={plot.second}/>{/if}</g>
  <text x="8" y="224">Σ</text>{#if plot.sum}<path d={plot.sum}/>{/if}
  <text x="48" y="284">{text('Waveforms: common time scale')} → t</text>
  <text x="8" y="354">|A|</text>{#if plot.envelope}<path d={plot.envelope} class="envelope"/>{/if}
  <text x="48" y="404">{text('Envelope: common time scale')} → t</text>
 </svg>
 {#if !plot.resolved}<p>{text('Carrier oscillations are too dense to resolve at this time scale; only the envelope is shown.')}</p>{/if}
 {#if time(plot.duration)}<Formula expression={`t_{wave}: 0 \\ldots ${time(plot.duration)}`} />{/if}
 {#if time(plot.envelopeDuration)}<Formula expression={`t_{env}: 0 \\ldots ${time(plot.envelopeDuration)}`} />{/if}
 {#if plot.difference===0}<p>{text('Equal frequencies: no beats.')}</p>{/if}
 {:else}<p>{text('Enter a frequency to display its waveform.')}</p>{/if}
 <p>{text('Equal normalized amplitudes and zero initial phase. Waveforms and envelope use the same time scale. Missing frequencies leave their curves empty.')}</p>
</figure>
<style>
 figure{max-width:40rem;margin:24px 0 0;padding:16px;background:var(--color-control);border-radius:var(--control-radius)}
 figure :global(.formula){padding:0;margin:8px 0;background:transparent}
 figcaption{font-size:.875rem;font-weight:600}svg{display:block;width:100%;height:auto}path{fill:none;stroke:var(--color-text);stroke-width:1.5}.axis{stroke:var(--color-diagram-muted);stroke-width:1;stroke-dasharray:3 4}.envelope{stroke:var(--color-accent);stroke-dasharray:6 3}text{fill:var(--color-text);font-size:12px}.muted path{stroke:var(--color-diagram-muted)}.muted text{fill:var(--color-diagram-muted)}p{font-size:.75rem;color:var(--color-text-muted)}
</style>
