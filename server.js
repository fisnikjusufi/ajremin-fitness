/**
 * AJREMIN JUSUFI - Server kryesor
 * ---------------------------------
 * Express (API + statike) + Socket.io (chat live + prezenca online)
 * Ruajtja e te dhenave: skedar JSON i thjeshte (data/db.json)
 *
 * PARALAJMERIM SIGURIE (lexoje para se ta vesh online):
 * Kjo eshte nje baze pune FUNKSIONALE, jo vetem "demo". Fjalekalimi i adminit
 * konfigurohet me variabel ambienti ADMIN_PASSWORD (shih .env.example).
 * Per prodhim serioz konsidero nje DB te vertete (Postgres/Mongo) ne vend te
 * skedarit JSON, sidomos nese do kesh shume klient njekohesisht.
 */

require('dotenv').config();
const express = require('express');
const http = require('http');
const path = require('path');
const fs = require('fs');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });

const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'ndrysho-kete-sekret-para-se-ta-vesh-online';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'ajremin2026';
const DB_PATH = path.join(__dirname, 'data', 'db.json');

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));
app.use('/admin', express.static(path.join(__dirname, 'admin')));

// ---------- Ndihmese per DB (skedar JSON) ----------
function readDB() {
  try {
    const db = JSON.parse(fs.readFileSync(DB_PATH, 'utf-8'));
    if (!db.slots) db.slots = [];
    if (!db.messages) db.messages = [];
    if (!db.presence) db.presence = {};
    return db;
  } catch (e) {
    return { slots: [], messages: [], presence: {} };
  }
}
function writeDB(data) {
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2));
}
function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

// ---------- Auth Admin ----------
function requireAdmin(req, res, next) {
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Ska token. Kyçu si admin.' });
  try {
    req.admin = jwt.verify(token, JWT_SECRET);
    next();
  } catch (e) {
    return res.status(401).json({ error: 'Sesioni ka skaduar. Kyçu perseri.' });
  }
}

app.post('/api/admin/login', (req, res) => {
  const { password } = req.body || {};
  if (password !== ADMIN_PASSWORD) {
    return res.status(401).json({ error: 'Fjalekalim i gabuar.' });
  }
  const token = jwt.sign({ role: 'admin' }, JWT_SECRET, { expiresIn: '12h' });
  res.json({ token });
});

// ---------- TERMINET (Slots) ----------
// Admini krijon terminet e lira; klienti thjesht i shikon dhe klikon per te rezervuar.

// Publike: lista e termineve TE LIRA (per faqen kryesore)
app.get('/api/slots', (req, res) => {
  const db = readDB();
  const today = new Date().toISOString().slice(0, 10);
  const free = db.slots
    .filter(s => s.status === 'e lire' && s.date >= today)
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  res.json(free);
});

// Publike: klienti rezervon nje termin te caktuar duke klikuar
app.post('/api/slots/:id/book', (req, res) => {
  const { name, phone, note } = req.body || {};
  if (!name || !phone) return res.status(400).json({ error: 'Plotëso emrin dhe telefonin.' });
  const db = readDB();
  const slot = db.slots.find(s => s.id === req.params.id);
  if (!slot) return res.status(404).json({ error: 'Ky termin nuk ekziston më.' });
  if (slot.status !== 'e lire') {
    return res.status(409).json({ error: 'Ky termin është zënë tashmë. Zgjidh një tjetër.' });
  }
  slot.status = 'e rezervuar';
  slot.client = { name, phone, note: note || '' };
  slot.bookedAt = new Date().toISOString();
  writeDB(db);
  io.emit('slot-booked', { id: slot.id }); // i thote te gjithe vizitoreve qe ta heqin nga lista e lire
  io.to('admin-room').emit('slot-updated', slot);
  res.json({ ok: true, slot });
});

// Admin: te gjitha terminet (te lira + te rezervuara)
app.get('/api/admin/slots', requireAdmin, (req, res) => {
  const db = readDB();
  const list = db.slots.slice().sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  res.json(list);
});

// Admin: krijon nje termin te ri te lire
app.post('/api/admin/slots', requireAdmin, (req, res) => {
  const { date, time } = req.body || {};
  if (!date || !time) return res.status(400).json({ error: 'Zgjidh daten dhe oren.' });
  const db = readDB();
  const exists = db.slots.some(s => s.date === date && s.time === time);
  if (exists) return res.status(409).json({ error: 'Ky termin ekziston tashmë.' });
  const slot = { id: uid(), date, time, status: 'e lire', client: null, createdAt: new Date().toISOString() };
  db.slots.push(slot);
  writeDB(db);
  io.emit('slot-created', slot);
  res.json({ ok: true, slot });
});

// Admin: ndrysho nje termin (p.sh. liroje nje termin te rezervuar, ose ndrysho daten/oren)
app.put('/api/admin/slots/:id', requireAdmin, (req, res) => {
  const db = readDB();
  const idx = db.slots.findIndex(s => s.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Nuk u gjet.' });
  db.slots[idx] = { ...db.slots[idx], ...req.body };
  writeDB(db);
  io.emit('slot-updated', db.slots[idx]);
  res.json({ ok: true, slot: db.slots[idx] });
});

// Admin: fshin nje termin
app.delete('/api/admin/slots/:id', requireAdmin, (req, res) => {
  const db = readDB();
  db.slots = db.slots.filter(s => s.id !== req.params.id);
  writeDB(db);
  io.emit('slot-deleted', { id: req.params.id });
  res.json({ ok: true });
});

// ---------- MESAZHET / BISEDAT (Chat) ----------
// Cdo vizitor ka nje sessionId te gjeneruar ne browser (localStorage)
app.post('/api/messages', (req, res) => {
  const { sessionId, name, text } = req.body || {};
  if (!sessionId || !text) return res.status(400).json({ error: 'Mungon mesazhi.' });
  const db = readDB();
  const msg = {
    id: uid(), sessionId, name: name || 'Vizitor',
    from: 'client', text, createdAt: new Date().toISOString(), seen: false
  };
  db.messages.push(msg);
  writeDB(db);
  io.to('admin-room').emit('new-message', msg);
  io.to(`session-${sessionId}`).emit('message-sync', msg);
  res.json({ ok: true, message: msg });
});

// Klienti merr historikun e vet te bisedes
app.get('/api/messages/:sessionId', (req, res) => {
  const db = readDB();
  const msgs = db.messages.filter(m => m.sessionId === req.params.sessionId);
  res.json(msgs);
});

// Admin: te gjitha bisedat, grupuar sipas klientit
app.get('/api/admin/messages', requireAdmin, (req, res) => {
  const db = readDB();
  const bySession = {};
  db.messages.forEach(m => {
    if (!bySession[m.sessionId]) bySession[m.sessionId] = [];
    bySession[m.sessionId].push(m);
  });
  res.json(bySession);
});

// Admin: pergjigje ndaj nje klienti
app.post('/api/admin/messages/:sessionId/reply', requireAdmin, (req, res) => {
  const { text } = req.body || {};
  if (!text) return res.status(400).json({ error: 'Shkruaj nje pergjigje.' });
  const db = readDB();
  const msg = {
    id: uid(), sessionId: req.params.sessionId, name: 'Ajremin Jusufi',
    from: 'admin', text, createdAt: new Date().toISOString(), seen: true
  };
  db.messages.push(msg);
  writeDB(db);
  io.to(`session-${req.params.sessionId}`).emit('message-sync', msg);
  res.json({ ok: true, message: msg });
});

// ---------- PREZENCA (kush eshte aktiv ne web) ----------
app.get('/api/admin/presence', requireAdmin, (req, res) => {
  const db = readDB();
  const now = Date.now();
  const online = Object.entries(db.presence)
    .filter(([, p]) => now - p.lastSeen < 60000) // aktiv brenda 60 sek
    .map(([sessionId, p]) => ({ sessionId, ...p }));
  res.json(online);
});

// ---------- SOCKET.IO ----------
io.on('connection', (socket) => {
  socket.on('join-session', (sessionId) => {
    socket.join(`session-${sessionId}`);
    socket.sessionId = sessionId;
    const db = readDB();
    db.presence[sessionId] = {
      lastSeen: Date.now(),
      page: socket.handshake.query.page || '/'
    };
    writeDB(db);
    io.to('admin-room').emit('presence-update');
  });

  socket.on('heartbeat', (sessionId) => {
    const db = readDB();
    if (!db.presence[sessionId]) db.presence[sessionId] = {};
    db.presence[sessionId].lastSeen = Date.now();
    writeDB(db);
  });

  socket.on('join-admin', () => {
    socket.join('admin-room');
  });

  socket.on('disconnect', () => {
    if (socket.sessionId) {
      io.to('admin-room').emit('presence-update');
    }
  });
});

server.listen(PORT, () => {
  console.log(`✅ Serveri i Ajremin Jusufi po punon: http://localhost:${PORT}`);
  console.log(`   Paneli i adminit: http://localhost:${PORT}/admin`);
});
