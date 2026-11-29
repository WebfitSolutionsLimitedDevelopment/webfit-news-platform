import { SiteHeader } from '@/components/SiteHeader';
import { PublicFooter } from '@/components/PublicFooter';
import { resend } from '@/lib/newsletter';
import { z } from 'zod';
import { redirect } from 'next/navigation';
import { createHash } from 'node:crypto';

export const metadata = { title: 'Giveaway', alternates: { canonical: 'https://webfitnews.com/giveaway' } };
const clean = z.string().trim().min(2).max(120).regex(/^[^\p{Cc}<>]+$/u);
const schema = z.object({ name: clean, mobile: z.string().trim().regex(/^(?:\+64|0)2[0-9 ()-]{6,14}$/).refine(v => {const n=v.replace(/\D/g,''); return n.length >= 9 && n.length <= 12;}), email: z.string().trim().max(254).email(), location: clean, postcode: z.string().regex(/^\d{4}$/), website: z.literal('') });
async function submit(data: FormData) {
  'use server';
  const result = schema.safeParse(Object.fromEntries(['name','mobile','email','location','postcode','website'].map(k=>[k,data.get(k)])));
  if (!result.success) redirect('/giveaway?status=invalid');
  const {name,mobile,email,location,postcode}=result.data;
  let ok=false;
  try {
    const id=createHash('sha256').update(JSON.stringify([name,mobile,email,location,postcode])).digest('hex');
    const sent=await resend<{id?:string}>('/emails',{method:'POST',idempotencyKey:'giveaway/'+id,body:{from:process.env.NEWSROOM_EMAIL_FROM?.trim()||'Webfit Newsroom <newsroom@webfitnews.com>',to:[process.env.GIVEAWAY_INBOX?.trim()||'webfitnews@gmail.com'],reply_to:email,subject:'Webfit News | New Giveaway Entry',text:['Full name: '+name,'Mobile: '+mobile,'Email: '+email,'Location: '+location,'Postcode: '+postcode].join('\n')}});
    ok=Boolean(sent?.id);
  } catch { console.error('[giveaway] Email delivery failed'); }
  redirect('/giveaway?status='+(ok?'success':'error'));
}
export default async function Giveaway({searchParams}:{searchParams:Promise<{status?:string}>}){
 const {status}=await searchParams;
 const fields=[{name:'name',label:'Full name',type:'text',auto:'name',placeholder:'Your full name'},{name:'mobile',label:'Mobile number',type:'tel',auto:'tel',placeholder:'021 123 4567'},{name:'email',label:'Email address',type:'email',auto:'email',placeholder:'you@example.com'},{name:'location',label:'Suburb / City in New Zealand',type:'text',auto:'address-level2',placeholder:'e.g. Sandringham, Auckland'},{name:'postcode',label:'NZ postcode',type:'text',auto:'postal-code',placeholder:'e.g. 1025'}];
 return <><SiteHeader/><main className="static-page" style={{maxWidth:680,margin:'32px auto',padding:'24px 20px'}}>
 <span className="article-kicker">Webfit News</span><h1>Enter our giveaway</h1><p>Complete your details below to enter.</p>
 {status==='success'?<p role="status" style={{padding:16,border:'1px solid #27834d',borderRadius:8}}>Thank you! Your giveaway entry has been submitted successfully.</p>:<>
 {status==='invalid'||status==='error'?<p role="alert">{status==='invalid'?'Please check your details and try again.':'We could not confirm your entry. Please try again.'}</p>:null}
 <form action={submit} style={{display:'grid',gap:18}}>
 {fields.map(f=><label key={f.name} style={{display:'grid',gap:6,fontWeight:600}}>{f.label}<input required name={f.name} type={f.type} autoComplete={f.auto} placeholder={f.placeholder} maxLength={f.name==='postcode'?4:f.name==='email'?254:120} pattern={f.name==='postcode'?'[0-9]{4}':undefined} inputMode={f.name==='postcode'?'numeric':undefined} style={{width:'100%',boxSizing:'border-box',padding:'13px 12px',border:'1px solid #89939c',borderRadius:6,fontSize:16,background:'Canvas',color:'CanvasText'}}/></label>)}
 <div aria-hidden="true" style={{position:'absolute',left:-10000}}><label>Leave blank<input name="website" tabIndex={-1} autoComplete="off"/></label></div>
 <p style={{fontSize:14}}>We collect your details to administer the giveaway and contact you about your entry. Entries are sent to our newsroom by email. See our <a href="/privacy-policy">Privacy Policy</a> for information about your privacy rights.</p>
 <button type="submit" style={{background:'#142b40',color:'#fff',padding:15,border:0,borderRadius:6,fontSize:17,fontWeight:700,cursor:'pointer'}}>Submit entry</button>
 </form></>}
 </main><PublicFooter/></>;
}
