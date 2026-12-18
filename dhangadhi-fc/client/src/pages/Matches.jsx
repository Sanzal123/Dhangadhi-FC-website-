import { Link, useParams } from 'react-router-dom';
import { Heading, Hero, Page, Section, Versus, opponentLogo } from '../components.jsx';
import { when } from '../hooks.js';
import { useLanguage } from '../language.jsx';

const TABS = [['live', 'LIVE'], ['fixtures', 'FIXTURES'], ['results', 'RESULTS']];

const Calendar = ({ match }) => {
  const { t } = useLanguage();
  return match.kickoff && <a className="btn line" href={`/api/matches/${match.id}/calendar.ics`}>{t('ADD TO CALENDAR')}</a>;
};

function List({ matches, empty }) {
  const { language, t } = useLanguage();
  if (!matches.length) return <p className="empty">{t(empty)}</p>;
  return matches.map((m) => {
    const logo = opponentLogo(m.opponent);
    const initials = m.opponent.split(/\s+/).map((word) => word[0]).join('').slice(0, 4).toUpperCase();
    return (
      <Link key={m.id} className="card fixture-card" to={`/matches/${m.id}`}>
        <div className="fixture-main">
          {m.status === 'live' && <span className="fixture-live-badge">{t('LIVE')}</span>}
          {m.stage && <small className="fixture-stage">{m.stage}</small>}
          <div className="fixture-teams">
            <span className="fixture-team"><img src="/assets/crest.png" alt="" /><span className="name">DHANGADHI FC</span></span>
            <span className="fixture-vs">VS</span>
            <span className="fixture-team">{logo ? <img src={logo} alt="" /> : <span className="fixture-fallback">{initials}</span>}<span className="name">{m.opponent.toUpperCase()}</span></span>
          </div>
        </div>
        {(m.status === 'finished' || m.status === 'live') && (
  <span className="fixture-score">
    {m.our_score ?? '-'} - {m.their_score ?? '-'}
  </span>
)}
        <span className="fixture-meta"><span>{when(m.kickoff, language)}</span><span>{m.venue}</span></span>
      </Link>
    );
  });
}

export function Matches() {
  const { t } = useLanguage();
  return (
    <Page
      url="/matches"
      title="Dhangadhi FC Fixtures, Live Scores & Results"
      description="Follow Dhangadhi FC fixtures, live match updates, football scores, match venues and results from the Nepal Football League."
    >{({ next, live, fixtures, results }) => (<>
      <Hero kicker={t('Match day is our day')} heading={t('MATCH CENTRE')}>
        <div className="row">{TABS.map(([id, label]) => <a key={id} className="btn line" href={`#${id}`}>{t(label)}</a>)}</div>
      </Hero>
      {next && <Section tone="blue" inner="center"><strong>{t('NEXT MATCH')}</strong><Versus match={next} />
        <div className="row mid"><Link className="btn" to={`/matches/${next.id}`}>{t('MATCH DETAILS')}</Link><Calendar match={next} /></div></Section>}
      <Section id="live" tone="blue">
  <Heading>LIVE MATCHES</Heading>
  <List matches={live} empty="No live matches right now." />
</Section>
      <Section id="fixtures"><Heading>SCHEDULED FIXTURES</Heading><List matches={fixtures} empty="More fixtures coming soon." /></Section>
      <Section id="results" tone="pale"><Heading>RESULTS</Heading><List matches={results} empty="No results to display yet." /></Section>
    </>)}</Page>
  );
}

export function Match() {
  const { t } = useLanguage();
  const { id } = useParams();
  return (
    <Page
      url={`/matches/${id}`}
      title={(m) => `${t('Dhangadhi FC v')} ${m.opponent}`}
      description={(m) => {
        const details = [m.stage, m.venue, m.report]
          .filter(Boolean)
          .join(' ')
          .replace(/\s+/g, ' ')
          .trim();
        const summary = details
          ? `${m.opponent}: ${details}`
          : `Match details and updates for Dhangadhi FC versus ${m.opponent}.`;
        return summary.length > 155 ? `${summary.slice(0, 152)}...` : summary;
      }}
    >{(match) => (<>
      <Section tone="blue" inner="center"><strong>{t('MATCH DETAILS')}</strong><Versus match={match} /><p>{match.stage && `${match.stage} · `}{match.venue}</p><Calendar match={match} /></Section>
      <Section inner="narrow"><Heading kicker="Before you come">MATCH NOTES</Heading><p className="lines">{match.report}</p><p className="empty">{t('Online ticket sales are not connected yet.')}</p></Section>
    </>)}</Page>
  );
}
