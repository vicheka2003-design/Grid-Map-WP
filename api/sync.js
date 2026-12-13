// Vercel serverless function: the browser only ever sees /api/sync.
// The Apps Script address and the secret token live in Vercel environment variables.
const COLS = ['works', 'notams'];

module.exports = async (req, res) => {
  const url = process.env.APPS_SCRIPT_URL, token = process.env.APPS_SCRIPT_TOKEN;
  res.setHeader('Cache-Control', 'no-store');
  if (!url || !token) return res.status(500).json({ error: 'Set APPS_SCRIPT_URL and APPS_SCRIPT_TOKEN in Vercel.' });
  try {
    let r;
    if (req.method === 'GET') {
      const c = String(req.query.c || '');
      if (!COLS.includes(c)) return res.status(400).json({ error: 'Unknown collection' });
      r = await fetch(url + (url.includes('?') ? '&' : '?') + 'token=' + encodeURIComponent(token) + '&c=' + c, { redirect: 'follow' });
    } else if (req.method === 'POST') {
      const b = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
      if (!COLS.includes(b.c) || !['set', 'delete'].includes(b.op) || !/^[\w:.-]{1,80}$/.test(String(b.id || ''))) return res.status(400).json({ error: 'Bad request' });
      r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ token, op: b.op, c: b.c, id: b.id, data: b.data }), redirect: 'follow' });
    } else return res.status(405).json({ error: 'Method not allowed' });
    const text = await r.text();
    let j; try { j = JSON.parse(text); } catch (_) { return res.status(502).json({ error: 'Apps Script did not return JSON. Check the web app is deployed for Anyone.' }); }
    return res.status(j.error ? 502 : 200).json(j);
  } catch (e) { return res.status(502).json({ error: 'Could not reach Apps Script' }); }
};
