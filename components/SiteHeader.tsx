import Link from 'next/link';
import { getPublicSiteSettings } from '@/lib/public-settings';
import { SupportBanner } from './SupportBanner';
import { SiteMenu } from './SiteMenu';
import { LanguageSelector } from './LanguageSelector';
import styles from './SiteHeader.module.css';
import { CricketScores } from './CricketScores';
import { AdSlot } from './AdSlot';
import { ChristmasCountdown } from './ChristmasCountdown';
import { christmasCountdownActive } from '@/lib/christmas';
import extras from './HeaderExtras.module.css';
import { HeaderLogo } from './HeaderLogo';

const links=[['E-Paper','/epaper'],['New Zealand','/category/new-zealand'],['Auckland','/category/auckland'],['Politics','/category/politics'],['Business','/category/business'],['Immigration','/category/immigration'],['India','/category/india'],['World','/category/world'],['Community','/category/communities'],['Entertainment','/category/entertainment'],['Sports','/category/sports'],['Opinion','/category/opinion']];

/** quiet: no ads or promo strips in the header (used around the e-paper flipbook). */
/** Cricket scores in the header strip. Hidden for now (1 Dec 2026); set to true to bring them back. */
const SHOW_CRICKET = false;

export async function SiteHeader({ quiet = false, cricketScores = SHOW_CRICKET }: { quiet?: boolean; cricketScores?: boolean } = {}){
  const settings=await getPublicSiteSettings();
  const siteName=settings.identity.name||'Webfit News';
  const today=new Intl.DateTimeFormat('en-NZ',{weekday:'long',day:'numeric',month:'long',year:'numeric',timeZone:'Pacific/Auckland'}).format(new Date());
  return <div className="wf-auto-ads-exclude-top">
    <SupportBanner/>

    <div className={`utility-premium ${styles.utility}`}>
      <div className={`shell utility-premium-inner ${styles.utilityInner}`}>
        <span>{today}</span>
        <div className={styles.utilityLinks}>
          <Link href="/about">About</Link>
          <Link href="/editorial-policy">Editorial policy</Link>
          {settings.footer.media_council_member!==false?<span>Member, New Zealand Media Council</span>:null}
        </div>
      </div>
    </div>

    <header data-wx-masthead className={`masthead-premium ${styles.desktopHeader}`}>
      <div className="shell masthead-premium-inner">
        <SiteMenu/>
        <Link href="/" className="brand-premium"><HeaderLogo alt={siteName} variant="desktop"/></Link>
        <div className="header-actions-premium"><LanguageSelector/><Link href="/search">Search</Link><Link className="newsroom-chip" href="/admin">Newsroom</Link></div>
      </div>
    </header>

    <header data-wx-masthead className={styles.mobileHeader}>
      <div className={styles.mobileRow}>
        <Link href="/" className={styles.mobileBrand}>
          <HeaderLogo alt={siteName} variant="mobile"/>
        </Link>
        <div className={styles.mobileControls}>
          <LanguageSelector mobile/>
          <SiteMenu label="Sections" mobile/>
          <Link className={styles.mobileSearch} href="/search" aria-label="Search Webfit News">
            <span>Search</span>
            <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/></svg>
          </Link>
        </div>
      </div>
    </header>

    <div className={`nav-premium-wrap ${styles.desktopNav}`}>
      <nav className="shell nav-premium">{links.map(([name,href])=><Link key={href} href={href}>{name}</Link>)}</nav>
    </div>

    {quiet || (!cricketScores && !christmasCountdownActive()) ? null : <div className="shell"><div className={extras.row}>
      {christmasCountdownActive() ? <ChristmasCountdown /> : null}
      {cricketScores ? <CricketScores compact /> : null}
    </div></div>}
    {quiet ? null : <AdSlot slotKey="SPOTLIGHT" variant="spotlight"/>}
  </div>;
}
