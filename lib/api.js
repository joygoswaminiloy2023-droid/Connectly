export async function api(url, method = 'GET', body) {
  const isForm = typeof FormData !== 'undefined' && body instanceof FormData;
  const res = await fetch(url, { method, headers: body && !isForm ? { 'Content-Type': 'application/json' } : undefined, body: isForm ? body : body && JSON.stringify(body) });
  const data = await res.json().catch(() => ({ error: 'Server error. Check the terminal running the app.' }));
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}
