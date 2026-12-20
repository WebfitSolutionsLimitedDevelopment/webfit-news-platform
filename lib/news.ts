import { getChannelFeed } from './youtube';
import { cache } from 'react';
import { createPublicClient as createClient } from './supabase-public';

export type Story = {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  published_at: string | null;
  featured_media_id: string | null;
  article_type: string;
  is_homepage_hero?: boolean;
  is_featured?: boolean;
  is_editor_pick?: boolean;
  media?: { public_url: string | null; alt_text: string | null } | null;
};

const storyFields='id,title,slug,excerpt,published_at,featured_media_id,article_type,is_homepage_hero,is_featured,is_editor_pick,media:media!articles_featured_media_id_fkey(public_url,alt_text)';

export async function getLatestStories(limit = 12) {
  const supabase = await createClient();
  const { data, error } = await supabase.from('articles').select(storyFields).eq('status','published').order('published_at',{ascending:false}).limit(limit);
  if (error) throw error;
  return (data || []) as unknown as Story[];
}


export async function getBreakingStories(limit=4){
  const supabase=await createClient();
  const cutoff=new Date(Date.now()-(12*60*60*1000)).toISOString();
  const {data,error}=await supabase
    .from('articles')
    .select(storyFields)
    .eq('status','published')
    .or('is_breaking.eq.true,is_homepage_hero.eq.true')
    // The daily round-ups lead the homepage but aren't breaking news.
    .not('slug','like','sport-today-%')
    .not('slug','like','top-10-world-news-%')
    .not('slug','like','top-10-nz-news-%')
    .gte('published_at',cutoff)
    .order('published_at',{ascending:false})
    .limit(limit);
  if(error) throw error;
  return (data||[]) as unknown as Story[];
}

export async function searchStories(query:string,limit=40){
  const q=query.trim(); if(!q) return [] as Story[];
  const supabase=await createClient();
  const {data,error}=await supabase.from('articles').select(storyFields).eq('status','published').or(`title.ilike.%${q.replaceAll(',',' ')}%,excerpt.ilike.%${q.replaceAll(',',' ')}%`).order('published_at',{ascending:false}).limit(limit);
  if(error) throw error;
  return (data||[]) as unknown as Story[];
}

async function loadArticleBySlug(slug: string) {
  // Story pages are cached (ISR, 5 minutes) and purged on every CMS edit. A lookup
  // error throws rather than returning null, so a database hiccup is never cached
  // as a 404.
  const supabase = await createClient();
  const articleFields = '*,author:author_id(name,slug,bio,title,avatar_url),media:media!articles_featured_media_id_fkey(public_url,alt_text,caption,credit,width,height),article_categories(category:category_id(id,name,slug))';

  const { data, error } = await supabase.from('articles')
    .select(articleFields)
    .eq('slug', slug)
    .eq('status', 'published')
    .maybeSingle();
  if (error) throw error;
  if (data) return data;

  // Compatibility fallback for migrated WordPress posts. Nearly every imported post
  // retained wp_post_name, and this also covers any historical slug that differs from
  // the current canonical slug without rewriting production article rows.
  const { data: legacyData, error: legacyError } = await supabase.from('articles')
    .select(articleFields)
    .eq('wp_post_name', slug)
    .eq('status', 'published')
    .maybeSingle();
  if (legacyError) throw legacyError;
  return legacyData;
}

/** One database lookup per request, shared by the page and its metadata. */
export const getArticleBySlug = cache(loadArticleBySlug);

function inlineStoragePathFromUrl(value: string) {
  try {
    const parsed = new URL(value);
    const marker = '/storage/v1/object/public/news-media/';
    const index = parsed.pathname.indexOf(marker);
    if (index < 0) return null;
    return decodeURIComponent(parsed.pathname.slice(index + marker.length));
  } catch {
    return null;
  }
}

export async function resolveInlineArticleMedia(html: string) {
  if (!html || !/<img\b/i.test(html)) return html;

  const supabase = await createClient();
  const ids = Array.from(
    new Set(
      Array.from(html.matchAll(/data-media-id=["']([0-9a-f-]{36})["']/gi))
        .map(match => match[1])
    )
  );

  const mediaById = new Map<string, { storage_path: string | null }>();
  if (ids.length) {
    const { data } = await supabase
      .from('media')
      .select('id,storage_path')
      .in('id', ids);
    for (const row of data || []) mediaById.set(row.id, row);
  }

  return html.replace(/<img\b([^>]*)>/gi, (full, rawAttributes: string) => {
    const id = rawAttributes.match(/\bdata-media-id=["']([^"']+)["']/i)?.[1] || null;
    const src = rawAttributes.match(/\bsrc=["']([^"']+)["']/i)?.[1] || '';
    const storagePath = (id ? mediaById.get(id)?.storage_path : null) || inlineStoragePathFromUrl(src);
    if (!storagePath) return full;

    const { data } = supabase.storage.from('news-media').getPublicUrl(storagePath);
    const publicUrl = data.publicUrl;
    if (!publicUrl) return full;

    const escapedUrl = publicUrl.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
    const nextAttributes = /\bsrc=["'][^"']*["']/i.test(rawAttributes)
      ? rawAttributes.replace(/\bsrc=["'][^"']*["']/i, `src="${escapedUrl}"`)
      : `${rawAttributes} src="${escapedUrl}"`;

    return `<img${nextAttributes}>`;
  });
}

export async function getRelatedStories(articleId:string,categoryIds:string[],limit=4){
  if(!categoryIds.length) return [] as Story[];
  const supabase=await createClient();
  const {data,error}=await supabase.from('article_categories').select(`article:article_id(${storyFields},status)`).in('category_id',categoryIds).neq('article_id',articleId).limit(limit*5);
  if(error) throw error;
  const seen=new Set<string>(); const stories:Story[]=[];
  for(const row of data||[]){const a=(row as any).article;if(a?.status==='published'&&!seen.has(a.id)){seen.add(a.id);stories.push(a);if(stories.length>=limit)break}}
  return stories;
}

export type HomepageSectionFeed = { id:string; key:string; title:string; section_type:string; sort_order:number; max_items:number; stories: Story[]; };

export async function getHomepageFeed(): Promise<HomepageSectionFeed[]> {
  const supabase = await createClient();
  const { data: sections, error } = await supabase
    .from('homepage_sections')
    .select('id,key,title,section_type,sort_order,max_items,category_id,slots:homepage_slots(position,article:article_id(id,title,slug,excerpt,published_at,featured_media_id,article_type,media:media!articles_featured_media_id_fkey(public_url,alt_text)))')
    .eq('is_enabled', true).order('sort_order');
  if (error) throw error;
  const out: HomepageSectionFeed[] = [];
  for (const section of sections || []) {
    let stories: any[] = [];
    if (section.section_type === 'manual') {
      stories = ((section as any).slots || []).sort((a:any,b:any)=>a.position-b.position).map((x:any)=>x.article).filter(Boolean).slice(0,section.max_items);
    } else if (section.section_type === 'category' && section.category_id) {
      const { data } = await supabase.from('article_categories')
        .select('article:article_id(id,title,slug,excerpt,published_at,featured_media_id,article_type,status,media:media!articles_featured_media_id_fkey(public_url,alt_text))')
        .eq('category_id', section.category_id).limit(Math.max(section.max_items * 4, 24));
      stories=(data||[]).map((x:any)=>x.article).filter((x:any)=>x && x.status==='published').sort((a:any,b:any)=>new Date(b.published_at||0).getTime()-new Date(a.published_at||0).getTime()).slice(0,section.max_items);
    } else if (section.key === 'videos' || section.key === 'digital-edition') {
      stories=[];
    } else {
      const { data } = await supabase.from('articles').select(storyFields).eq('status','published').order('published_at',{ascending:false}).limit(section.max_items);
      stories=data||[];
    }
    out.push({id:section.id,key:section.key,title:section.title,section_type:section.section_type,sort_order:section.sort_order,max_items:section.max_items,stories:stories as Story[]});
  }
  return out;
}


export type VideoStory = {
  id:string;
  title:string;
  video_url:string;
  provider:string|null;
  published_at:string|null;
  is_featured:boolean;
  youtube_id:string|null;
  display_title:string;
};

export function getYoutubeId(url:string){
  try{
    const parsed=new URL(url);
    if(parsed.hostname==='youtu.be')return parsed.pathname.replace(/^\//,'').split('/')[0]||null;
    if(parsed.hostname.includes('youtube.com')){
      if(parsed.pathname.startsWith('/shorts/'))return parsed.pathname.split('/')[2]||null;
      return parsed.searchParams.get('v');
    }
  }catch{}
  return null;
}

async function resolveYoutubeTitle(url:string,fallback:string){
  try{
    const endpoint=`https://www.youtube.com/oembed?url=${encodeURIComponent(url)}&format=json`;
    const response=await fetch(endpoint,{next:{revalidate:86400}});
    if(!response.ok)return fallback;
    const data=await response.json() as {title?:string};
    return data.title?.trim()||fallback;
  }catch{return fallback;}
}

export async function getPublishedVideos(limit=10,{includeShorts=false}:{includeShorts?:boolean}={}):Promise<VideoStory[]>{
  // 1. Channel feed: automatic, no CMS work needed for new uploads.
  const feed=(await getChannelFeed()).filter(v=>includeShorts||!v.is_short);
  // 2. CMS rows: still supported for videos not on the channel (or older ones).
  let cms:any[]=[];
  try{
    const supabase=await createClient();
    const {data,error}=await supabase.from('videos').select('id,title,video_url,provider,published_at,is_featured').eq('is_published',true).order('published_at',{ascending:false}).limit(limit);
    if(error)throw error;
    cms=data||[];
  }catch{cms=[];}

  const byId=new Map<string,VideoStory>();
  for(const v of feed){
    byId.set(v.youtube_id,{id:`yt-${v.youtube_id}`,title:v.title,video_url:v.video_url,provider:'youtube',published_at:v.published_at,is_featured:false,youtube_id:v.youtube_id,display_title:v.title});
  }
  const extras:any[]=[];
  for(const v of cms){
    const youtube_id=getYoutubeId(v.video_url);
    if(youtube_id&&byId.has(youtube_id))continue; // channel copy wins: real title and real upload date
    extras.push({...v,youtube_id});
  }
  const extraStories=await Promise.all(extras.map(async(v)=>({...v,display_title:v.youtube_id?await resolveYoutubeTitle(v.video_url,v.title):v.title} as VideoStory)));

  // Newest first, always. No manual "featured" pin.
  return [...byId.values(),...extraStories]
    .sort((a,b)=>(Date.parse(b.published_at||'')||0)-(Date.parse(a.published_at||'')||0))
    .slice(0,limit);
}

/** The stories published just before and just after this one, for previous/next links. */
export async function getAdjacentStories(publishedAt:string|null|undefined,articleId:string){
  if(!publishedAt) return {previous:null as Story|null,next:null as Story|null};
  const supabase=await createClient();
  const [older,newer]=await Promise.all([
    supabase.from('articles').select(storyFields).eq('status','published').neq('id',articleId).lt('published_at',publishedAt).order('published_at',{ascending:false}).limit(1),
    supabase.from('articles').select(storyFields).eq('status','published').neq('id',articleId).gt('published_at',publishedAt).lte('published_at',new Date().toISOString()).order('published_at',{ascending:true}).limit(1),
  ]);
  return {previous:(older.data?.[0]||null) as Story|null,next:(newer.data?.[0]||null) as Story|null};
}
