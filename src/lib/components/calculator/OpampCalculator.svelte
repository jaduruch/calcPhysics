<script lang="ts">
 import {isSchmitt,isRcOpamp,schmittLevels,type PreviousOutput} from '#lib/physics/opamp-extended.ts';
 import {extendedOpampNotes} from '#lib/content/opamp-extended.ts';
 import OpampExtendedDiagram from './OpampExtendedDiagram.svelte';
 import OpampResponseDiagram from './OpampResponseDiagram.svelte';
 import {opampFields,opampAssumption,differenceAssumption} from '#lib/content/opamp.ts';
 import {solveOpamp,type OpampId} from '#lib/physics/opamp.ts';
 import {opampEquations} from '#lib/calculators/opamp.ts';
 import {resourceQuantity} from '#lib/calculators/resource-equations.ts';
 import {parseQuantityInUnit} from '#lib/calculators/quantities.ts';
 import {defaultInputUnit} from '#lib/physics/units.ts';
 import {text,resourceUi,calculatorUi} from '#lib/i18n/runtime.ts';
 import CalculatorShell from './CalculatorShell.svelte';
 import QuantityField from './QuantityField.svelte';
 import CalculatorTools from './CalculatorTools.svelte';
 import EquationBlock from './EquationBlock.svelte';
 import OpampDiagram from './OpampDiagram.svelte';
 let {modelId}:{modelId:OpampId}=$props();
 let raw=$state<Record<string,string>>({}),units=$state<Record<string,string>>({}),focused=$state<string|null>(null);
 let previous=$state<PreviousOutput>(null);
 const schmitt=$derived(isSchmitt(modelId));
 const extended=$derived(schmitt||isRcOpamp(modelId));
 const fields=$derived(opampFields(modelId));
 const unit=(id:string)=>units[id]??defaultInputUnit(fields.find(f=>f.id===id)!.kind);
 const parsed=$derived(Object.fromEntries(fields.map(f=>[f.id,parseQuantityInUnit(raw[f.id]??'',f.kind,unit(f.id))])));
 const blocked=$derived(fields.filter(f=>parsed[f.id].status==='invalid').map(f=>f.id));
 const input=$derived(Object.fromEntries(fields.flatMap(f=>{const p=parsed[f.id];return p.status==='valid'?[[f.id,p.value]]:[];})));
 const result=$derived(solveOpamp(modelId,input,blocked,previous));
 const working=$derived(opampEquations(modelId,result,units,input));
</script>
<CalculatorShell>
 <div class="input-grid">{#each fields as field}
 <div onfocusin={()=>focused=field.id} onfocusout={event=>{if(!(event.relatedTarget instanceof Node)||!event.currentTarget.contains(event.relatedTarget))focused=null;}}>
 <QuantityField id={`${modelId}-${field.id}`} symbol={field.symbol} name={field.name} kind={field.kind} raw={raw[field.id]??''} unit={unit(field.id)} invalid={result.invalid.includes(field.id)||result.conflicts.includes(field.id)} describedby={`${modelId}-status`} onvalue={v=>raw[field.id]=v} onunit={v=>units[field.id]=v}/>
 </div>{/each}</div>
 {#if schmitt}
 <fieldset class="opamp-history"><legend>{text('Previous output state (optional)')}</legend>
 {#each ['low','high'] as level}<label><input type="radio" name={`${modelId}-history`} checked={previous===level} onchange={()=>previous=level as 'low'|'high'}/>{text(level==='low'?'Low output':'High output')}</label>{/each}
 </fieldset>
 {/if}
 <CalculatorTools onreset={()=>{raw={};units={};previous=null;}}/>
 <div id={`${modelId}-status`} aria-live="polite">
 {#if result.invalid.length}<p class="status error">{text(extended?'Use finite voltages and positive component values, ratios, frequencies and time constants. Amplitudes must be nonnegative.':'Use positive resistances and gain magnitudes, and finite signed voltages. Non-inverting gain must exceed one.')}</p>{/if}
 {#if result.conflicts.length}<p class="status error">{resourceUi.conflict}</p>{/if}
 {#if result.numerical}<p class="status">{text('A singular inverse or numerical limit prevents some results. Independent results remain available.')}</p>{/if}
 {#if result.pending.length}<p class="status">{text(extended?'Only quantities determined by the current inputs are shown.':'Some quantities remain undetermined. Resistance ratios do not determine absolute resistance values.')}</p>{/if}
 {#if working.conversions.length}<EquationBlock label={calculatorUi.unitConversion} equations={working.conversions} conversion/>{/if}
 <EquationBlock label="" equations={working.equations}/>
 </div>
 {#if extended}
 {#if schmitt&&schmittLevels(modelId,result.values,previous).length===2&&result.values.Uo===undefined}<p class="status">{text('Inside the hysteresis band, both output states are possible without a previous state.')}</p>
 {#if result.values.Uh!==undefined&&result.values.Ul!==undefined}<EquationBlock label={text('Possible output voltages')} equations={[`U_{out}\\in\\{${resourceQuantity(result.values.Ul,'voltage')},${resourceQuantity(result.values.Uh,'voltage')}\\}`]}/>{/if}{/if}
 <OpampExtendedDiagram {modelId} values={result.values} {focused}/>
 <OpampResponseDiagram {modelId} values={result.values} {focused} {previous}/>
 {#each extendedOpampNotes(modelId)??[] as note}<p class="assumption">{text(note)}</p>{/each}
 {:else}
 <OpampDiagram {modelId} values={result.values} {focused}/>
 <p class="assumption">{text(opampAssumption)}</p>
 {#if modelId==='opamp-difference'}<p class="assumption">{text(differenceAssumption)}</p>{/if}
 {/if}
</CalculatorShell>

<style>
 .opamp-history{border:0;padding:0;margin:16px 0;display:flex;flex-wrap:wrap;gap:12px}.opamp-history legend{font-size:.8125rem;margin-bottom:8px}.opamp-history label{display:flex;gap:8px;align-items:center;min-height:44px;font-size:.8125rem}.opamp-history input{min-height:0;accent-color:var(--color-accent)}
</style>
