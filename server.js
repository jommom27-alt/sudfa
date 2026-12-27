const express = require('express');
const app = express();
const server = require('http').createServer(app);
const io = require('socket.io')(server, { maxHttpBufferSize: 4096 });
app.use(express.static('public'));

const clean = require('./filter');
let waiting = null;

// عدّل القائمة كما تريد: الكلمة المكتوبة ← الكلمة التي تظهر
const swaps = {
  'مرحبا':'يا قمر الزمان', 'مرحباً':'يا قمر الزمان', 'كيفك':'كيف حال بطاطسك',
  'نعم':'أكيد يا كابتن', 'لا':'مستحيل يا فيلسوف', 'انا':'العبد الفضائي', 'أنا':'العبد الفضائي',
  'انت':'يا كائن', 'أنت':'يا كائن', 'بيت':'قلعة', 'اكل':'وقود', 'أكل':'وقود',
  'نوم':'سبات شتوي', 'تمام':'على سنجة عشرة', 'باي':'أراك في المريخ'
};
const twist = t => t.replace(/[\p{L}\p{M}]+/gu, w => Object.hasOwn(swaps, w) ? swaps[w] : w);
const reports = new Map(); // ip -> Set of reporter ips
const bans = new Map();    // ip -> ban expiry

// آخر عنوان في x-forwarded-for يضيفه بروكسي الاستضافة
const ipOf = s => process.env.TRUST_PROXY
  ? String(s.handshake.headers['x-forwarded-for'] || s.handshake.address).split(',').pop().trim()
  : s.handshake.address;

io.use((s, next) => (bans.get(ipOf(s)) > Date.now() ? next(new Error('banned')) : next()));

function leave(s) {
  if (waiting === s) waiting = null;
  const p = s.partner;
  if (p) { s.partner = p.partner = null; p.emit('left'); }
}

io.on('connection', s => {
  let last = 0;
  s.on('find', () => {
    leave(s);
    if (waiting && waiting.connected) {
      const p = waiting; waiting = null;
      s.partner = p; p.partner = s;
      s.emit('matched'); p.emit('matched');
    } else { waiting = s; s.emit('waiting'); }
  });
  s.on('msg', t => {
    if (!s.partner || typeof t !== 'string' || Date.now() - last < 400) return;
    last = Date.now();
    const out = twist(clean(t.slice(0, 500)));
    s.partner.emit('msg', out);
    s.emit('sent', out);
  });
  s.on('report', () => {
    const p = s.partner;
    if (!p) return;
    const bad = ipOf(p);
    const set = reports.get(bad) || new Set();
    reports.set(bad, set.add(ipOf(s)));
    console.log('REPORT', new Date().toISOString(), bad, set.size);
    leave(s);
    if (set.size >= 3) { // ثلاثة مبلغين مختلفين = حظر 24 ساعة
      bans.set(bad, Date.now() + 86400000);
      reports.delete(bad);
      for (const x of io.sockets.sockets.values())
        if (ipOf(x) === bad) { x.emit('banned'); x.disconnect(true); }
    }
  });
  s.on('stop', () => leave(s));
  s.on('disconnect', () => leave(s));
});

server.listen(process.env.PORT || 3000, () => console.log('http://localhost:3000'));
