const path = require('node:path');
const crypto = require('node:crypto');
const express = require('express');
const session = require('express-session');
const mongoStore = require('connect-mongo');
const MongoStore = mongoStore.default || mongoStore;
const { initDb, getClient, getDbName, getSetting, setSetting, newAdminPassword } = require('./db');

const app = express();
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, '..', 'views'));
app.use(express.static(path.join(__dirname, '..', 'public')));
app.use(express.urlencoded({ extended: false, limit: '100kb' }));
app.use(express.json({ limit: '100kb' }));
async function start() {
  await initDb();
  if (!await getSetting('session_secret')) await setSetting('session_secret', crypto.randomBytes(32).toString('hex'));
  if (!await getSetting('admin_hash')) {
    console.log('\n  FIRST RUN - your admin password (shown only once):');
    console.log(`  ${await newAdminPassword()}\n`);
  }

  app.use(session({
    secret: await getSetting('session_secret'),
    resave: false,
    saveUninitialized: false,
    // Sessions live in MongoDB, so logins and carts survive a restart
    store: MongoStore.create({ client: getClient(), dbName: getDbName(), collectionName: 'sessions', ttl: 8 * 60 * 60, touchAfter: 24 * 60 * 60 }),
    cookie: { httpOnly: true, sameSite: 'lax', maxAge: 1000 * 60 * 60 * 8 },
  }));

  app.use((req, res, next) => {
    if (!req.session.csrf) req.session.csrf = crypto.randomBytes(24).toString('hex');
    req.body = req.body || {};
    res.locals.csrf = req.session.csrf;
    res.locals.path = req.path;
    res.locals.isAdmin = Boolean(req.session.admin);
    next();
  });

  const checkToken = (req, res, next) => {
    if ((req.get('X-CSRF-Token') || req.body?._csrf) === req.session.csrf) return next();
    if (req.path.startsWith('/api') || req.originalUrl.startsWith('/api')) return res.status(403).json({ error: 'Session expired. Please try again.' });
    return res.status(403).send('Form expired. Go back, refresh the page and try again.');
  };
  const UPLOAD_FORM = /^\/admin\/(news|players|staff|matches|products|sponsors|quotes)\/(new|\d+)$/;
  app.use((req, res, next) => {
    if (req.method !== 'POST' || (UPLOAD_FORM.test(req.path) && req.is('multipart/form-data'))) return next();
    return checkToken(req, res, next);
  });

  app.use('/api', require('./api'));
  app.use('/admin', require('./admin')(checkToken));
  app.use('/admin', (req, res) => res.status(404).render('message', { title: 'Page not found', text: 'That admin page does not exist.' }));

  const dist = path.join(__dirname, '..', 'dist');
  app.use(express.static(dist, { index: false }));
  app.get('/{*page}', (req, res) => res.sendFile(path.join(dist, 'index.html'), (err) => {
    if (err && !res.headersSent) res.status(500).send('The React site is not built yet. Run: npm run build');
  }));

  app.use((err, req, res, next) => {
    console.error(err);
    const status = err.status || 500;
    if (req.originalUrl.startsWith('/api')) return res.status(status).json({ error: 'Something went wrong. Please try again.' });
    return res.status(status).render('message', { title: 'Something went wrong', text: 'Please go back and try again.' });
  });

  const PORT = process.env.PORT || 3000;
  const HOST = process.env.HOST || '127.0.0.1';
  app.listen(PORT, HOST, (err) => {
    if (err) throw err;
    console.log(`Website: http://localhost:${PORT}\nAdmin:   http://localhost:${PORT}/admin`);
  });
}

start().catch((error) => {
  console.error('Failed to start:', error);
  process.exit(1);
});
