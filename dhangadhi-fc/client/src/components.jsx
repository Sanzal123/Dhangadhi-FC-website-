import { useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useCart } from './cart.jsx';
import { useAuth } from './auth.jsx';
import { useApi, when } from './hooks.js';
import { useLanguage } from './language.jsx';

const MENU = ['matches', 'squad', 'news', 'shop', 'sponsors', 'contact'];
const OPPONENT_LOGOS = {
  'birgunj united fc': '/assets/teams/birgunj-united.png',
  'butwal lumbini fc': '/assets/teams/butwal-lumbini.png',
  'lalitpur city fc': '/assets/teams/lalitpur-city.png',
  'sporting ilam de mechi': '/assets/teams/sporting-ilam.png',
  'fc chitwan': '/assets/teams/fc-chitwan.png',
  'kathmandu rayzrs fc': '/assets/teams/kathmandu-rayzrs.png',
  'jhapa fc': '/assets/teams/jhapa-fc.png',
  'pokhara thunders': '/assets/teams/pokhara-thunders.png',
};

export function opponentLogo(name) {
  return OPPONENT_LOGOS[String(name || '').trim().toLowerCase()];
}

export function WelcomeDialog() {
  const { t } = useLanguage();
  const [open, setOpen] = useState(() => localStorage.getItem('dfc-welcome-seen') !== 'true');

  useEffect(() => {
    if (!open) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        localStorage.setItem('dfc-welcome-seen', 'true');
        setOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  function dismiss() {
    localStorage.setItem('dfc-welcome-seen', 'true');
    setOpen(false);
  }

  if (!open) return null;
  return (
    <div className="welcome-backdrop">
      <section className="welcome-card" role="dialog" aria-modal="true" aria-labelledby="welcome-title" aria-describedby="welcome-message">
        <button className="welcome-close" type="button" aria-label={t('Close welcome message')} onClick={dismiss}>×</button>
        <img className="welcome-crest" src="/assets/crest.png" alt="" />
        <div className="kicker">DHANGADHI FC</div>
        <h2 id="welcome-title">{t('WELCOME, FANS!')}</h2>
        <p id="welcome-message">{t('For every Dreamer and every voice behind the club: this is your home for the team, the matches and the journey.')}</p>
        <button className="btn welcome-action" type="button" onClick={dismiss} autoFocus>{t("LET'S GO")}</button>
      </section>
    </div>
  );
}

export function Header() {
  const { count } = useCart();
  const { user } = useAuth();
  const { language, setLanguage, t } = useLanguage();
  return (
    <>
      <header className="site"><div className="bar">
        <Link className="brand" to="/"><img src="/assets/crest.png" alt="" width="46" />DHANGADHI FC</Link>
        <nav className="row">{MENU.map((m) => <NavLink key={m} to={`/${m}`}>{t(m).toUpperCase()}</NavLink>)}</nav>
        <div className="row">
          <div className="language-switch" role="group" aria-label={t('Select language')}>
            <button type="button" aria-label={t('Switch to English')} aria-pressed={language === 'en'} onClick={() => setLanguage('en')}>EN</button>
            <button type="button" aria-label={t('Switch to Nepali')} aria-pressed={language === 'ne'} onClick={() => setLanguage('ne')}>नेपाली</button>
          </div>
          <Link to="/cart">{t('CART')} ({count})</Link>
          <Link to="/account">{user ? t('Hi {name}').replace('{name}', user.name) : t('SIGN IN')}</Link>
          <Link className="btn" to="/matches">{t('MATCH CENTRE')}</Link>
        </div>
      </div></header>
    </>
  );
}

export function Footer() {
  const { t } = useLanguage();
  return (
    <footer className="site"><div className="wrap">
      <div className="footer-content">
        <div className="footer-identity"><img src="/assets/crest.png" alt="" width="58" />        <div><div className="stat small">DHANGADHI FC</div><div>{t('Dhangadhi, Sudurpashchim Province.')}</div></div></div>
        <div className="row footer-links"><Link to="/matches">{t('Matches')}</Link><Link to="/squad">{t('Squad')}</Link><Link to="/news">{t('News')}</Link><Link to="/shop">{t('Shop')}</Link><Link to="/contact">{t('Contact')}</Link><a href="/admin">{t('Staff login')}</a></div>
      </div>
    </div></footer>
  );
}

// Loads data from the API, then draws the page with it
export function Page({ url, title, description, children }) {
  const { data, error } = useApi(url);
  const { t } = useLanguage();

  if (error) return <Message title={error.status === 404 ? 'Page not found' : 'Something went wrong'} text={error.message} />;
  if (!data) return <p className="wrap loading">{t('Loading…')}</p>;

  const pageTitle = typeof title === 'function' ? title(data) : t(title);
  const pageDescription = typeof description === 'function'
    ? description(data)
    : description;

  return (
    <>
      <Title text={pageTitle} description={pageDescription} />
      {children(data)}
    </>
  );
}

export function Title({ text, description, url }) {
  useEffect(() => {
    const pageTitle = `${text} | Dhangadhi FC`;
    const defaultDescription = 'Follow Dhangadhi FC for club news, squad updates, player profiles, fixtures, live scores and match results.';
    const pageDescription = description || defaultDescription;
    const canonicalUrl = url
      ? new URL(url, 'https://dhangadhi-fc-website-1.onrender.com').href
      : window.location.href.split('?')[0].split('#')[0];

    document.title = pageTitle;

    const setMeta = (selector, attribute, value, content) => {
      let element = document.head.querySelector(selector);
      if (!element) {
        element = document.createElement('meta');
        element.setAttribute(attribute, value);
        document.head.appendChild(element);
      }
      element.setAttribute('content', content);
    };

    setMeta('meta[name="description"]', 'name', 'description', pageDescription);
    setMeta('meta[property="og:title"]', 'property', 'og:title', pageTitle);
    setMeta('meta[property="og:description"]', 'property', 'og:description', pageDescription);
    setMeta('meta[property="og:url"]', 'property', 'og:url', canonicalUrl);
    setMeta('meta[name="twitter:title"]', 'name', 'twitter:title', pageTitle);
    setMeta('meta[name="twitter:description"]', 'name', 'twitter:description', pageDescription);

    let canonical = document.head.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = canonicalUrl;
  }, [text, description, url]);

  return null;
}

export function Message({ title, text }) {
  const { t } = useLanguage();
  return <div className="wrap narrow"><Title text={t(title)} /><h1 className="title">{t(title)}</h1><p>{t(text)}</p><Link className="btn" to="/">{t('BACK TO HOME')}</Link></div>;
}

export function Section({ tone = '', inner = '', id, children }) {
  return <section className={tone} id={id}><div className={`wrap ${inner}`}>{children}</div></section>;
}

export function Hero({ kicker, heading, children }) {
  return <Section tone="hero"><div className="kicker">{kicker}</div><h1 className="big">{heading}</h1>{children}</Section>;
}

export function Heading({ kicker, children }) {
  const { t } = useLanguage();
  return <>{kicker && <div className="kicker accent">{t(kicker)}</div>}<h2 className="title">{t(children)}</h2></>;
}

export function Photo({ player }) {
  if (!player.image) return null;
  return <figure className="photo"><img src={player.image} alt={player.name} />{Number(player.number) > 0 && `#${player.number}`}</figure>;
}

export function NewsCard({ post }) {
  return (
    <Link className="card flush" to={`/news/${post.id}`}>
      {post.image ? <img className="cover" src={post.image} alt="" /> : <div className={`cover tone${post.id % 3}`} />}
      <div className="pad"><small>{post.category}</small><h3>{post.title}</h3><p>{post.summary}</p></div>
    </Link>
  );
}

export function PlayerCard({ player }) {
  const number = Number(player.number);
  return (
    <Link className="card flush" to={`/players/${player.id}`}>
      <div className="num" style={player.image ? { background: `url("${player.image}") center/cover` } : undefined}>{number > 0 ? String(number).padStart(2, '0') : ''}</div>
      <div className="pad"><h3>{player.name}</h3><small>{player.position}</small>{player.nickname && <div className="kicker sm">{player.nickname}</div>}</div>
    </Link>
  );
}

export function Versus({ match }) {
  const { t, language } = useLanguage();
  const neutral = match.home_away === 'neutral';
  const us = <div key="us"><img src="/assets/crest.png" alt="" width="100" /><div className="stat team">DHANGADHI FC</div>{neutral ? t('Neutral') : match.home_away === 'home' ? t('Home side') : t('Away')}</div>;
  const initials = match.opponent.split(/\s+/).map((w) => w[0]).join('').slice(0, 4).toUpperCase();
  const logo = opponentLogo(match.opponent);
  const them = <div key="them">{logo ? <img className="opponent-crest" src={logo} alt={`${match.opponent} logo`} /> : <div className="shield">{initials}</div>}<div className="stat team">{match.opponent.toUpperCase()}</div>{neutral ? t('Neutral') : match.home_away === 'home' ? t('Away') : t('Home side')}</div>;
  const middle = <div key="vs"><div className="stat">{match.status === 'finished' ? `${match.our_score ?? '-'} - ${match.their_score ?? '-'}` : 'VS'}</div>{when(match.kickoff, language)}</div>;
  return <div className="row mid versus">{[us, middle, them]}</div>;
}

export function FormStatus({ form }) {
  const { t } = useLanguage();
  if (form.error) return <p className="empty" role="alert">{t(form.error)}</p>;
  if (form.message) return <p className="empty" role="status">{t(form.message)}</p>;
  return null;
}
