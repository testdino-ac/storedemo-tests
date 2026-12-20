export const money = n => '$' + n.toFixed(2);
export const api = async (path, data) => {
  const res = await fetch('/api' + path, data === undefined ? {} : { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error);
  return json;
};
export async function header() {
  const { user, count } = await api('/me');
  document.body.insertAdjacentHTML('afterbegin', `
    <header>
      <a class="logo" href="/">Demo Store</a>
      <nav aria-label="Main">
        <a href="/">Products</a>
        <a href="/cart">Cart (${count})</a>
        ${user ? `<span>Hi, ${user.name}</span>` : '<a href="/login">Sign in</a>'}
      </nav>
    </header>`);
  return user;
}
