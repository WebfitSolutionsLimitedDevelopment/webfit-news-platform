'use client';
import { useEffect, useState } from 'react';
import { setWatermarkOn, watermarkOn } from '../../lib/watermark-pref';

/** Checkbox shown beside newsroom uploaders. Off by default; tick to bake the Webfit News logo into an upload. */
export default function WatermarkToggle(){
  const[on,setOn]=useState(false);
  useEffect(()=>{setOn(watermarkOn())},[]);
  return <label style={{display:'inline-flex',alignItems:'center',gap:6,fontSize:13}} title="Tick to add the Webfit News logo to this upload. Leave off for supplied or third-party photos.">
    <input type="checkbox" checked={on} onChange={e=>{setOn(e.target.checked);setWatermarkOn(e.target.checked)}}/>
    Add Webfit News logo
  </label>;
}
