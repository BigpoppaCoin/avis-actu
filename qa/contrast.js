const { spawn } = require('child_process');
const http = require('http');
const chrome = spawn('google-chrome', ['--headless=new','--no-sandbox','--disable-gpu','--remote-debugging-port=9391','about:blank']);
const get = (u) => new Promise((res, rej) => http.get(u, r => { let d=''; r.on('data',c=>d+=c); r.on('end',()=>res(JSON.parse(d))); }).on('error', rej));
(async () => {
  let targets;
  for (let i=0;i<30;i++){ try { targets = await get('http://127.0.0.1:9391/json'); break; } catch(e){ await new Promise(r=>setTimeout(r,300)); } }
  const page = targets.find(t => t.type === 'page');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  let id = 0; const pending = {};
  const send = (method, params={}) => new Promise(res => { const i = ++id; pending[i] = res; ws.send(JSON.stringify({id:i, method, params})); });
  ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && pending[d.id]) { pending[d.id](d.result); delete pending[d.id]; } };
  await new Promise(r => ws.onopen = r);
  const WIDTHS = (process.argv[2] || '1280,360').split(',').map(Number);
  const allRows = [];
  for (const W of WIDTHS) {
  await send('Emulation.setDeviceMetricsOverride', { width: W, height: 900, deviceScaleFactor: 1, mobile: W < 1024 });
  await send('Page.navigate', { url: 'file:///workspace/avis-actu/index.html' });
  await new Promise(r => setTimeout(r, 1000));
  await send('Runtime.evaluate', { expression: `document.querySelectorAll('#quiz .quiz-answers .btn')[2].click(); document.querySelectorAll('#angle-buttons .btn')[0].click(); document.querySelectorAll('details.more').forEach(function(d){d.open=true;});` });
  await new Promise(r => setTimeout(r, 300));
  const expr = `(() => {
    const parse = (c) => { let m = c.match(/rgba?\\(([^)]+)\\)/); if (m) { const p = m[1].split(/[ ,\\/]+/).filter(Boolean).map(s => parseFloat(s)); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; } m = c.match(/color\\(srgb ([^)]+)\\)/); if (m) { const p = m[1].split(/[ \\/]+/).filter(Boolean).map(s => parseFloat(s)); return { r: p[0] * 255, g: p[1] * 255, b: p[2] * 255, a: p.length > 3 ? p[3] : 1 }; } return null; };
    const blend = (fg, bg) => ({ r: fg.r * fg.a + bg.r * (1 - fg.a), g: fg.g * fg.a + bg.g * (1 - fg.a), b: fg.b * fg.a + bg.b * (1 - fg.a), a: 1 });
    const bgOf = (el) => {
      let acc = null; let e = el;
      const stack = [];
      while (e) { const c = parse(getComputedStyle(e).backgroundColor); if (c && c.a > 0) stack.push(c); e = e.parentElement; }
      let bg = { r: 255, g: 255, b: 255, a: 1 };
      for (let i = stack.length - 1; i >= 0; i--) bg = blend(stack[i], bg);
      return bg;
    };
    const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); };
    const cr = (a, b) => { const la = lum(a), lb = lum(b); return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05); };
    const hex = (c) => '#' + [c.r, c.g, c.b].map(v => Math.round(v).toString(16).padStart(2, '0')).join('').toUpperCase();
    const out = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const seen = new Set();
    let n;
    while ((n = walker.nextNode())) {
      if (!n.textContent.trim()) continue;
      const el = n.parentElement;
      if (!el || seen.has(el)) continue;
      if (el.closest('noscript')) continue;
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden') continue;
      seen.add(el);
      const fg = parse(cs.color);
      const bg = bgOf(el);
      const fgb = blend(fg, bg);
      const size = parseFloat(cs.fontSize);
      const bold = parseInt(cs.fontWeight) >= 700;
      const large = size >= 24 || (bold && size >= 18.66);
      const ratio = cr(fgb, bg);
      const need = large ? 3 : 4.5;
      out.push({ el: el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.split(' ').join('.') : ''), text: n.textContent.trim().slice(0, 40), fg: hex(fgb), bg: hex(bg), size: Math.round(size), ratio: Math.round(ratio * 100) / 100, need, pass: ratio >= need });
    }
    // pseudo-elements (numbers) 
    for (const sel of ['.reflexes > li', '.summary-list li', '.rail-index li', '.ticker-list li', 'details.more > summary']) {
      const el = document.querySelector(sel);
      if (!el) continue;
      const ps = getComputedStyle(el, '::before');
      if (ps.content === 'none' || ps.display === 'none') continue;
      const fg = parse(ps.color); const ownBg = parse(ps.backgroundColor); const bg = ownBg && ownBg.a > 0 ? blend(ownBg, bgOf(el)) : bgOf(el);
      const size = parseFloat(ps.fontSize);
      const ratio = cr(blend(fg, bg), bg);
      const large = size >= 24;
      out.push({ el: sel + '::before', text: ps.content, fg: hex(fg), bg: hex(bg), size: Math.round(size), ratio: Math.round(ratio * 100) / 100, need: large ? 3 : 4.5, pass: ratio >= (large ? 3 : 4.5) });
    }
    return JSON.stringify(out);
  })()`;
  const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true });
  for (const x of JSON.parse(r.result.value)) allRows.push(x);
  }
  const rows = allRows;
  const groups = {};
  for (const x of rows) {
    const k = `${x.fg} on ${x.bg}`;
    if (!groups[k]) groups[k] = { ratio: x.ratio, items: [], fails: 0 };
    groups[k].items.push(`${x.el} (${x.size}px${x.need === 3 ? ', grand texte' : ''})`);
    if (!x.pass) groups[k].fails++;
  }
  for (const [k, g] of Object.entries(groups)) {
    console.log(`${g.fails ? 'FAIL' : 'OK  '} ${k} : ${g.ratio}:1 — ${g.items.length} élément(s) — ex. ${g.items.slice(0, 4).join(' ; ')}`);
  }
  ws.close(); chrome.kill();
})();
