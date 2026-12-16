/* Web Worker chạy Pikafish 2024-08-31 (GPL-3.0, bản 1 luồng tự biên dịch).
   Mã nguồn và bản vá: xem trang "Giấy phép" trong tab Hướng dẫn. */
const NETS = ['pikafish-nnue.bin'], NET_ID = 'pikafish-2024-08-31', NET_SIZE = 22758893;
let M = null;
const post = (type, data) => self.postMessage(Object.assign({ type }, data || {}));

function idb() {
  return new Promise((ok, no) => {
    try { const r = indexedDB.open('xq-engine', 1); r.onupgradeneeded = () => r.result.createObjectStore('f'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }
    catch (e) { no(e); }
  });
}
async function cacheGet() {
  try { const db = await idb(); return await new Promise(ok => { const q = db.transaction('f').objectStore('f').get(NET_ID); q.onsuccess = () => ok(q.result || null); q.onerror = () => ok(null); }); }
  catch (e) { return null; }
}
async function cachePut(buf) {
  try { const db = await idb(); await new Promise(ok => { const t = db.transaction('f', 'readwrite'); t.objectStore('f').put(buf, NET_ID); t.oncomplete = ok; t.onerror = ok; t.onabort = ok; }); return true; }
  catch (e) { return false; }
}
async function download() {
  let r = null, why = '';
  for (const u of NETS) { try { r = await fetch(u); if (r.ok) break; why = 'HTTP ' + r.status; r = null; } catch (e) { why = String(e.message || e); r = null; } }
  if (!r) throw new Error('không tải được tệp não máy (' + why + ')');
  const total = +r.headers.get('content-length') || NET_SIZE;
  if (!r.body || !r.body.getReader) { const b = await r.arrayBuffer(); post('progress', { got: b.byteLength, total }); return b; }
  const rd = r.body.getReader(), parts = []; let got = 0, last = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; if (got - last > 262144) { last = got; post('progress', { got, total }); } }
  const out = new Uint8Array(got); let o = 0; for (const p of parts) { out.set(p, o); o += p.length; }
  post('progress', { got, total });
  return out.buffer;
}
async function init(hash) {
  const t0 = Date.now();
  let buf = await cacheGet(), from = 'cache';
  if (!buf || buf.byteLength !== NET_SIZE) { from = 'net'; buf = await download(); if (buf.byteLength !== NET_SIZE) throw new Error('Tệp não máy bị thiếu (' + buf.byteLength + ' byte)'); }
  const tNet = Date.now();
  importScripts('pikafish.js');
  const lines = [];
  M = await self.Pikafish({ print: l => lines.push(l), printErr: () => {}, locateFile: f => f });
  M.FS.writeFile('/pikafish.nnue', new Uint8Array(buf));
  M.__lines = lines;
  run(['uci', 'setoption name Hash value ' + (hash || 32), 'isready']);
  if (!lines.some(l => l === 'readyok') || lines.some(l => /ERROR/.test(l))) throw new Error('Pikafish không nạp được tệp não: ' + lines.filter(l => /ERROR/.test(l)).join(' '));
  let cached = from === 'cache';
  if (from === 'net') cached = await cachePut(buf);
  post('ready', { from, cached, msNet: tNet - t0, msInit: Date.now() - tNet });
}
function run(cmds) {
  const L = M.__lines; L.length = 0;
  for (const c of cmds) M.ccall('uci_command', null, ['string'], [c]);
  return L.slice();
}
self.onmessage = async e => {
  const m = e.data;
  try {
    if (m.type === 'init') await init(m.hash);
    else if (m.type === 'cmd') { const t = Date.now(); const out = run(m.cmds); post('out', { id: m.id, out, ms: Date.now() - t }); }
  } catch (err) { post('error', { id: m.id, msg: String(err && err.message || err) }); }
};
