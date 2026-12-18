import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Heading, NewsCard, opponentLogo, Page, Photo, Section } from '../components.jsx';
import { rs, when } from '../hooks.js';
import { useLanguage } from '../language.jsx';

const nepaliDigits = (value) => String(value).replace(/\d/g, (digit) => '०१२३४५६७८९'[Number(digit)]);

// Kick-off times are saved as Kathmandu time, for example 2027-01-10T15:30
function kickoffTime(kickoff) {
  const time = kickoff ? new Date(`${kickoff}:00+05:45`).getTime() : NaN;
  return Number.isNaN(time) ? null : time;
}

function kickoffText(kickoff, language) {
  const time = kickoffTime(kickoff);
  if (language === 'ne' || time === null) return when(kickoff, language);
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kathmandu', weekday: 'short', day: 'numeric', month: 'short', year: 'numeric',
    hour: 'numeric', minute: '2-digit', hour12: true,
  }).format(time);
}

function Countdown({ kickoff }) {
  const { language, t } = useLanguage();
  const target = kickoffTime(kickoff);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (target === null) return undefined;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [target]);

  if (target === null) return null;
  if (target - now <= 0) return <p className="countdown countdown-now">{t('Kick-off time!')}</p>;

  const seconds = Math.floor((target - now) / 1000);
  const parts = [
    [Math.floor(seconds / 86400), 'DAYS'],
    [Math.floor((seconds % 86400) / 3600), 'HRS'],
    [Math.floor((seconds % 3600) / 60), 'MIN'],
    [seconds % 60, 'SEC'],
  ];
  const show = (number) => {
    const digits = String(number).padStart(2, '0');
    return language === 'ne' ? nepaliDigits(digits) : digits;
  };
  return (
    <div className="countdown" role="timer" aria-label={t('Time until kick-off')}>
      <span className="countdown-label">{t('KICK-OFF IN')}</span>
      <div className="countdown-parts">
        {parts.map(([number, label]) => <div key={label}><strong>{show(number)}</strong><small>{t(label)}</small></div>)}
      </div>
    </div>
  );
}

function Stats({ player }) {
  const { t } = useLanguage();
  return (
    <div className="row stats">
      {['appearances', 'goals', 'assists'].filter((key) => Number(player[key]) > 0).map((key) => (
        <div key={key}><div className="stat">{player[key]}</div><strong>{t(key)}</strong></div>
      ))}
    </div>
  );
}

export default function Home() {
  const { language, t } = useLanguage();
  return (
    <Page
      url="/home"
      title="Nepal Football League"
      description="Discover Dhangadhi FC - explore the squad, player profiles, latest club news, upcoming fixtures, live match updates, results and club merchandise."
    >{({ match, news, product, sponsors, featured, quotes }) => {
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
                <Countdown kickoff={match.kickoff} />
                <p>{t('Date:')} {kickoffText(match.kickoff, language)}<br />{t('Venue:')} {match.venue}</p>
                <Link className="btn block" to={`/matches/${match.id}`}>{t('MATCH DETAILS')}</Link>
              </div>
            ) : <p className="next-match-empty">{t('Next fixture coming soon.')}</p>}
          </div>
        </div></Section>
        {news.length > 0 && <Section><Heading>LATEST NEWS</Heading><div className="grid home-news-grid">{news.slice(0, 2).map((n) => <NewsCard key={n.id} post={n} />)}</div><p><Link className="btn" to="/news">{t('ALL NEWS')}</Link></p></Section>}
        {featured && <Section tone="blue"><div className="split spotlight">
          <Photo player={featured} />
          <div><div className="kicker">{t('Player spotlight')}</div><h2 className="title">{featured.name}</h2>
            {featured.nickname && <div className="kicker sm">{featured.nickname}</div>}
            <p className="spotlight-role">{featured.position}{Number(featured.number) > 0 ? ` · #${featured.number}` : ''}</p>
            <Stats player={featured} />
            <p><Link className="btn" to={`/players/${featured.id}`}>{t('PLAYER PAGE')}</Link></p></div>
        </div></Section>}
        {product && <Section tone="hero"><div className="split">
          <div className="home-merch">
            <div className="home-jersey-stage"><img className="home-jersey" src={product.image || '/assets/yellow-club-jersey.png'} alt={`${product.name} Dhangadhi FC jersey`} /></div>
            <div className="blue kit"><strong>{t('CLUB MERCHANDISE')}</strong><div className="stat">{product.name.toUpperCase()}</div><div className="name">{rs(product.price, language)}</div>{product.custom_price && <div className="name">{rs(product.custom_price, language)} {t('Customized')}</div>}</div>
          </div>
          <div><Heading>WEAR THE COLORS.</Heading><p className="ink">{t('Kits and fan merchandise, with sizes and name printing in one checkout.')}</p><Link className="btn" to={`/shop/${product.id}`}>{t('SHOP NOW')}</Link></div>
        </div></Section>}
        {quotes.length > 0 && <Section tone="pale"><Heading kicker="Voices from the stands">WHAT THE DREAMERS SAY</Heading>
          <div className="grid three">{quotes.map((q) => (
            <figure key={q.id} className="fan-quote"><blockquote>{q.quote}</blockquote>
              {(q.name || q.town) && <figcaption>{q.name && <strong>{q.name}</strong>}{q.town && <span>{q.town}</span>}</figcaption>}
            </figure>
          ))}</div>
        </Section>}
        {sponsors.length > 0 && <Section inner="center"><strong>{t('OUR PARTNERS')}</strong><div className="row mid partners">{sponsors.map((s) => <div key={s.id} className="partner">{s.image && <img className="partner-logo" src={s.image} alt={`${s.name} logo`} loading="lazy" />}<span className="name">{s.name.toUpperCase()}</span></div>)}</div></Section>}
      </>
      );
    }}</Page>
  );
}