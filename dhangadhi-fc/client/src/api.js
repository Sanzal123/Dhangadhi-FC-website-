let token;
let sessionRequest;

export async function getSession() {
  if (!sessionRequest) {
    sessionRequest = get('/session')
      .then((data) => {
        token = data.csrf;
        return data;
      })
      .finally(() => { sessionRequest = null; });
  }
  return sessionRequest;
}

export async function get(url) {
  const res = await fetch(`/api${url}`, { cache: 'no-store' });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || 'Could not reach the server.'), { status: res.status });
  return data;
}

export async function post(url, body, retry = true) {
  if (!token) await getSession();
  const res = await fetch(`/api${url}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': token },
    body: JSON.stringify(body),
  });
  // The session may have changed (server restart or admin login): get a new token and try once more
  if (res.status === 403 && retry) {
    await getSession();
    return post(url, body, false);
  }
  const data = await res.json().catch(() => ({}));
  if (data.csrf) token = data.csrf;
  if (!res.ok) throw Object.assign(new Error(data.error || 'Could not reach the server.'), { status: res.status, code: data.code });
  return data;
}
