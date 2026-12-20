/** Remembers the newsroom's "Add Webfit News logo" choice on this device. Off unless switched on.
 *  The key changed (v2) when the default became off, so older saved choices no longer apply. */
const KEY='wf-watermark-v2';
export function watermarkOn():boolean{try{return localStorage.getItem(KEY)==='1'}catch{return false}}
export function setWatermarkOn(on:boolean){try{localStorage.setItem(KEY,on?'1':'0')}catch{}}
