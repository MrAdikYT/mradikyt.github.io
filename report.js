(function () {
  const ENDPOINT = 'https://report-button.mradikyt.workers.dev';
  const ITEMS = '.qq,.tq,.task,.dq,.gq,.mq,.sol,.zad,.qgroup ~ .q,[data-report]';
  const REASONS = [
    ['zadani', 'Špatné zadání nebo otázka'],
    ['reseni', 'Špatné řešení nebo odpověď'],
    ['grafika', 'Špatný obrázek nebo graf'],
    ['chyba', 'Něco na stránce nefunguje'],
    ['preklep', 'Překlep nebo formátování'],
  ];
  if (!ENDPOINT || !window.fetch) return;

  const css = `
  .rb-btn{display:block;width:max-content;margin:10px 0 0 auto;font:inherit;font-size:.85rem;line-height:1.4;color:var(--muted,#5f6672);cursor:pointer;border:1px solid var(--line,var(--border,#e3e6eb));border-radius:999px;padding:3px 12px;user-select:none;background:var(--bg,transparent)}
  .rb-btn:hover,.rb-btn:focus-visible{color:var(--bad,#c62828);border-color:var(--bad,#c62828);outline:none}
  .rb-btn.rb-done{cursor:default;color:var(--ok,#1a7f37);border-color:var(--ok,#1a7f37)}
  .rb-btn.rb-in{display:inline-block;margin:0 0 0 10px;vertical-align:middle;font-size:.75rem;font-weight:400;letter-spacing:0;text-transform:none;padding:1px 9px}
  .rb-page .rb-btn{font-size:.95rem;padding:6px 16px;margin:0}
  .rb-page{margin:24px 0 0}
  .rb-ov{position:fixed;inset:0;z-index:9999;display:none;align-items:center;justify-content:center;background:rgba(10,12,16,.55);padding:16px}
  .rb-ov.rb-open{display:flex}
  .rb-pn{width:min(400px,100%);background:var(--card,var(--surface,#fff));color:var(--ink,var(--text,#15181e));border:1px solid var(--line,var(--border,#e3e6eb));border-radius:10px;box-shadow:0 8px 32px rgba(0,0,0,.25);padding:18px 18px 14px;font-family:var(--sans,system-ui,sans-serif)}
  .rb-h{font-weight:600;font-size:1.05rem}
  .rb-s{color:var(--muted,#5f6672);font-size:.85rem;margin:2px 0 12px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .rb-o{display:flex;gap:10px;align-items:center;padding:9px 12px;margin:6px 0;border:1px solid var(--line,var(--border,#e3e6eb));border-radius:8px;cursor:pointer;font-size:.95rem}
  .rb-o:hover{border-color:var(--accent,var(--fei,#00a499))}
  .rb-o.rb-sel{border-color:var(--accent,var(--fei,#00a499));background:var(--accent-soft,var(--fei-soft,#e0f4f2))}
  .rb-o input{accent-color:var(--accent,var(--fei,#00a499));margin:0}
  .rb-f{display:flex;justify-content:flex-end;gap:8px;margin-top:14px}
  .rb-f span{font:inherit;font-size:.95rem;padding:7px 14px;border-radius:6px;cursor:pointer;border:1px solid var(--line,var(--border,#e3e6eb));user-select:none}
  .rb-f .rb-go{background:var(--accent,var(--fei,#00a499));border-color:transparent;color:#fff;font-weight:600}
  .rb-f .rb-go[aria-disabled=true]{opacity:.45;cursor:default}
  .rb-msg{text-align:center;padding:14px 0 6px}
  .rb-msg b{display:block;font-size:1.05rem;margin-bottom:4px}`;

  const path = location.pathname.replace(/\/+$/, '/index').replace(/\.html$/, '');
  const parts = path.split('/').filter(Boolean);
  const web = parts.length > 1 ? parts[0] : 'hub';
  const page = (parts.length > 1 ? parts.slice(1) : parts).join('/').replace(/[^A-Za-z0-9._\-\/]/g, '-').slice(0, 120) || 'index';

  function hash(s) {
    let h = 0x811c9dc5;
    for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193);
    return (h >>> 0).toString(16).padStart(8, '0');
  }

  function clean(node) {
    const c = node.cloneNode(true);
    c.querySelectorAll('br').forEach((x) => x.replaceWith(' '));
    c.querySelectorAll('.rb-btn,.why,.score,details,button,input,select,script,style').forEach((x) => x.remove());
    return c.textContent.replace(/\s+/g, ' ').trim();
  }

  function textOf(el) {
    if (el.hasAttribute('data-report-label')) return el.getAttribute('data-report-label');
    const head = el.querySelector('.qt,.ti,.th,.sq,:scope > h4');
    let t = clean(head || el);
    const num = (t.match(/^\d+\.?/) || [''])[0];
    t = t.replace(/^\d+\.\s*/, '');
    const next = el.nextElementSibling;
    if (!t && next && next.tagName !== 'DETAILS') t = num + ' ' + clean(next);
    return t.trim().slice(0, 300);
  }

  const sentKey = (item) => `rb:${web}/${page}/${item}`;
  const wasSent = (item) => { try { return !!localStorage.getItem(sentKey(item)); } catch (e) { return false; } };

  let ov, pn, cur = null, pick = null;

  function panel() {
    pn.innerHTML = `<div class="rb-h">Nahlásit chybu</div><div class="rb-s"></div>
      ${REASONS.map(([k, t]) => `<label class="rb-o"><input type="radio" name="rb-r" value="${k}"><span>${t}</span></label>`).join('')}
      <div class="rb-f"><span class="rb-no" role="button" tabindex="0">Zrušit</span><span class="rb-go" role="button" tabindex="0" aria-disabled="true">Odeslat</span></div>`;
    pn.querySelector('.rb-s').textContent = cur.text || document.title;
    pn.querySelectorAll('input').forEach((inp) => inp.addEventListener('change', () => {
      pick = inp.value;
      pn.querySelectorAll('.rb-o').forEach((o) => o.classList.toggle('rb-sel', o.contains(inp)));
      pn.querySelector('.rb-go').setAttribute('aria-disabled', 'false');
    }));
    act(pn.querySelector('.rb-no'), close);
    act(pn.querySelector('.rb-go'), send);
  }

  function act(el, fn) {
    el.addEventListener('click', fn);
    el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn(); } });
  }

  function open(item, text, btn) {
    if (!ov) {
      ov = document.createElement('div'); ov.className = 'rb-ov';
      ov.innerHTML = '<div class="rb-pn" role="dialog" aria-modal="true" aria-label="Nahlásit chybu"></div>';
      document.body.appendChild(ov);
      pn = ov.firstChild;
      ov.addEventListener('click', (e) => { if (e.target === ov) close(); });
      document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && ov.classList.contains('rb-open')) close(); });
    }
    cur = { item, text, btn }; pick = null;
    panel();
    ov.classList.add('rb-open');
    pn.querySelector('input').focus();
  }

  function close() { if (ov) ov.classList.remove('rb-open'); }

  function message(title, sub) {
    pn.innerHTML = `<div class="rb-msg"><b>${title}</b><span>${sub}</span></div>`;
    setTimeout(close, 1500);
  }

  async function send() {
    const go = pn.querySelector('.rb-go');
    if (!pick || go.getAttribute('aria-disabled') === 'true') return;
    go.setAttribute('aria-disabled', 'true'); go.textContent = 'Odesílám…';
    try {
      const res = await fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ web, page, item: cur.item, reason: pick, text: cur.text }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) throw new Error(data.error || 'fail');
      try { localStorage.setItem(sentKey(cur.item), '1'); } catch (e) {}
      done(cur.btn);
      message('Díky!', 'Chyba je nahlášená, opravím ji.');
    } catch (e) {
      message('Nepovedlo se odeslat', 'Zkus to prosím za chvíli znovu.');
    }
  }

  function done(btn) { btn.classList.add('rb-done'); btn.textContent = '✓ Nahlášeno'; btn.removeAttribute('tabindex'); }

  function button(host, item, text, label, extra) {
    const b = document.createElement('span');
    b.className = 'rb-btn' + (extra ? ' ' + extra : '');
    b.setAttribute('role', 'button'); b.tabIndex = 0;
    b.textContent = label;
    if (wasSent(item)) done(b);
    else act(b, () => { if (!b.classList.contains('rb-done')) open(item, typeof text === 'function' ? text() : text, b); });
    host.appendChild(b);
  }

  function scan() {
    document.querySelectorAll(ITEMS).forEach((el) => {
      if (el.querySelector(':scope > .rb-btn') || el.parentElement.closest(ITEMS)) return;
      const t = textOf(el);
      if (!t) return;
      const item = el.getAttribute('data-report') ? hash('id:' + el.getAttribute('data-report')) : hash(t);
      button(el, item, t, '⚑ Nahlásit chybu');
    });
    document.querySelectorAll('main h2, main h3').forEach((h) => {
      if (h.querySelector('.rb-btn') || h.closest(ITEMS) || h.closest('header,footer,nav,.rb-ov')) return;
      const title = clean(h);
      if (!title) return;
      button(h, hash('sec:' + title), () => section(h, title), '⚑ Nahlásit', 'rb-in');
    });
  }

  function section(h, title) {
    let t = title, n = h.nextElementSibling;
    while (n && t.length < 300 && !/^H[1-3]$/.test(n.tagName)) { t += ' | ' + clean(n); n = n.nextElementSibling; }
    return t.slice(0, 300);
  }

  function start() {
    if (!document.getElementById('rb-style')) {
      const st = document.createElement('style'); st.id = 'rb-style'; st.textContent = css; document.head.appendChild(st);
    }
    scan();
    const host = document.querySelector('footer.lesson') || document.querySelector('main') || document.body;
    const wrap = document.createElement('div'); wrap.className = 'rb-page';
    host.appendChild(wrap);
    button(wrap, 'page', () => document.title, '⚑ Nahlásit chybu na této stránce');
    let t = null;
    new MutationObserver(() => { clearTimeout(t); t = setTimeout(scan, 50); })
      .observe(document.body, { childList: true, subtree: true });
  }

  window.Report = { scan };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
