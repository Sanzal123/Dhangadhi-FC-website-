import { useEffect, useState } from 'react';
import { get } from './api.js';

export function useApi(url) {
  const [state, setState] = useState({});
  useEffect(() => {
    let active = true;
    get(url)
      .then((data) => active && setState({ url, data }))
      .catch((error) => active && setState({ url, error }));
    return () => { active = false; };
  }, [url]);
  return state.url === url ? state : {};
}

export function useForm(send) {
  const [status, setStatus] = useState({});
  async function onSubmit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    setStatus({ busy: true });
    try {
      const result = await send(Object.fromEntries(new FormData(form)));
      form.reset();
      setStatus({ message: result?.message });
    } catch (error) {
      setStatus({ error: error.message });
    }
  }
  return { onSubmit, ...status };
}

const nepaliDigits = (value) => value.replace(/\d/g, (digit) => '०१२३४५६७८९'[Number(digit)]);

export const when = (v, language = 'en') => {
  const date = v ? v.replace('T', ' · ') : language === 'ne' ? 'मिति घोषणा हुन बाँकी' : 'Date to be announced';
  return language === 'ne' ? nepaliDigits(date) : date;
};

export const rs = (n, language = 'en') => {
  const formatted = Number(n).toLocaleString('en-US');
  const amount = language === 'ne' ? nepaliDigits(formatted) : formatted;
  return `${language === 'ne' ? 'रु.' : 'Rs.'} ${amount}`;
};
