/** Equal-amplitude coherent tones, both starting at phase zero.
 * Time in cycles of the larger frequency avoids overflowing f*t.
 */
export function beatWaveSample(f1:number|undefined,f2:number|undefined,cycles:number){
 const maximum=Math.max(f1??0,f2??0);
 const tone=(f:number|undefined)=>f===undefined?undefined:Math.cos(2*Math.PI*cycles*(f/maximum));
 const first=tone(f1),second=tone(f2);
 return {first,second,sum:first===undefined||second===undefined?undefined:first+second};
}
/** Magnitude of the equal-amplitude envelope; phase counts beat periods. */
export const beatEnvelopeSample=(beatPeriods:number)=>2*Math.abs(Math.cos(Math.PI*beatPeriods));
