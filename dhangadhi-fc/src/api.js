const crypto = require('node:crypto');
const router = require('express').Router();
const { col, all, get, insert, update, toId, hashPassword, checkPassword } = require('./db');
const { assertEmailConfigured, sendVerificationEmail } = require('./email');

const nextMatch = () => {
  const nowInKathmandu = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Kathmandu',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).format(new Date()).replace(' ', 'T');
  return get('matches', { status: 'scheduled', kickoff: { $gte: nowInKathmandu } }, { sort: { kickoff: 1 } });
};
const text = (v, max = 200) => String(v ?? '').trim().slice(0, max);
const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
const fail = (res, error, status = 400) => res.status(status).json({ error });
const done = (res, message, extra = {}) => res.json({ message, ...extra });
const one = (table) => async (req, res) => {
  const row = await get(table, { id: toId(req.params.id) });
  return row ? res.json(row) : fail(res, 'Not found', 404);
};
const count = (req) => (req.session.cart || []).reduce((n, i) => n + i.qty, 0);
const allNews = () => all('news', {}, { sort: { date: -1, id: -1 } });
const allSponsors = () => all('sponsors', {}, { sort: { sort: 1, id: 1 } });
const publicUser = ({ id, name, email, phone }) => ({ id, name, email, phone });
const codeHash = (code) => crypto.createHash('sha256').update(code).digest('hex');

function regenerateSession(req, userId) {
  const cart = req.session.cart;
  return new Promise((resolve, reject) => {
    req.session.regenerate((error) => {
      if (error) return reject(error);
      if (userId) req.session.userId = userId;
      if (cart) req.session.cart = cart;
      req.session.csrf = crypto.randomBytes(24).toString('hex');
      resolve(req.session.csrf);
    });
  });
}

function emailConfigurationAvailable() {
  try {
    assertEmailConfigured();
    return true;
  } catch {
    return false;
  }
}

async function issueVerificationEmail(res, user) {
  if (!emailConfigurationAvailable()) {
    return fail(res, 'Email verification is not set up yet. Please contact the site administrator.', 503);
  }

  const code = String(crypto.randomInt(100000, 1000000));

  const result = await update(
    'users',
    {
      id: user.id,
      email_verified: 0,
      $or: [
        { verification_sent_at: null },
        { verification_sent_at: { $lt: new Date(Date.now() - 60 * 1000) } },
      ],
    },
    {
      verification_code_hash: codeHash(code),
      verification_expires: new Date(Date.now() + 10 * 60 * 1000),
      verification_sent_at: new Date(),
      verification_attempts: 0,
      verification_token_hash: null,
    }
  );

  if (!result.changes) {
    return fail(res, 'Please wait one minute before requesting another verification code.', 429);
  }

  try {
    await sendVerificationEmail(user.email, code);
  } catch (error) {
    console.error('Verification email delivery failed:', error.code || error.message);
    return fail(res, 'We could not send the verification email. Please try again later.', 503);
  }

  return done(res, 'A six-digit verification code has been sent to your email. Enter it here to verify your account.');
}

router.get('/session', async (req, res) => {
  const user = req.session.userId
    ? await get('users', { id: req.session.userId })
    : null;
  res.json({ csrf: req.session.csrf, cartCount: count(req), user: user ? publicUser(user) : null });
});

router.post('/account/register', async (req, res) => {
  const name = text(req.body.name, 80);
  const email = text(req.body.email, 191).toLowerCase();
  const phone = text(req.body.phone, 30);
  const password = String(req.body.password ?? '');

  if (!name || String(req.body.name ?? '').trim().length > 80 || !isEmail(email) || email.length > 191) {
    return fail(res, 'Enter a name and a valid email address.');
  }

  if (password.length < 12 || password.length > 128) {
    return fail(res, 'Your password must be between 12 and 128 characters.');
  }

  if (!emailConfigurationAvailable()) {
    return fail(res, 'Email verification is not set up yet. Please contact the site administrator.', 503);
  }

  const password_hash = hashPassword(password);
  const existing = await get('users', { email });

  if (existing) {
    if (existing.email_verified) {
      return fail(res, 'An account with that email already exists.', 409);
    }

    await update(
      'users',
      { id: existing.id, email_verified: 0 },
      { name, phone, password_hash }
    );

    return issueVerificationEmail(res, { id: existing.id, email });
  }

  let result;

  try {
    result = await insert('users', {
      name,
      email,
      phone,
      password_hash,
      email_verified: 0,
    });
  } catch (error) {
    if (error.code === 11000) {
      const account = await get('users', { email });

      if (account?.email_verified) {
        return fail(res, 'An account with that email already exists.', 409);
      }

      if (account) {
        await update(
          'users',
          { id: account.id, email_verified: 0 },
          { name, phone, password_hash }
        );

        return issueVerificationEmail(res, { id: account.id, email });
      }
    }

    throw error;
  }

  return issueVerificationEmail(res, { id: result.insertId, email });
});

router.post('/account/login', async (req, res) => {
  const email = text(req.body.email, 191).toLowerCase();
  const password = String(req.body.password ?? '');
  if (!isEmail(email) || password.length > 128) return fail(res, 'Email or password is incorrect.', 401);

  const account = await get('users', { email });
  if (!account) {
    return res.status(404).json({
      error: 'This email is not registered. Please register first.',
      code: 'ACCOUNT_NOT_FOUND',
    });
  }
  if (!account.email_verified) {
    return res.status(403).json({
      error: 'Please verify your email before signing in.',
      code: 'EMAIL_NOT_VERIFIED',
    });
  }
  if (!checkPassword(password, account.password_hash)) {
    return fail(res, 'Email or password is incorrect.', 401);
  }

  const user = publicUser(account);
  const csrf = await regenerateSession(req, user.id);
  res.json({ message: 'You are signed in.', user, csrf });
});

router.post('/account/logout', async (req, res) => {
  const csrf = await regenerateSession(req, null);
  res.json({ message: 'You are signed out.', user: null, csrf });
});

router.post('/account/verification/resend', async (req, res) => {
  const email = text(req.body.email, 191).toLowerCase();
  if (!isEmail(email) || email.length > 191) return fail(res, 'Enter a valid email address.');

  const account = await get('users', { email });
  if (account && !account.email_verified) return issueVerificationEmail(res, account);
  return done(res, 'If your account needs verification, a new email has been sent.');
});

router.post('/account/verify', async (req, res) => {
  const email = text(req.body.email, 191).toLowerCase();
  const code = String(req.body.code ?? '').trim();

  if (!isEmail(email) || email.length > 191 || !/^\d{6}$/.test(code)) {
    return fail(res, 'Enter a valid email address and six-digit verification code.');
  }

  const account = await get('users', { email, email_verified: 0 });

  if (!account || !account.verification_code_hash || !account.verification_expires ||
      new Date(account.verification_expires).getTime() <= Date.now()) {
    return fail(res, 'That verification code is invalid or expired. Request a new code.');
  }

  const attempts = Number(account.verification_attempts || 0);

  if (attempts >= 5) {
    return fail(res, 'Too many incorrect attempts. Request a new verification code.', 429);
  }

  if (codeHash(code) !== account.verification_code_hash) {
    await update(
      'users',
      { id: account.id, email_verified: 0 },
      { verification_attempts: attempts + 1 }
    );

    return fail(res, 'Incorrect verification code. Please check your email and try again.');
  }

  const result = await update(
    'users',
    {
      id: account.id,
      email_verified: 0,
      verification_code_hash: codeHash(code),
      verification_expires: { $gt: new Date() },
      verification_attempts: { $lt: 5 },
    },
    {
      email_verified: 1,
      verification_code_hash: null,
      verification_expires: null,
      verification_sent_at: null,
      verification_attempts: 0,
      verification_token_hash: null,
    }
  );

  if (!result.changes) {
    return fail(res, 'That verification code is invalid or expired. Request a new code.');
  }

  const user = publicUser(account);
const csrf = await regenerateSession(req, user.id);
return done(res, 'Your email is verified successfully.', { user, csrf });
});

router.post('/account/profile', async (req, res) => {
  if (!req.session.userId) return fail(res, 'Please sign in to update your profile.', 401);
  const name = text(req.body.name, 80);
  const phone = text(req.body.phone, 30);
  if (!name || String(req.body.name ?? '').trim().length > 80) {
    return fail(res, 'Your name is required and must be 80 characters or fewer.');
  }
  await update('users', { id: req.session.userId }, { name, phone });
  const user = await get('users', { id: req.session.userId });
  if (!user) return fail(res, 'Account not found. Please sign in again.', 401);
  res.json({ message: 'Your profile has been updated.', user: publicUser(user) });
});

router.get('/account/orders', async (req, res) => {
  if (!req.session.userId) return fail(res, 'Please sign in to view your orders.', 401);
  const orders = await all('orders', { user_id: req.session.userId }, { sort: { created: -1, id: -1 } });
  res.json(orders.map(({ id, items, total, status, created }) => ({ id, items, total, status, created })));
});

router.get('/home', async (req, res) => res.json({
  match: await nextMatch() || null,
  news: (await allNews()).slice(0, 3),
  quotes: await all('quotes', { approved: 1 }, { sort: { id: 1 }, limit: 3 }),
  product: await get('products', {}, { sort: { id: 1 } }) || null,
  featured: await get('players', { featured: 1 }, { sort: { id: 1 } }) || null,
  sponsors: await allSponsors(),
}));

router.get('/news', async (req, res) => res.json(await allNews()));
router.get('/news/:id', one('news'));
router.get('/matches', async (req, res) => res.json({
  next: await nextMatch() || null,
    live: await all('matches', { status: 'live' }, { sort: { kickoff: -1 } }),
  fixtures: (await all('matches', { status: 'scheduled' })).sort((a, b) => (!a.kickoff - !b.kickoff) || String(a.kickoff || '').localeCompare(String(b.kickoff || ''))),
  results: await all('matches', { status: 'finished' }, { sort: { kickoff: -1 } }),
}));
router.get('/matches/:id', one('matches'));
router.get('/matches/:id/calendar.ics', async (req, res, next) => {
  const m = await get('matches', { id: toId(req.params.id) });
  if (!m || !m.kickoff) return next();
  const stamp = (d) => d.toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
  const start = new Date(`${m.kickoff}:00+05:45`);
  const clean = (v) => String(v || '').replace(/[\;,]/g, '\\$&').replace(/\r?\n/g, ' ');
  res.type('text/calendar').attachment('match.ics').send([
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Dhangadhi FC//EN', 'BEGIN:VEVENT',
    `UID:match-${m.id}@dhangadhi-fc`, `DTSTAMP:${stamp(new Date())}`, `DTSTART:${stamp(start)}`,
    `DTEND:${stamp(new Date(start.getTime() + 2 * 3600 * 1000))}`,
    `SUMMARY:Dhangadhi FC v ${clean(m.opponent)}`, `LOCATION:${clean(m.venue)}`, 'END:VEVENT', 'END:VCALENDAR',
  ].join('\r\n'));
});
router.get('/squad', async (req, res) => res.json({
  featured: await get('players', { featured: 1 }, { sort: { id: 1 } }) || null,
  players: await all('players', {}, { sort: { number: 1, id: 1 } }),
  staff: await all('staff', {}, { sort: { id: 1 } }),
}));
router.get('/players/:id', one('players'));
router.get('/products', async (req, res) => res.json(await all('products', {}, { sort: { id: 1 } })));
router.get('/products/:id', one('products'));

async function cartLines(req) {
  const lines = [];
  for (const [index, item] of (req.session.cart || []).entries()) {
    const p = await get('products', { id: item.id });
    if (!p) continue;
    const price = item.custom ? p.custom_price : p.price;
    lines.push({ ...item, index, product: p.name, price, total: price * item.qty });
  }
  return lines;
}
const sum = (lines) => lines.reduce((n, l) => n + l.total, 0);
const inCart = (req, id) => (req.session.cart || []).filter((i) => i.id === id).reduce((n, i) => n + i.qty, 0);
const cart = async (req) => {
  const lines = await cartLines(req);
  return { lines, total: sum(lines), cartCount: count(req) };
};
router.get('/cart', async (req, res) => res.json(await cart(req)));
router.post('/cart/add', async (req, res) => {
  const p = await get('products', { id: toId(text(req.body.id)) });
  const sizes = p?.sizes ? p.sizes.split(',').map((s) => s.trim()) : [''];
  const size = text(req.body.size, 10);
  const qty = Number(req.body.qty);
  if (!p || !sizes.includes(size) || !Number.isInteger(qty) || qty < 1 || qty > 10) return fail(res, 'Please choose a valid size and quantity.');
  if (inCart(req, p.id) + qty > p.stock) return fail(res, `Only ${p.stock} left in stock.`);
  if ((req.session.cart || []).length >= 20) return fail(res, 'Your cart is full.');
  const custom = req.body.version === 'custom' && Boolean(p.custom_price);
  req.session.cart = [...(req.session.cart || []), { id: p.id, size, qty, custom, print: custom ? text(req.body.print, 20) : '' }];
  res.json(await cart(req));
});
router.post('/cart/remove', async (req, res) => {
  req.session.cart = (req.session.cart || []).filter((_, i) => i !== Number(req.body.index));
  res.json(await cart(req));
});
router.post('/checkout', async (req, res) => {
  const lines = await cartLines(req);
  const name = text(req.body.name, 80), phone = text(req.body.phone, 30), address = text(req.body.address, 300);
  if (!lines.length) return fail(res, 'Your cart is empty.');
  if (!name || !phone || !address) return fail(res, 'Please fill in your name, phone and address.');
  const taken = [];
  const giveBack = () => Promise.all(taken.map((l) => col('products').updateOne({ id: l.id }, { $inc: { stock: l.qty } })));
  try {
    for (const l of lines) {
      // Only takes stock if enough is left, so two buyers can never oversell the last item
      const result = await col('products').updateOne({ id: l.id, stock: { $gte: l.qty } }, { $inc: { stock: -l.qty } });
      if (!result.modifiedCount) {
        await giveBack();
        return fail(res, `${l.product} does not have enough stock. Please update your cart.`);
      }
      taken.push(l);
    }
    const items = lines.map((l) => `${l.qty} x ${l.product} ${l.size}${l.custom ? ` (custom: ${l.print})` : ''}`).join('; ');
    const order = await insert('orders', { name, phone, address, items, total: sum(lines), status: 'new', user_id: req.session.userId || null });
    req.session.cart = [];
    done(res, `Order number ${order.insertId} received. No online payment was taken; payment is cash on delivery.`, { cartCount: 0 });
  } catch (error) {
    await giveBack();
    throw error;
  }
});
router.get('/sponsors', async (req, res) => res.json(await allSponsors()));
router.post('/contact', async (req, res) => {
  const row = { name: text(req.body.name, 80), email: text(req.body.email, 120), topic: text(req.body.topic, 60), message: text(req.body.message, 2000) };
  if (!row.name || !isEmail(row.email) || !row.message) return fail(res, 'Please enter your name, a valid email and a message.');
  await insert('messages', row);
  done(res, 'Thank you. Your message has been saved.');
});
router.post('/subscribe', async (req, res) => {
  const email = text(req.body.email, 120).toLowerCase();
  if (!isEmail(email)) return fail(res, 'Please enter a valid email address.');
  try {
    await insert('subscribers', { email });
  } catch (error) {
    if (error.code !== 11000) throw error;
  }
  done(res, 'Welcome, Dreamer. You are on the list.');
});
router.use((req, res) => fail(res, 'Not found', 404));

module.exports = router;

