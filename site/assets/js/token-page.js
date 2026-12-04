/* GILDMIND: the token page extras (ES module; an inline script would be blocked by the CSP).
   1. Our wallets: renders config.js devWallets ({ address, role, rule }) into [data-wallets], each linked to the explorer.
   2. Burns: config.js burns ({ tx, amount, at, from }) into [data-burns], each linked to its transaction.
   3. The hero status card: wallet and burn counts from the same config (the contract address itself is shown only on the home page). */
const D = document;
const cfg = () => window.GILDMIND || {};
function wallets() {
  const c = cfg(), u = D.querySelector('[data-wallets]'), w = c.devWallets || [];
  if (!u || !w.length) return;
  u.textContent = '';
  for (const x of w) {
    const li = D.createElement('li'), b = D.createElement('b'), a = D.createElement('a'), p = D.createElement('span');
    b.textContent = x.role || 'Wallet'; a.textContent = x.address; a.href = (c.explorer || '') + '/address/' + x.address; a.target = '_blank'; a.rel = 'noopener noreferrer';
    p.textContent = x.rule || '';
    li.append(b, a, p); u.append(li);
  }
}
function burns() {
  const c = cfg(), u = D.querySelector('[data-burns]'), list = c.burns || [];
  if (!u || !list.length) return;
  u.textContent = '';
  let total = 0;
  for (const x of list) {
    total += +x.amount || 0;
    const li = D.createElement('li'), b = D.createElement('b'), a = D.createElement('a'), p = D.createElement('span');
    b.textContent = 'Burn'; a.textContent = x.tx.slice(0, 10) + '…' + x.tx.slice(-6); a.href = (c.explorer || '') + '/tx/' + x.tx; a.target = '_blank'; a.rel = 'noopener noreferrer';
    p.textContent = Number(x.amount).toLocaleString('en-US') + ' $GILDMIND from the ' + (x.from || 'creator').toLowerCase() + ' wallet · ' + (x.at || '').replace('T', ' ').replace(':00Z', ' UTC');
    li.append(b, a, p); u.append(li);
  }
  const li = D.createElement('li'), b = D.createElement('b'), p = D.createElement('span');
  b.textContent = 'Total'; p.textContent = total.toLocaleString('en-US') + ' $GILDMIND burned (' + (total / 1e7).toFixed(2) + '% of supply)';
  li.append(b, p); u.append(li);
}
function status() {
  const c = cfg(), w = (c.devWallets || []).length, n = (c.burns || []).length, ca = /^0x[0-9a-fA-F]{40}$/.test(c.contractAddress || '');
  const set = (sel, t) => { const el = D.querySelector(sel); if (el) el.textContent = t; };
  if (w) set('[data-tk-wallets]', w + ' listed below');
  if (n) set('[data-tk-burns]', n + ' listed below');
  if (ca) set('[data-tk-ca]', 'Live · copy it from the home page');
}
function boot() { wallets(); burns(); status(); }
if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', boot); else boot();
