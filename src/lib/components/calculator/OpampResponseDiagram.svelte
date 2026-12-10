<script lang="ts">
 import {isSchmitt,isRcOpamp,type PreviousOutput} from '#lib/physics/opamp-extended.ts';
 import {schmittPlot,rcOpampPlot} from '#lib/visualization/opamp-extended.ts';
 import {resourceQuantity} from '#lib/calculators/resource-equations.ts';
 import {formatQuantity} from '#lib/calculators/quantities.ts';
 import {text} from '#lib/i18n/runtime.ts';
 import Formula from '../Formula.svelte';
 let {modelId,values,focused=null,previous=null}:{modelId:string;values:Record<string,number>;focused?:string|null;previous?:PreviousOutput}=$props();
 const schmitt=$derived(isSchmitt(modelId));
 const scene=$derived(schmitt?schmittPlot(modelId,values,previous):null);
 const rc=$derived(isRcOpamp(modelId)?rcOpampPlot(modelId==='opamp-integrator',values):null);
 const id=$props.id();
 const muted=(keys:string[])=>focused!==null&&!keys.includes(focused);
 const volt=(v:number)=>{const q=formatQuantity(v);return `${q.number} ${q.prefix}V`;};
</script>
<figure class="opamp-response">
 <figcaption>{text(schmitt?'Hysteresis: rising and falling input':'RC waveforms')}</figcaption>
 {#if scene}
 <svg viewBox="0 0 580 300" role="img" aria-labelledby={`${id}-title ${id}-desc`}>
  <title id={`${id}-title`}>{text('Hysteresis: rising and falling input')}</title>
  <desc id={`${id}-desc`}>{text('Solid line: rising input. Dashed line: falling input. Arrows show sweep direction; vertical segments are switching transitions, not stable intermediate outputs.')}</desc>
  <path d="M60 20V255H535" class="axis"/>
  <text x="8" y="20">U<tspan class="sub">{'out'}</tspan></text><text x="525" y="285">U<tspan class="sub">in</tspan></text>
  <g class:muted={muted(['Tu','Tl','W','R1','R2','k','Ur','Uh','Ul'])}>
   <path d={`M${scene.xu} 40V255 M${scene.xl} 40V255`} class="guide"/>
   <text x={scene.xl} y="280" text-anchor="middle">U<tspan class="sub">T−</tspan></text><text x={scene.xu} y="280" text-anchor="middle">U<tspan class="sub">T+</tspan></text>
  </g>
  <g class:muted={muted(['Tu','W','R1','R2','k','Ur','Uh','Ul'])}>
   <path d={scene.rising} class="signal"/><path d={`M90 ${scene.risingBefore-5}l8 5-8 5`} class="signal"/>
  </g>
  <g class:muted={muted(['Tl','W','R1','R2','k','Ur','Uh','Ul'])}>
   <path d={scene.falling} class="signal falling"/><path d={`M490 ${scene.risingAfter-5}l-8 5 8 5`} class="signal"/>
  </g>
  <g class:muted={muted(['Uh','Ul'])}><text x="5" y={scene.yh+5}>{scene.levels?volt(values.Uh):'UOH'}</text><text x="5" y={scene.yl+5}>{scene.levels?volt(values.Ul):'UOL'}</text></g>
  <g class:muted={muted(['Ui','Uo'])}>{#each scene.points as p}<circle cx={p.x} cy={p.y} r="5" class="point"/>{/each}</g>
 </svg>
 <p>{text('Solid line: rising input. Dashed line: falling input. Arrows show sweep direction; vertical segments are switching transitions, not stable intermediate outputs.')}</p>
 {#if !scene.thresholds||!scene.levels}<p>{text('Schematic where thresholds or saturation voltages are missing. Known quantities remain listed below.')}</p>{/if}
 <div class="response-values">{#each [['Tu','U_{T+}'],['Tl','U_{T-}'],['W','U_H']] as [key,symbol]}{#if values[key]!==undefined}<Formula expression={`${symbol}=${resourceQuantity(values[key],'voltage')}`} wrap/>{/if}{/each}</div>
 {:else if rc}
 {#each [{input:rc.sineInput,output:rc.sineOutput,title:'Sinusoidal steady state',duration:rc.sineDuration,sine:true},{input:rc.intervalInput,output:rc.intervalOutput,title:'Constant input or linear ramp over an interval',duration:rc.duration,sine:false}] as chart,index}
 <section aria-labelledby={`${id}-${index}`}>
 <p id={`${id}-${index}`}>{text(chart.title)}</p>
 <svg viewBox="0 0 580 205" role="img" aria-labelledby={`${id}-${index}`}>
  <path d="M60 20V175H535 M60 100H535" class="axis"/>
  <text x="12" y="25">U</text><text x="535" y="196">{chart.duration===undefined?(chart.sine?'ωt':'t'):'t'}</text>
  <g class:muted={muted(chart.sine?['Ai','f','R','C','tau','G']:modelId==='opamp-integrator'?['u','dt','R','C','tau']:['slope','du','dt','R','C','tau'])}>{#if chart.input}<path d={chart.input} class="signal"/>{/if}</g>
  <g class:muted={muted(chart.sine?['Ao','f','R','C','tau','G']:modelId==='opamp-integrator'?['slope','du','dt','R','C','tau']:['u','dt','R','C','tau'])}>{#if chart.output}<path d={chart.output} class="signal falling"/>{/if}</g>
 </svg>
 <p>{text('Solid line: input. Dashed line: output. Voltage scale is normalized to the largest displayed amplitude; unknown curves are omitted.')}</p>
 {#if chart.duration!==undefined&&Number.isFinite(chart.duration)}<Formula expression={`t:0\\ldots ${resourceQuantity(chart.duration,'time')}`} wrap/>{:else}<p>{text(chart.sine?'Frequency missing: horizontal axis shows phase.':'Time interval missing: no timed ramp is drawn.')}</p>{/if}
 {#if !chart.sine&&modelId==='opamp-differentiator'}<p>{text('The input ramp shows voltage change relative to its starting value.')}</p>{/if}
 {#if !chart.sine&&modelId==='opamp-integrator'}<p>{text('Output curve shows the change relative to its initial value; it does not assume an initial output of zero.')}</p>{/if}
 </section>
 {/each}
 {/if}
</figure>
<style>
 .response-values{display:flex;flex-wrap:wrap;gap:0 20px}
 .opamp-response{max-width:40rem;margin:24px 0 0;padding:16px;border-radius:var(--control-radius);background:var(--color-control)}figcaption{font-weight:600;font-size:.875rem}svg{width:100%;height:auto;display:block}path{fill:none;stroke-width:2;stroke:var(--color-text)}.axis{stroke:var(--color-text-muted);stroke-width:1}.guide{stroke:var(--color-text-muted);stroke-dasharray:3 4;stroke-width:1}.signal{stroke:var(--color-accent)}.falling{stroke:var(--color-text);stroke-dasharray:7 4}text{fill:var(--color-text);font-size:12px}.sub{baseline-shift:sub;font-size:9px}.point{fill:var(--color-accent);stroke:var(--color-text)}.muted path,.muted circle{stroke:var(--color-diagram-muted)}.muted text,.muted circle{fill:var(--color-diagram-muted)}p{font-size:.75rem;color:var(--color-text-muted)}section{margin-top:16px}figure :global(.formula){background:transparent;margin:8px 0;padding:0;font-size:.8125rem}
</style>
