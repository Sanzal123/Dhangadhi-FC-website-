const path = require('node:path');
const fs = require('node:fs');
const crypto = require('node:crypto');
const express = require('express');
const multer = require('multer');
const { all, get, insert, update, updateAll, remove, count, toId, getSetting, checkPassword } = require('./db');

const f = (name, type = 'text', extra = {}) => ({ name, type, ...extra });
const required = { required: true };

// One entry per table: add a field here and it appears in the admin form
const SECTIONS = {
  news: { title: 'News', fields: [f('title', 'text', required), f('category', 'select', { options: ['MATCH REPORT', 'CLUB NEWS', 'FANS'] }), f('date', 'date'), f('summary', 'textarea'), f('body', 'textarea'), f('image', 'file')] },
players: {
  title: 'Players',
  fields: [
    f('name', 'text', required),
    f('number', 'number'),
    f('position', 'select', { options: ['Goalkeeper', 'Defender', 'Midfielder', 'Forward', 'Winger', 'Striker'] }),
    f('nickname'),
    f('bio', 'textarea'),
    f('appearances', 'number'),
    f('starts', 'number'),
    f('minutes_played', 'number'),
    f('goals', 'number'),
    f('assists', 'number'),
    f('clean_sheets', 'number'),
    f('yellow_cards', 'number'),
    f('red_cards', 'number'),
    f('featured', 'checkbox'),
    f('image', 'file')
  ]
},
  staff: { title: 'Staff', fields: [f('role', 'text', required), f('name', 'text', required), f('bio', 'textarea'), f('image', 'file')] },
  matches: { title: 'Matches', fields: [f('opponent', 'text', required), f('stage'), f('home_away', 'select', { options: ['home', 'away', 'neutral'] }), f('kickoff', 'datetime-local'), f('venue'), f('status', 'select', { options: ['scheduled', 'live', 'finished'] }), f('our_score', 'number'), f('their_score', 'number'), f('report', 'textarea')] },
  products: { title: 'Products', fields: [f('name', 'text', required), f('price', 'number', required), f('custom_price', 'number'), f('sizes'), f('stock', 'number'), f('description', 'textarea'), f('image', 'file')] },
  sponsors: { title: 'Sponsors', fields: [f('name', 'text', required), f('link', 'url'), f('sort', 'number'), f('image', 'file')] },
  quotes: { title: 'Fan quotes', fields: [f('quote', 'textarea', required), f('name'), f('town'), f('approved', 'checkbox')] },
};
const INBOX = { orders: 'Orders', messages: 'Messages', subscribers: 'Subscribers' };

const uploadDir = path.join(__dirname, '..', 'public', 'uploads');
fs.mkdirSync(uploadDir, { recursive: true });
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 2 * 1024 * 1024, files: 1 } });

// Look at the file's first bytes so only real images are saved
function imageType(b) {
  if (b.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return 'jpg';
  if (b.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]))) return 'png';
  if (b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP') return 'webp';
  return null;
}

module.exports = (checkToken) => {
  const router = express.Router();
  const failures = { count: 0, until: 0 };

  router.use((req, res, next) => {
    res.locals.sections = SECTIONS;
    res.locals.inbox = INBOX;
    res.set('Cache-Control', 'no-store');
    next();
  });
  router.get('/login', (req, res) => res.render('admin/login', { title: 'Admin login', error: null }));
  router.post('/login', async (req, res, next) => {
    const fail = (error) => res.status(401).render('admin/login', { title: 'Admin login', error });
    if (Date.now() < failures.until) return fail('Too many attempts. Wait one minute.');
    if (!checkPassword(String(req.body.password || ''), await getSetting('admin_hash'))) {
      if (++failures.count >= 5) Object.assign(failures, { count: 0, until: Date.now() + 60000 });
      return fail('Wrong password.');
    }
    failures.count = 0;
    req.session.regenerate((err) => {
      if (err) return next(err);
      req.session.admin = true;
      res.redirect('/admin');
    });
  });
  router.use((req, res, next) => (req.session.admin ? next() : res.redirect('/admin/login')));
  router.post('/logout', (req, res) => req.session.destroy(() => res.redirect('/')));

  router.get('/', async (req, res) => {
    const counts = await Promise.all(Object.keys({ ...SECTIONS, ...INBOX }).map(async (key) => ({ key, title: SECTIONS[key]?.title || INBOX[key], n: await count(key) })));
    res.render('admin/home', { title: 'Admin', counts });
  });

  router.get('/inbox/:table', async (req, res, next) => {
    const t = req.params.table;
    if (!Object.hasOwn(INBOX, t)) return next();
    res.render('admin/inbox', { title: INBOX[t], table: t, rows: await all(t, {}, { sort: { id: -1 } }) });
  });
  router.post('/inbox/orders/:id/done', async (req, res) => {
    await update('orders', { id: toId(req.params.id) }, { status: 'done' });
    res.redirect('/admin/inbox/orders');
  });

  router.param('section', (req, res, next, key) => {
    if (!Object.hasOwn(SECTIONS, key)) return res.status(404).send('Not found');
    req.section = { key, ...SECTIONS[key] };
    next();
  });
  router.get('/:section', async (req, res) => res.render('admin/list', { title: req.section.title, section: req.section, rows: await all(req.section.key, {}, { sort: { id: -1 } }) }));
  router.get('/:section/new', (req, res) => res.render('admin/form', { title: `Add: ${req.section.title}`, section: req.section, row: {} }));
  router.get('/:section/:id', async (req, res, next) => {
    const row = await get(req.section.key, { id: toId(req.params.id) });
    return row ? res.render('admin/form', { title: `Edit: ${req.section.title}`, section: req.section, row }) : next();
  });

  async function save(req, res) {
    const { key, fields } = req.section;
    const row = {};
    for (const field of fields) {
      const value = String(req.body[field.name] ?? '').trim();
      if (field.type === 'file') {
        if (!req.file) continue;
        const ext = imageType(req.file.buffer);
        if (!ext) return res.status(400).send('Only JPG, PNG or WEBP images are allowed.');
        const filename = `${crypto.randomUUID()}.${ext}`;
        fs.writeFileSync(path.join(uploadDir, filename), req.file.buffer);
        row.image = `/uploads/${filename}`;
      } else if (field.type === 'checkbox') row[field.name] = value ? 1 : 0;
      else if (field.type === 'number') {
        if (value && !/^\d{1,9}$/.test(value)) return res.status(400).send(`${field.name} must be a whole number.`);
        row[field.name] = value ? Number(value) : (['our_score', 'their_score', 'custom_price'].includes(field.name) ? null : 0);
      } else if (field.type === 'select') row[field.name] = field.options.includes(value) ? value : field.options[0];
      else if (field.type === 'url' && value && !/^https?:\/\//i.test(value)) return res.status(400).send('Links must start with http:// or https://');
      else row[field.name] = value;
      if (field.required && !value) return res.status(400).send(`${field.name} is required.`);
    }
    if (key === 'players' && row.featured) await updateAll('players', {}, { featured: 0 });
    if (req.params.id) await update(key, { id: toId(req.params.id) }, row);
    else await insert(key, row);
    res.redirect(`/admin/${key}`);
  }
  router.post('/:section/new', upload.single('image'), checkToken, save);
  router.post('/:section/:id', upload.single('image'), checkToken, save);
  router.post('/:section/:id/delete', async (req, res) => {
    await remove(req.section.key, { id: toId(req.params.id) });
    res.redirect(`/admin/${req.section.key}`);
  });
  return router;
};

