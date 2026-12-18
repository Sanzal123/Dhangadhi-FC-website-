import { Link } from 'react-router-dom';
import { FormStatus, Hero, Page, Section, Title } from '../components.jsx';
import { useForm } from '../hooks.js';
import { post } from '../api.js';
import { useLanguage } from '../language.jsx';

export function Sponsors() {
  const { t } = useLanguage();
  return (
    <Page
      url="/sponsors"
      title="Dhangadhi FC Sponsors & Partners"
      description="Meet the sponsors and partners supporting Dhangadhi FC and its journey in the Nepal Football League. Explore partnership opportunities."
    >{(sponsors) => (<>
      <Hero kicker={t('Backing the Dreamers')} heading={t('OUR PARTNERS')} />
      <Section><div className="grid">{sponsors.map((s) => <div key={s.id} className="card sponsor">{s.image && <img src={s.image} alt="" />}<h3>{s.name.toUpperCase()}</h3>{s.link && <a href={s.link} target="_blank" rel="noopener noreferrer">{t('Visit website')}</a>}</div>)}</div></Section>
      <Section tone="blue"><div className="row between"><div><div className="kicker">{t('One club, one city')}</div><h2 className="title">{t('BECOME A PARTNER')}</h2><p>{t('Contact the club to discuss partnership opportunities.')}</p></div><Link className="btn" to="/contact">{t('TALK TO THE CLUB')}</Link></div></Section>
    </>)}</Page>
  );
}

export function Contact() {
  const { t } = useLanguage();
  const form = useForm((data) => post('/contact', data));
  return (<>
    <Title
      text="Contact Dhangadhi FC"
      description="Contact Dhangadhi FC for ticket enquiries, club merchandise, sponsorship opportunities, media questions and general information."
    />
    <Hero kicker={t('नमस्ते, Dreamers!')} heading={t('GET IN TOUCH')}><p className="ink">{t('Questions about tickets, kits, sponsorship or joining in? Write to the club.')}</p></Hero>
    <Section><div className="split top">
      <form className="card stack note" onSubmit={form.onSubmit}><h3>{t('SEND A MESSAGE')}</h3><label>{t('Your name')}<input name="name" required maxLength="80" /></label><label>{t('Email')}<input type="email" name="email" required maxLength="120" /></label><label>{t('Topic')}<select name="topic">{['General question', 'Tickets', 'Shop and kits', 'Sponsorship', 'Media'].map((topic) => <option key={topic} value={topic}>{t(topic)}</option>)}</select></label><label>{t('Message')}<textarea name="message" required maxLength="2000" /></label><button className="btn" disabled={form.busy}>{t('SEND MESSAGE')}</button><FormStatus form={form} /></form>
      <div className="stack"><div className="card"><h3>DHANGADHI FC</h3>{t('Dhangadhi, Sudurpashchim Province.')}</div></div>
    </div></Section>
  </>);
}
