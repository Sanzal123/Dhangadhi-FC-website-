import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Hero, NewsCard, Page, Section } from '../components.jsx';
import { useLanguage } from '../language.jsx';

const CATEGORIES = ['ALL', 'MATCH REPORT', 'CLUB NEWS', 'FANS'];

export function News() {
  const { t } = useLanguage();
  const [category, setCategory] = useState('ALL');
  return (
    <Page
      url="/news"
      title="Dhangadhi FC News"
      description="Read the latest Dhangadhi FC news, match reports, club announcements, fan stories and updates from the Nepal Football League."
    >{(news) => {
      const shown = news.filter((n) => category === 'ALL' || n.category === category);
      return (<>
        <Hero kicker={t('Stories from the club')} heading={t('LATEST NEWS')}>
          <div className="row">{CATEGORIES.map((c) => <button key={c} className={`chip${c === category ? ' on' : ''}`} aria-pressed={c === category} onClick={() => setCategory(c)}>{t(c)}</button>)}</div>
        </Hero>
        <Section><div className="grid three">{shown.map((n) => <NewsCard key={n.id} post={n} />)}</div>{!shown.length && <p className="empty">{t('No stories yet.')}</p>}</Section>
      </>);
    }}</Page>
  );
}

export function Article() {
  const { t } = useLanguage();
  const { id } = useParams();
  return (
    <Page
      url={`/news/${id}`}
      title={(post) => post.title}
      description={(post) => {
        const text = String(post.body || '').replace(/\s+/g, ' ').trim();
        return text.length > 155 ? `${text.slice(0, 152)}...` : text;
      }}
    >{(post) => (<>
      <Hero kicker={post.category} heading={t('NEWS')} />
      <article className="wrap article-page">
        <header className="article-heading"><h1 className="article-title">{post.title}</h1><time className="article-date" dateTime={post.date}>{post.date}</time></header>
        {post.image && <figure className="article-figure"><img src={post.image} alt={post.title} /></figure>}
        <p className="lines article-body">{post.body}</p>
        <Link className="btn" to="/news">{t('BACK TO NEWS')}</Link>
      </article>
    </>)}</Page>
  );
}
