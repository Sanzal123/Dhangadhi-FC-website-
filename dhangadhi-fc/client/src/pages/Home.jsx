import { Link } from 'react-router-dom';
import { Heading, NewsCard, opponentLogo, Page, Section } from '../components.jsx';
import { rs, when } from '../hooks.js';
import { useLanguage } from '../language.jsx';

export default function Home() {
  const { language, t } = useLanguage();
  return (
    <Page url="/home" title="Home">{({ match, news, product, sponsors }) => {
      const opponentCrest = match ? opponentLogo(match.opponent) : null;
      const opponentInitials = match ? match.opponent.split(/\s+/).map((word) => word[0]).join('').slice(0, 4).toUpperCase() : '';
      return (
      <>
        <Section tone="hero home-hero"><div className="split">
          <div><div className="kicker">{t('नमस्ते, Dreamers!')}</div><p><strong>DHANGADHI · SUDURPASHCHIM</strong></p><h1 className="big">{language === 'ne' ? t("Dreamers, let's go!") : <>GO<br />DREAMERS.</>}</h1>
            <p className="ink">{t('Whether you grew up on the Dhangadhi terraces or follow us from far away, this is your corner of the club: matches, stories and kits, all in one place.')}</p>
            <div className="row"><Link className="btn" to="/matches">{t('MATCH CENTRE')}</Link><Link className="btn line" to="/shop">{t('VISIT THE SHOP')}</Link></div></div>
          <div className={`card shadow next-match${match ? ' has-fixture' : ''}`}><strong>{t('NEXT MATCH')}</strong>
            {match ? (
              <div className="next-match-content">
                <div className="home-match-versus"><div className="home-team"><img className="home-team-crest" src="/assets/crest.png" alt="" /><div className="name">DHANGADHI FC</div></div><span className="home-match-vs">VS</span><div className="home-team">{opponentCrest ? <img className="home-opponent-crest" src={opponentCrest} alt="" /> : <div className="shield home-opponent-fallback">{opponentInitials}</div>}<div className="name">{match.opponent.toUpperCase()}</div></div></div>
                <p>{t('Date:')} {when(match.kickoff, language)}<br />{t('Venue:')} {match.venue}</p>
                <Link className="btn block" to={`/matches/${match.id}`}>{t('MATCH DETAILS')}</Link>
              </div>
            ) : <p className="next-match-empty">{t('Next fixture coming soon.')}</p>}
          </div>
        </div></Section>
        {news.length > 0 && <Section><Heading>LATEST NEWS</Heading><div className="grid home-news-grid">{news.slice(0, 2).map((n) => <NewsCard key={n.id} post={n} />)}</div><p><Link className="btn" to="/news">{t('ALL NEWS')}</Link></p></Section>}
        {product && <Section tone="hero"><div className="split">
          <div className="home-merch">
            <div className="home-jersey-stage"><img className="home-jersey" src={product.image || '/assets/yellow-club-jersey.png'} alt={`${product.name} Dhangadhi FC jersey`} /></div>
            <div className="blue kit"><strong>{t('CLUB MERCHANDISE')}</strong><div className="stat">{product.name.toUpperCase()}</div><div className="name">{rs(product.price, language)}</div>{product.custom_price && <div className="name">{rs(product.custom_price, language)} {t('Customized')}</div>}</div>
          </div>
          <div><Heading>WEAR THE COLORS.</Heading><p className="ink">{t('Kits and fan merchandise, with sizes and name printing in one checkout.')}</p><Link className="btn" to={`/shop/${product.id}`}>{t('SHOP NOW')}</Link></div>
        </div></Section>}
        {sponsors.length > 0 && <Section inner="center"><strong>{t('OUR PARTNERS')}</strong><div className="row mid partners">{sponsors.map((s) => <div key={s.id} className="partner">{s.image && <img className="partner-logo" src={s.image} alt={`${s.name} logo`} loading="lazy" />}<span className="name">{s.name.toUpperCase()}</span></div>)}</div></Section>}
      </>
      );
    }}</Page>
  );
}
