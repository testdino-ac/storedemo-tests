// Demo store: serves ./public and a small in-memory API under /api.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { randomBytes } from 'node:crypto';

const port = Number(process.env.PORT ?? 4173);
const root = join(import.meta.dirname, 'public');
const products = JSON.parse(await readFile(join(import.meta.dirname, 'data/products.json'), 'utf8'));
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml' };

const users = [{ email: 'dana@example.com', password: 'demo-store-1', name: 'Dana' }];
const sessions = new Map(); // sid -> { user, cart: { [productId]: qty } }

const sid = req => (req.headers.cookie ?? '').match(/sid=(\w+)/)?.[1];
const session = (req, res) => {
  let id = sid(req);
  if (!id || !sessions.has(id)) {
    id = randomBytes(12).toString('hex');
    sessions.set(id, { user: null, cart: {}, discount: null });
    res.setHeader('set-cookie', `sid=${id}; Path=/; HttpOnly; SameSite=Lax`);
  }
  return sessions.get(id);
};
const body = async req => { let s = ''; for await (const c of req) s += c; return s ? JSON.parse(s) : {}; };
const send = (res, status, data) => { res.writeHead(status, { 'content-type': 'application/json' }); res.end(JSON.stringify(data)); };

// Re-read on each lookup so edits to discounts.json apply without a restart.
const discounts = async () => JSON.parse(await readFile(join(import.meta.dirname, 'data/discounts.json'), 'utf8'));
// A code is valid through the end of its `expires` day (server local time).
const today = () => new Date().toLocaleDateString('sv'); // YYYY-MM-DD
const findDiscount = async code => {
  const d = (await discounts()).find(x => x.code === String(code ?? '').trim().toUpperCase());
  if (!d) return { error: 'That discount code is not valid' };
  if (d.expires < today()) return { error: 'That discount code has expired' };
  return { discount: d };
};

const cartView = (cart, d) => {
  const items = Object.entries(cart).map(([id, qty]) => {
    const p = products.find(x => x.id === id);
    return { ...p, qty, line: p.price * qty };
  });
  const subtotal = items.reduce((s, i) => s + i.line, 0);
  const shipping = subtotal === 0 || subtotal >= 500 ? 0 : 15;
  const off = !d ? 0 : Math.min(subtotal, d.type === 'percent' ? Math.round(subtotal * d.value) / 100 : d.value);
  const discount = d ? { code: d.code, amount: off } : null;
  return { items, subtotal, shipping, discount, total: subtotal - off + shipping };
};

async function api(req, res, path) {
  const s = session(req, res);
  if (path === '/products') {
    const q = new URL(req.url, 'http://x').searchParams.get('q') ?? '';
    return send(res, 200, products.filter(p => p.name.includes(q)));
  }
  if (path === '/login' && req.method === 'POST') {
    const { email, password } = await body(req);
    const user = users.find(u => u.email === email && u.password === password);
    if (!user) return send(res, 401, { error: 'Wrong email or password' });
    s.user = { email: user.email, name: user.name };
    return send(res, 200, s.user);
  }
  if (path === '/me') return send(res, 200, { user: s.user, count: Object.values(s.cart).reduce((a, b) => a + b, 0) });
  if (path === '/cart' && req.method === 'GET') return send(res, 200, cartView(s.cart, s.discount));
  if (path === '/discount' && req.method === 'POST') {
    const { discount, error } = await findDiscount((await body(req)).code);
    if (error) return send(res, 400, { error });
    s.discount = discount;
    return send(res, 200, cartView(s.cart, s.discount));
  }
  if (path === '/discount/remove' && req.method === 'POST') {
    s.discount = null;
    return send(res, 200, cartView(s.cart));
  }
  if (path === '/cart' && req.method === 'POST') {
    const { id, qty } = await body(req);
    if (!products.some(p => p.id === id)) return send(res, 404, { error: 'No such product' });
    if (qty === undefined) s.cart[id] = (s.cart[id] ?? 0) + 1;
    else s.cart[id] = Number(qty);
    return send(res, 200, cartView(s.cart, s.discount));
  }
  if (path === '/order' && req.method === 'POST') {
    if (!s.user) return send(res, 401, { error: 'Sign in to place an order' });
    // Re-check the code at order time: it may have expired since it was applied.
    if (s.discount) {
      const { discount, error } = await findDiscount(s.discount.code);
      s.discount = discount ?? null;
      if (error) return send(res, 400, { error: error + '. Remove it or try another code.' });
    }
    const view = cartView(s.cart, s.discount);
    if (!view.items.length) return send(res, 400, { error: 'Your cart is empty' });
    s.cart = {};
    s.discount = null;
    return send(res, 200, { orderId: 'ORD-' + randomBytes(3).toString('hex').toUpperCase(), total: view.total });
  }
  return send(res, 404, { error: 'Not found' });
}

const pages = { '/': 'index.html', '/login': 'login.html', '/cart': 'cart.html', '/checkout': 'checkout.html' };
createServer(async (req, res) => {
  const path = new URL(req.url, 'http://x').pathname;
  try {
    if (path.startsWith('/api/')) return await api(req, res, path.slice(4));
    const file = join(root, normalize(pages[path] ?? path));
    const data = await readFile(file);
    res.writeHead(200, { 'content-type': types[extname(file)] ?? 'text/plain', 'cache-control': 'no-cache' });
    res.end(data);
  } catch (e) {
    if (e.code === 'ENOENT' || e.code === 'EISDIR') { res.writeHead(404).end('Not found'); return; }
    send(res, 500, { error: String(e) });
  }
}).listen(port, () => console.log(`Demo store on http://localhost:${port}`));
