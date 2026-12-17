// Demo store: serves the front end from ./store and a small in-memory API under /api.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { randomBytes } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';
import { quote } from './packing.mjs';
import { carrierRate } from './carrier.mjs';

const port = Number(process.env.PORT ?? 4173);
const root = join(import.meta.dirname, 'store');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.ico': 'image/x-icon', '.woff2': 'font/woff2' };
// Item sizes in litres, for the shipping quote.
const litres = name => 3 + ([...name].reduce((sum, c) => sum + c.charCodeAt(0), 0) % 7);
const id = () => randomBytes(12).toString('hex');

const users = new Map(); // token -> user
const orders = new Map();
const addUser = ({ firstname, lastname, email, password, address = [], verified = false }) => {
  const user = { _id: id(), token: id() + id(), firstname, lastname, email, password, contactNumber: '', address, verified, orders: [] };
  users.set(user.token, user);
  return user;
};
const withId = a => ({ ...a, _id: id(), firstName: a.firstName ?? a.firstname, firstname: a.firstname ?? a.firstName });
for (const [firstname, lastname] of [['Dana', 'Reed'], ['Sam', 'Ortiz'], ['Mia', 'Chen'], ['Lee', 'Novak']]) {
  const email = `${firstname.toLowerCase()}@example.com`;
  addUser({
    firstname, lastname, email, password: 'demo-store-1', verified: true,
    address: [withId({ firstname, email, street: '12 Harbor Street', city: 'Portland', state: 'Oregon', zipCode: '97201', country: 'United States' })],
  });
}

const publicUser = ({ password, token, ...u }) => ({ ...u, id: u._id });
const body = async req => { let s = ''; for await (const c of req) s += c; return s ? JSON.parse(s) : {}; };
const send = (res, status, data) => { res.writeHead(status, { 'content-type': 'application/json' }); res.end(JSON.stringify(data)); };
const byEmail = email => [...users.values()].find(u => u.email === email);

async function api(req, res, path) {
  const data = await body(req);
  if (path === '/register') {
    if (byEmail(data.email)) return send(res, 409, { success: false, message: 'User already exists' });
    const u = addUser(data);
    return send(res, 200, { success: true, message: 'User registered', user: { ...publicUser(u), token: u.token } });
  }
  if (path === '/login') {
    const u = byEmail(data.email);
    if (!u || u.password !== data.password) return send(res, 401, { success: false, message: 'Invalid credentials' });
    if (!u.verified) return send(res, 403, { success: false, message: 'Verify your email first' });
    return send(res, 200, { success: true, user: { ...publicUser(u), token: u.token } });
  }
  const me = users.get((req.headers.authorization ?? '').replace('Bearer ', ''));
  if (!me) return send(res, 401, { success: false, message: 'Token Missing' });
  if (path === '/me') return send(res, 200, { data: { data: { ...publicUser(me), orders: me.orders.map(o => orders.get(o)).filter(o => o.status !== 'Cancelled') } } });
  if (path === '/address' && req.method === 'POST') { me.address.push(withId(data.address)); return send(res, 200, { success: true, address: me.address }); }
  if (path === '/updateAddress') { me.address = me.address.map(a => (a._id === data.id ? { ...withId(data), _id: a._id } : a)); return send(res, 200, { success: true }); }
  if (path.startsWith('/address/')) { me.address = me.address.filter(a => a._id !== path.slice(9)); return send(res, 200, { success: true }); }
  if (path === '/cart') {
    const sizes = data.items.flatMap(i => Array(i.quantity).fill(litres(i.name)));
    const box = await carrierRate();
    const { boxes } = await quote(sizes);
    return send(res, 200, { items: sizes.length, boxes, shipping: boxes * box });
  }
  if (path === '/createOrder') {
    const order = { status: 'Processing', ...data, _id: id() };
    await delay(20); // write to the order database
    orders.set(order._id, order); me.orders.push(order._id);
    return send(res, 200, { success: true, orderId: order._id });
  }
  if (path.startsWith('/findOrder/')) {
    const o = orders.get(path.slice(11));
    return o && me.orders.includes(o._id) ? send(res, 200, { success: true, order: o }) : send(res, 404, { success: false, message: 'Order not found' });
  }
  return send(res, 404, { success: false, message: 'Not found' });
}

createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  try {
    if (path.startsWith('/api/')) return await api(req, res, path.slice(4));
    const file = join(root, normalize(path));
    const data = await readFile(extname(file) ? file : join(root, 'index.html'));
    res.writeHead(200, { 'content-type': types[extname(file)] ?? 'text/html', 'cache-control': 'no-cache' });
    res.end(data);
  } catch (e) {
    if (e.code === 'ENOENT') { res.writeHead(404).end('Not found'); return; }
    send(res, 500, { success: false, message: String(e) });
  }
}).listen(port, () => console.log(`Demo store on http://localhost:${port}`));
