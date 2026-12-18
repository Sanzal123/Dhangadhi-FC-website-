import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Heading, Hero, Page, Photo, PlayerCard, Section } from '../components.jsx';
import { useLanguage } from '../language.jsx';

const GROUPS = [['Goalkeeper', 'GOALKEEPERS', 'Between the posts'], ['Defender', 'DEFENDERS', 'The back line'], ['Midfielder', 'MIDFIELDERS', 'The engine room'], ['Forward', 'FORWARDS', 'The goal getters'], ['Winger', 'WINGERS', 'Out wide'], ['Striker', 'STRIKERS', 'The goal machines']];
const FILTERS = ['ALL', ...GROUPS.map((g) => g[1]), 'STAFF'];

const Stats = ({ player }) => {
  const statistics = [
    ['appearances', 'Appearances'],
    ['starts', 'Starts'],
    ['minutes_played', 'Minutes Played'],
    ['goals', 'Goals'],
    ['assists', 'Assists'],
    ['clean_sheets', 'Clean Sheets'],
    ['yellow_cards', 'Yellow Cards'],
    ['red_cards', 'Red Cards']
  ];

  return (
    <div className="player-statistics">
      {statistics.map(([key, label]) => (
        <div className="player-stat-card" key={key}>
          <div className="stat">{Number(player[key]) || 0}</div>
          <strong>{label}</strong>
        </div>
      ))}
    </div>
  );
};

export function Squad() {
  const { t } = useLanguage();
  const [filter, setFilter] = useState('ALL');
  const visible = (name) => filter === 'ALL' || filter === name;
  function navigateToSection(name) {
    const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
    setFilter(name);
    if (name === 'ALL') {
      window.scrollTo({ top: 0, behavior });
      return;
    }

    const id = name === 'STAFF' ? 'club-staff' : `position-${name.slice(0, -1).toLowerCase()}`;
    requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ behavior, block: 'start' }));
  }
  return (
    <Page
      url="/squad"
      title="Dhangadhi FC Squad & Players"
      description="Meet the Dhangadhi FC squad, including goalkeepers, defenders, midfielders, forwards and club staff. Explore player profiles and statistics."
    >{({ featured, players, staff }) => (<>
      <Hero kicker={t('Meet the Dreamers')} heading={t('THE SQUAD')}>
        <p className="ink">{t('Meet the players and staff representing Dhangadhi FC.')}</p>
        <div className="row">{FILTERS.map((f) => <button key={f} className={`chip${f === filter ? ' on' : ''}`} aria-pressed={f === filter} onClick={() => navigateToSection(f)}>{t(f)}</button>)}</div>
      </Hero>
      {featured && <Section tone="blue"><div className="split"><Photo player={featured} />
        <div><div className="kicker">{t('Player spotlight')}</div><h2 className="title">{featured.name}</h2><Stats player={featured} /><p><Link className="btn" to={`/players/${featured.id}`}>{t('PLAYER PAGE')}</Link></p></div></div></Section>}
      {GROUPS.map(([position, heading, kicker], i) => visible(heading) && (
        <Section key={position} id={`position-${position.toLowerCase()}`} tone={i % 2 ? 'pale' : ''}><Heading kicker={kicker}>{heading}</Heading><div className="grid">{players.filter((p) => p.position === position).map((p) => <PlayerCard key={p.id} player={p} />)}{position === 'Striker' && !players.some((p) => p.position === position) && <p className="empty striker-empty">{t('No strikers added yet. Add a player with the Striker position in Admin.')}</p>}</div></Section>
      ))}
      {visible('STAFF') && staff.length > 0 && <Section id="club-staff" tone="cream"><Heading kicker="The people behind the team">CLUB STAFF</Heading>{staff.some((s) => !s.image) && <p className="staff-photo-note">{t('Upload staff portraits from Admin > Staff to replace the club crests.')}</p>}<div className="grid">{staff.map((s) => <article key={s.id} className="card staff-card"><div className="staff-photo">{s.image ? <img src={s.image} alt={s.name} /> : <div className="staff-photo-fallback"><img src="/assets/crest.png" alt="" /><span>{t('Portrait coming soon')}</span></div>}</div><div className="staff-details"><small>{s.role}</small><h3>{s.name}</h3>{s.bio && <p className="staff-bio">{s.bio}</p>}</div></article>)}</div></Section>}
    </>)}</Page>
  );
}

export function Player() {
  const { t } = useLanguage();
  const { id } = useParams();
  return (
    <Page
      url={`/players/${id}`}
      title={(p) => p.name}
      description={(p) => {
        const details = [
          p.position,
          Number(p.number) > 0 ? `Squad number ${p.number}` : '',
          p.nickname,
          p.bio
        ].filter(Boolean).join('. ').replace(/\s+/g, ' ').trim();

        const summary = details
          ? `${p.name} - ${details}`
          : `Explore ${p.name}'s player profile at Dhangadhi FC.`;

        return summary.length > 155 ? `${summary.slice(0, 152)}...` : summary;
      }}
    >{(player) => (<>
      <Section tone="blue"><div className="split"><Photo player={player} />
        <div><div className="kicker">{player.position}{Number(player.number) > 0 ? ` · #${player.number}` : ''}</div><h1 className="title">{player.name}</h1>{player.nickname && <div className="kicker sm">{player.nickname}</div>}{player.bio && <p className="lines">{player.bio}</p>}<Stats player={player} /></div></div></Section>
      <Section><Link className="btn" to="/squad">{t('BACK TO SQUAD')}</Link></Section>
    </>)}</Page>
  );
}
