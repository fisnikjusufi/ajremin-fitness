const API = '';
let TOKEN = localStorage.getItem('adminToken') || null;

const loginScreen = document.getElementById('loginScreen');
const dashboard = document.getElementById('dashboard');

function showDashboard() {
  loginScreen.style.display = 'none';
  dashboard.style.display = 'block';
  initSocket();
  loadSlots();
  loadSessions();
  loadPresence();
  setInterval(loadPresence, 15000);
}

if (TOKEN) showDashboard();

document.getElementById('loginBtn').addEventListener('click', login);
document.getElementById('loginPassword').addEventListener('keydown', e => { if (e.key === 'Enter') login(); });

async function login() {
  const password = document.getElementById('loginPassword').value;
  const errEl = document.getElementById('loginError');
  try {
    const res = await fetch('/api/admin/login', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password })
    });
    const data = await res.json();
    if (!res.ok) { errEl.style.display = 'block'; return; }
    TOKEN = data.token;
    localStorage.setItem('adminToken', TOKEN);
    errEl.style.display = 'none';
    showDashboard();
  } catch (e) {
    errEl.textContent = 'Serveri nuk përgjigjet. Kontrollo lidhjen.';
    errEl.style.display = 'block';
  }
}

document.getElementById('logoutBtn').addEventListener('click', () => {
  localStorage.removeItem('adminToken');
  location.reload();
});

function authHeaders() {
  return { 'Authorization': 'Bearer ' + TOKEN, 'Content-Type': 'application/json' };
}

/* ---------- TABS ---------- */
document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById('panel-' + btn.dataset.tab).classList.add('active');
  });
});

/* ---------- TERMINET (Slots) ---------- */
document.getElementById('newSlotForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = e.target;
  const data = Object.fromEntries(new FormData(form).entries());
  const res = await fetch('/api/admin/slots', { method: 'POST', headers: authHeaders(), body: JSON.stringify(data) });
  const json = await res.json();
  if (res.ok) { form.reset(); loadSlots(); }
  else alert(json.error || 'Gabim gjatë krijimit të terminit.');
});

async function loadSlots() {
  const res = await fetch('/api/admin/slots', { headers: authHeaders() });
  if (res.status === 401) return forceLogout();
  const list = await res.json();
  renderSlots(list);
}

function renderSlots(list) {
  const el = document.getElementById('appointmentsList');
  if (!list.length) { el.innerHTML = '<div class="empty-state">Ende s\'ke krijuar asnjë termin. Shtoje një lart.</div>'; return; }
  el.innerHTML = list.map(s => {
    const isBooked = s.status === 'e rezervuar';
    return `
    <div class="card-row" data-id="${s.id}">
      <div class="info">
        <b>${s.date} — ${s.time}</b>
        <span class="muted">
          ${isBooked ? `Rezervuar nga: ${escapeHtml(s.client?.name || '')} (${escapeHtml(s.client?.phone || '')}) ${s.client?.note ? '• ' + escapeHtml(s.client.note) : ''}` : 'I lirë — s\'ka klient akoma'}
        </span>
      </div>
      <div class="actions">
        <span class="badge ${isBooked ? 'konfirmuar' : 'ne-pritje'}">${isBooked ? 'Rezervuar' : 'I lirë'}</span>
        ${isBooked ? `<button class="btn btn-outline btn-small" onclick="freeSlot('${s.id}')">Liro Terminin</button>` : ''}
        <button class="btn btn-outline btn-small" onclick="deleteSlot('${s.id}')">Fshij</button>
      </div>
    </div>
  `;
  }).join('');
}

async function freeSlot(id) {
  await fetch(`/api/admin/slots/${id}`, { method: 'PUT', headers: authHeaders(), body: JSON.stringify({ status: 'e lire', client: null }) });
  loadSlots();
}
async function deleteSlot(id) {
  if (!confirm('Fshi këtë termin?')) return;
  await fetch(`/api/admin/slots/${id}`, { method: 'DELETE', headers: authHeaders() });
  loadSlots();
}

/* ---------- MESAZHET / BISEDAT ---------- */
let sessionsCache = {};
let activeSession = null;

async function loadSessions() {
  const res = await fetch('/api/admin/messages', { headers: authHeaders() });
  if (res.status === 401) return forceLogout();
  sessionsCache = await res.json();
  renderSessionList();
  if (activeSession && sessionsCache[activeSession]) renderThread(activeSession);
}

function renderSessionList() {
  const el = document.getElementById('sessionList');
  const ids = Object.keys(sessionsCache);
  if (!ids.length) { el.innerHTML = '<div class="empty-state">Ende s\'ka mesazhe.</div>'; return; }
  el.innerHTML = ids.map(sid => {
    const msgs = sessionsCache[sid];
    const last = msgs[msgs.length - 1];
    const name = msgs.find(m => m.from === 'client')?.name || 'Vizitor';
    return `<div class="session-item ${sid === activeSession ? 'active' : ''}" onclick="openSession('${sid}')">
      <b>${escapeHtml(name)}</b>
      <div class="muted">${escapeHtml((last.text || '').slice(0, 40))}</div>
    </div>`;
  }).join('');
}

function openSession(sid) {
  activeSession = sid;
  renderSessionList();
  renderThread(sid);
  document.getElementById('replyRow').style.display = 'flex';
}

function renderThread(sid) {
  const el = document.getElementById('threadMessages');
  const msgs = sessionsCache[sid] || [];
  el.innerHTML = msgs.map(m => `<div class="chat-bubble ${m.from}">${escapeHtml(m.text)}</div>`).join('');
  el.scrollTop = el.scrollHeight;
}

document.getElementById('replySend').addEventListener('click', sendReply);
document.getElementById('replyInput').addEventListener('keydown', e => { if (e.key === 'Enter') sendReply(); });

async function sendReply() {
  const input = document.getElementById('replyInput');
  const text = input.value.trim();
  if (!text || !activeSession) return;
  input.value = '';
  await fetch(`/api/admin/messages/${activeSession}/reply`, { method: 'POST', headers: authHeaders(), body: JSON.stringify({ text }) });
  loadSessions();
}

/* ---------- PREZENCA ---------- */
async function loadPresence() {
  const res = await fetch('/api/admin/presence', { headers: authHeaders() });
  if (res.status === 401) return forceLogout();
  const list = await res.json();
  document.getElementById('onlineCount').textContent = list.length;
}

/* ---------- SOCKET (live updates) ---------- */
function initSocket() {
  const socket = io();
  socket.emit('join-admin');
  socket.on('slot-created', loadSlots);
  socket.on('slot-booked', loadSlots);
  socket.on('slot-updated', loadSlots);
  socket.on('slot-deleted', loadSlots);
  socket.on('new-message', loadSessions);
  socket.on('presence-update', loadPresence);
}

function forceLogout() {
  localStorage.removeItem('adminToken');
  location.reload();
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, s => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[s]));
}
