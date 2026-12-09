const { spawn } = require('child_process');
const http = require('http');
const chrome = spawn("google-chrome", ["--headless=new","--no-sandbox","--disable-gpu","--remote-debugging-port=9397","about:blank"]);
const get = (u) => new Promise((res, rej) => http.get(u, r => { let d=''; r.on('data',c=>d+=c); r.on('end',()=>res(JSON.parse(d))); }).on('error', rej));
(async () => {
  let targets;
  for (let i=0;i<30;i++){ try { targets = await get('http://127.0.0.1:9397/json'); break; } catch(e){ await new Promise(r=>setTimeout(r,300)); } }
  const page = targets.find(t => t.type === 'page');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  let id = 0; const pending = {};
  const send = (method, params={}) => new Promise(res => { const i = ++id; pending[i] = res; ws.send(JSON.stringify({id:i, method, params})); });
  ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && pending[d.id]) { pending[d.id](d.result); delete pending[d.id]; } };
  await new Promise(r => ws.onopen = r);
  for (const width of [320, 360, 768, 1024, 1280, 1440]) {
    await send('Emulation.setDeviceMetricsOverride', { width, height: 800, deviceScaleFactor: 1, mobile: width < 700 });
    await send('Page.navigate', { url: 'file://' + require('path').resolve(__dirname, '..', 'index.html') });
    await new Promise(r => setTimeout(r, 800));
    const r = await send('Runtime.evaluate', { expression: `JSON.stringify({sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, offenders: [...document.querySelectorAll('body *')].filter(e => !e.closest('.ticker-viewport, .toc') && e.getBoundingClientRect().right > document.documentElement.clientWidth + 1).map(e => e.tagName + '.' + e.className).slice(0,5)})`, returnByValue: true });
    console.log(width, r.result.value);
  }
  ws.close(); chrome.kill();
})();
