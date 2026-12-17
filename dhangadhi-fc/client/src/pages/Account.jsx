import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FormStatus, Section, Title } from '../components.jsx';
import { post } from '../api.js';
import { useAuth } from '../auth.jsx';
import { rs, useApi } from '../hooks.js';
import { useLanguage } from '../language.jsx';

function AccountAccess({ mode, onAuthenticated, onAccountNotFound, onVerificationPending }) {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const [form, setForm] = useState({ busy: false, error: '', message: '' });
  const register = mode === 'register';

  async function submit(event) {
    event.preventDefault();
    const body = Object.fromEntries(new FormData(event.currentTarget));
    setForm({ busy: true, error: '', message: '' });
    try {
      const result = await post(`/account/${mode}`, body);
      if (register) {
        onVerificationPending(body.email, result.message);
        return;
      }
      onAuthenticated(result.user);
      navigate('/');
    } catch (error) {
      if (error.code === 'ACCOUNT_NOT_FOUND') {
        window.alert(t('This email is not registered. Please register first.'));
        onAccountNotFound();
        return;
      }
      if (error.code === 'EMAIL_NOT_VERIFIED') {
        onVerificationPending(body.email, error.message);
        return;
      }
      setForm({ busy: false, error: error.message, message: '' });
    }
  }

  return (
    <form className="card stack account-form" onSubmit={submit}>
      <h2 className="title">{t(register ? 'CREATE YOUR ACCOUNT' : 'SIGN IN')}</h2>
      {register && <label>{t('Your name')}<input name="name" autoComplete="name" maxLength="80" required /></label>}
      <label>{t('Email')}<input type="email" name="email" autoComplete="email" maxLength="191" required /></label>
      {register && <label>{t('Phone (optional)')}<input type="tel" name="phone" autoComplete="tel" maxLength="30" /></label>}
      <label>{t('Password')}<input type="password" name="password" autoComplete={register ? 'new-password' : 'current-password'} minLength={register ? 12 : undefined} maxLength="128" required /></label>
      {register && <small>{t('Use at least 12 characters. Your email is your sign-in name.')}</small>}
      <button className="btn" type="submit" disabled={form.busy}>{t(form.busy ? 'PLEASE WAITâ€¦' : register ? 'CREATE ACCOUNT' : 'SIGN IN')}</button>
      <FormStatus form={form} />
    </form>
  );
}

function VerificationPending({ email, message, onBack, onVerified }) {
  const { t } = useLanguage();
  const [code, setCode] = useState('');
  const [form, setForm] = useState({ busy: false, error: '', message: '' });

  async function submit(event) {
    event.preventDefault();
    setForm({ busy: true, error: '', message: '' });

    try {
      const result = await post('/account/verify', { email, code });
      onVerified(result.user);
    } catch (error) {
      setForm({ busy: false, error: error.message, message: '' });
    }
  }

  async function resend() {
    setForm({ busy: true, error: '', message: '' });
    setCode('');

    try {
      const result = await post('/account/verification/resend', { email });
      setForm({ busy: false, error: '', message: result.message });
    } catch (error) {
      setForm({ busy: false, error: error.message, message: '' });
    }
  }

  return (
    <div className="card stack account-form">
      <h2 className="title">{t('VERIFY YOUR EMAIL')}</h2>
      <p>{t(message)}</p>
      <p>{t('Six-digit verification code sent to')} <strong>{email}</strong>.</p>

      <form className="stack" onSubmit={submit}>
        <label>
          {t('Verification code')}
          <input
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]{6}"
            maxLength="6"
            value={code}
            onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
            placeholder="123456"
            required
          />
        </label>
        <small>{t('The code expires after 10 minutes.')}</small>
        <button className="btn" type="submit" disabled={form.busy || code.length !== 6}>
          {t(form.busy ? 'PLEASE WAIT...' : 'VERIFY EMAIL')}
        </button>
      </form>

      <button className="btn line" type="button" onClick={resend} disabled={form.busy}>
        {t(form.busy ? 'SENDING...' : 'RESEND VERIFICATION CODE')}
      </button>

      <FormStatus form={form} />
      <button className="btn line" type="button" onClick={onBack}>{t('BACK TO SIGN IN')}</button>
    </div>
  );
}
function ProfileForm({ user, onUpdated }) {
  const { t } = useLanguage();
  const [name, setName] = useState(user.name);
  const [phone, setPhone] = useState(user.phone || '');
  const [form, setForm] = useState({ busy: false, error: '', message: '' });

  async function submit(event) {
    event.preventDefault();
    setForm({ busy: true, error: '', message: '' });
    try {
      const result = await post('/account/profile', { name, phone });
      onUpdated(result.user);
      setName(result.user.name);
      setPhone(result.user.phone || '');
      setForm({ busy: false, error: '', message: result.message });
    } catch (error) {
      setForm({ busy: false, error: error.message, message: '' });
    }
  }

  return (
    <form className="card stack account-form" onSubmit={submit}>
      <h2 className="title">{t('YOUR DETAILS')}</h2>
      <p>{t('Email')}<br /><strong>{user.email}</strong></p>
      <label>{t('Your name')}<input name="name" autoComplete="name" maxLength="80" value={name} onChange={(event) => setName(event.target.value)} required /></label>
      <label>{t('Phone (optional)')}<input type="tel" name="phone" autoComplete="tel" maxLength="30" value={phone} onChange={(event) => setPhone(event.target.value)} /></label>
      <button className="btn" type="submit" disabled={form.busy}>{t(form.busy ? 'SAVINGâ€¦' : 'SAVE DETAILS')}</button>
      <FormStatus form={form} />
    </form>
  );
}

function OrderHistory() {
  const { language, t } = useLanguage();
  const { data, error } = useApi('/account/orders');

  return (
    <div className="stack gap">
      <h2 className="title">{t('YOUR ORDERS')}</h2>
      {error ? <p className="empty" role="alert">{t(error.message)}</p> : !data ? <p>{t('Loading your ordersâ€¦')}</p> : data.length ? (
        data.map((order) => {
          const date = new Date(order.created);
          const placed = Number.isNaN(date.getTime()) ? String(order.created || '') : date.toLocaleString(language === 'ne' ? 'ne-NP' : undefined);
          const status = t(order.status === 'done' ? 'Complete' : 'Received');
          return (
            <div key={order.id} className="card stack">
              <div className="row between"><strong>{t('Order #{id}').replace('{id}', order.id)}</strong><strong>{rs(order.total, language)}</strong></div>
              <p>{order.items}</p>
              <small>{t('Placed {date} Â· {status}').replace('{date}', placed).replace('{status}', status)}</small>
            </div>
          );
        })
      ) : <p className="empty">{t('No orders yet. Orders placed while signed in will appear here.')}</p>}
    </div>
  );
}

export default function Account() {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const { ready, user, error, setUser } = useAuth();
  const [mode, setMode] = useState('login');
  const [logout, setLogout] = useState({ busy: false, error: '' });
  const [verificationEmail, setVerificationEmail] = useState('');
  const [verificationMessage, setVerificationMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  if (!ready) return <p className="wrap loading">{t('Loading account...')}</p>;
  if (error) return <Section><div className="narrow"><Title text={t('Fan account')} /><h1 className="title">{t('ACCOUNT UNAVAILABLE')}</h1><p className="empty" role="alert">{t(error)}</p></div></Section>;

  async function signOut() {
    setLogout({ busy: true, error: '' });
    try {
      await post('/account/logout', {});
      setLogout({ busy: false, error: '' });
      setUser(null);
    } catch (signOutError) {
      setLogout({ busy: false, error: signOutError.message });
    }
  }

  return (
    <>
      <Title text={t('Fan account')} />
      <Section>
        <div className="narrow">
          {successMessage && <p className="empty" role="status">{t(successMessage)}</p>}
          {user ? (
            <>
              <h1 className="title">{t('YOUR FAN ACCOUNT')}</h1>
              <p>{t('Welcome, {name}.').replace('{name}', user.name)}</p>
              <ProfileForm user={user} onUpdated={setUser} />
              <OrderHistory />
              <div className="stack gap">
                <button className="btn line" type="button" onClick={signOut} disabled={logout.busy}>{t(logout.busy ? 'SIGNING OUT...' : 'SIGN OUT')}</button>
                {logout.error && <p className="empty" role="alert">{t(logout.error)}</p>}
              </div>
            </>
          ) : verificationEmail ? (
            <>
              <h1 className="title">{t('EMAIL VERIFICATION')}</h1>
              <VerificationPending
                email={verificationEmail}
                message={verificationMessage}
                onBack={() => {
                  setVerificationEmail('');
                  setMode('login');
                }}
                onVerified={(verifiedUser) => {
                  setUser(verifiedUser);
                  setVerificationEmail('');
                  setMode('login');
                  setSuccessMessage('');
                  navigate('/');
                }}
              />
            </>
          ) : (
            <>
              <h1 className="title">{t('FAN ACCOUNT')}</h1>
              <p>{t('Create an account to save your name and contact details. You can still checkout as a guest.')}</p>
              <AccountAccess
                key={mode}
                mode={mode}
                onAuthenticated={setUser}
                onAccountNotFound={() => setMode('register')}
                onVerificationPending={(email, message) => {
                  setVerificationEmail(email);
                  setVerificationMessage(message);
                  setSuccessMessage('');
                }}
              />
              <p className="gap">
                {t(mode === 'login' ? 'New to Dhangadhi FC?' : 'Already have an account?')}{' '}
                <button className="btn line" type="button" onClick={() => setMode(mode === 'login' ? 'register' : 'login')}>
                  {t(mode === 'login' ? 'CREATE AN ACCOUNT' : 'SIGN IN')}
                </button>
              </p>
            </>
          )}
        </div>
      </Section>
    </>
  );
}










