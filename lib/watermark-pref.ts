/** The newsroom's "Add Webfit News logo" choice. Off by default, every time.
 *  It is never saved on the device: each page load starts unticked, and the choice
 *  is used up by the next upload, after which the tickbox clears itself.
 *  (Earlier versions remembered a tick in localStorage, so one tick kept stamping
 *  every later upload. Those saved keys are removed here.) */
const EVT='wf-watermark-change';
let on=false;
try{localStorage.removeItem('wf-watermark');localStorage.removeItem('wf-watermark-v2')}catch{}
export function watermarkOn():boolean{return on}
export function setWatermarkOn(v:boolean){on=v;try{window.dispatchEvent(new CustomEvent(EVT,{detail:v}))}catch{}}
/** Read the choice for one upload and reset it to off. */
export function takeWatermark():boolean{const v=on;if(v)setWatermarkOn(false);return v}
export function onWatermarkChange(fn:(v:boolean)=>void):()=>void{
  const h=(e:Event)=>fn(Boolean((e as CustomEvent).detail));
  window.addEventListener(EVT,h);return()=>window.removeEventListener(EVT,h);
}
