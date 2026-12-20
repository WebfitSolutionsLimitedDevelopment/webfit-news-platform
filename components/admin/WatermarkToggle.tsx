'use client';
import { useEffect, useState } from 'react';
import { onWatermarkChange, setWatermarkOn, watermarkOn } from '../../lib/watermark-pref';

/** Checkbox shown beside newsroom uploaders. Always starts unticked; a tick applies to the
 *  next upload only and then clears itself. Tick to bake the Webfit News logo into that upload. */
export default function WatermarkToggle(){
  const[on,setOn]=useState(false);
  useEffect(()=>{setOn(watermarkOn());return onWatermarkChange(setOn)},[]);
  return <label style={{display:'inline-flex',alignItems:'center',gap:6,fontSize:13}} title="Tick to add the Webfit News logo to the next upload only. It switches itself off afterwards.">
    <input type="checkbox" checked={on} onChange={e=>setWatermarkOn(e.target.checked)}/>
    Add Webfit News logo (next upload only)
  </label>;
}
