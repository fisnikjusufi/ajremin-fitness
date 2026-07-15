/* ================= NAV MOBILE ================= */
const burgerBtn = document.getElementById('burgerBtn');
const navLinks = document.getElementById('navLinks');
burgerBtn?.addEventListener('click', () => navLinks.classList.toggle('open'));
navLinks?.querySelectorAll('a').forEach(a => a.addEventListener('click', () => navLinks.classList.remove('open')));

/* ================= REVEAL ON SCROLL ================= */
const revealEls = document.querySelectorAll('.reveal');
const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('in'); });
}, { threshold: 0.15 });
revealEls.forEach(el => revealObserver.observe(el));

/* ================= MOTIVATIONAL TEXT — magjia kryesore ================= */
(function () {
  const box = document.getElementById('motivational');
  const textEl = document.getElementById('motivationalText');
  const flashEl = document.getElementById('motivationalFlash');
  if (!box || !textEl) return;

  let deck = [];
  let lastIndex = -1;

  function refillDeck() {
    const lang = (typeof currentLang !== 'undefined' && currentLang) ? currentLang : 'sq';
    const quotes = (typeof MOTIVATIONAL_QUOTES !== 'undefined') ? MOTIVATIONAL_QUOTES[lang] : ['Disiplina fillon kur motivimi mbaron.'];
    deck = quotes.map((q, i) => i).sort(() => Math.random() - 0.5);
  }

  function nextQuote() {
    const lang = (typeof currentLang !== 'undefined' && currentLang) ? currentLang : 'sq';
    const quotes = (typeof MOTIVATIONAL_QUOTES !== 'undefined') ? MOTIVATIONAL_QUOTES[lang] : ['Disiplina fillon kur motivimi mbaron.'];
    if (deck.length === 0) refillDeck();
    let idx = deck.pop();
    if (idx === lastIndex && deck.length > 0) { deck.unshift(idx); idx = deck.pop(); }
    lastIndex = idx;
    return quotes[idx] ?? quotes[0];
  }

  function randomRestPosition() {
    // Pozicion i rastesishem qe teksti "pushon" pasi zvogëlohet, ndryshe cdo here
    const top = 12 + Math.random() * 60;   // 12% - 72%
    const left = 12 + Math.random() * 55;  // 12% - 67%
    const tilt = (Math.random() * 8 - 4).toFixed(1); // -4deg deri 4deg, si nje sticker
    return { top: `${top}%`, left: `${left}%`, tilt };
  }

  function showQuote() {
    const q = nextQuote();
    textEl.textContent = q;
    textEl.classList.add('burst');
    textEl.style.top = '';
    textEl.style.left = '';
    textEl.style.transform = '';

    if (flashEl) {
      flashEl.classList.remove('hit');
      void flashEl.offsetWidth; // rifillon animacionin
      flashEl.classList.add('hit');
    }

    setTimeout(() => {
      textEl.classList.remove('burst');
      const pos = randomRestPosition();
      textEl.style.top = pos.top;
      textEl.style.left = pos.left;
      textEl.style.transform = `translate(-50%,-50%) rotate(${pos.tilt}deg) scale(1)`;
    }, 1750);
  }

  // Pozicioni fillestar
  const initPos = randomRestPosition();
  textEl.style.top = initPos.top;
  textEl.style.left = initPos.left;
  textEl.style.transform = `translate(-50%,-50%) rotate(${initPos.tilt}deg) scale(1)`;

  box.addEventListener('click', showQuote);
})();

/* ================= TERMINET — admini krijon, klienti klikon e rezervon ================= */
(function () {
  const slotsWrap = document.getElementById('slotsWrap');
  const modal = document.getElementById('bookingModal');
  const modalSlotInfo = document.getElementById('modalSlotInfo');
  const slotForm = document.getElementById('slotBookingForm');
  const modalCancelBtn = document.getElementById('modalCancelBtn');
  const bookingMsg = document.getElementById('bookingMsg');
  if (!slotsWrap) return;

  let activeSlotId = null;
  const socket = (typeof io !== 'undefined') ? window.__ajreminSocket || (window.__ajreminSocket = io()) : null;

  const WEEKDAYS_SQ = ['E Diel','E Hënë','E Martë','E Mërkurë','E Enjte','E Premte','E Shtunë'];

  function formatWeekday(dateStr) {
    const d = new Date(dateStr + 'T00:00:00');
    return WEEKDAYS_SQ[d.getDay()];
  }
  function formatShortDate(dateStr) {
    const d = new Date(dateStr + 'T00:00:00');
    return `${d.getDate()}/${d.getMonth() + 1}`;
  }
  function formatDateLabel(dateStr) {
    return `${formatWeekday(dateStr)}, ${formatShortDate(dateStr)}`;
  }

  function renderSlots(slots) {
    if (!slots.length) {
      const emptyText = (I18N[currentLang] && I18N[currentLang]['booking.empty']) || "Ende s'ka termine të lira.";
      slotsWrap.innerHTML = `<div class="slots-empty">${emptyText}</div>`;
      return;
    }
    const sorted = slots.slice().sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
    const pickLabel = (I18N[currentLang] && I18N[currentLang]['booking.pick']) || 'Rezervo';
    slotsWrap.innerHTML = `<div class="slots-grid">${sorted.map(s => `
      <button type="button" class="slot-card" data-id="${s.id}" data-date="${s.date}" data-time="${s.time}">
        <span class="slot-card-badge">${formatWeekday(s.date)}</span>
        <span class="slot-card-date">${formatShortDate(s.date)}</span>
        <span class="slot-card-time">${s.time}</span>
        <span class="slot-card-cta">${pickLabel} →</span>
      </button>
    `).join('')}</div>`;

    slotsWrap.querySelectorAll('.slot-card').forEach(card => {
      card.addEventListener('click', () => openModal(card.dataset.id, card.dataset.date, card.dataset.time));
    });
  }

  async function loadSlots() {
    try {
      const res = await fetch('/api/slots');
      const slots = await res.json();
      renderSlots(slots);
    } catch (e) {
      slotsWrap.innerHTML = '<div class="slots-empty">Gabim në lidhje. Rifresko faqen.</div>';
    }
  }

  function openModal(id, date, time) {
    activeSlotId = id;
    modalSlotInfo.textContent = `${formatDateLabel(date)} — ${time}`;
    bookingMsg.className = 'form-msg';
    bookingMsg.textContent = '';
    slotForm.reset();
    modal.style.display = 'flex';
  }
  function closeModal() {
    modal.style.display = 'none';
    activeSlotId = null;
  }
  modalCancelBtn?.addEventListener('click', closeModal);
  modal?.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });

  slotForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!activeSlotId) return;
    const data = Object.fromEntries(new FormData(slotForm).entries());
    try {
      const res = await fetch(`/api/slots/${activeSlotId}/book`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      const json = await res.json();
      if (res.ok) {
        bookingMsg.textContent = (I18N[currentLang] && I18N[currentLang]['booking.success']) || 'Termini u rezervua!';
        bookingMsg.className = 'form-msg ok';
        setTimeout(() => { closeModal(); loadSlots(); }, 1400);
      } else if (res.status === 409) {
        bookingMsg.textContent = (I18N[currentLang] && I18N[currentLang]['booking.errorTaken']) || json.error;
        bookingMsg.className = 'form-msg err';
        setTimeout(() => { closeModal(); loadSlots(); }, 1600);
      } else {
        throw new Error(json.error || 'Gabim');
      }
    } catch (err) {
      bookingMsg.textContent = (I18N[currentLang] && I18N[currentLang]['booking.error']) || 'Diçka shkoi keq.';
      bookingMsg.className = 'form-msg err';
    }
  });

  loadSlots();
  if (socket) {
    socket.on('slot-created', loadSlots);
    socket.on('slot-booked', loadSlots);
    socket.on('slot-updated', loadSlots);
    socket.on('slot-deleted', loadSlots);
  }
})();

/* ================= LIVE CHAT (stil Instagram, me "hyrje" per emrin) ================= */
(function () {
  const chatMessages = document.getElementById('chatMessages');
  const chatInput = document.getElementById('chatInput');
  const chatSend = document.getElementById('chatSend');
  const chatGate = document.getElementById('chatGate');
  const chatGateName = document.getElementById('chatGateName');
  const chatGateBtn = document.getElementById('chatGateBtn');
  const chatBody = document.getElementById('chatBody');
  if (!chatMessages) return;

  let sessionId = localStorage.getItem('sessionId');
  if (!sessionId) {
    sessionId = 'v-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    localStorage.setItem('sessionId', sessionId);
  }
  let clientName = localStorage.getItem('chatName') || '';

  const socket = window.__ajreminSocket || (window.__ajreminSocket = io({ query: { page: location.pathname } }));
  socket.emit('join-session', sessionId);
  setInterval(() => socket.emit('heartbeat', sessionId), 20000);

  function formatTime(iso) {
    const d = iso ? new Date(iso) : new Date();
    return d.toLocaleTimeString('sq-AL', { hour: '2-digit', minute: '2-digit' });
  }

  function renderMessage(m) {
    const isClient = m.from !== 'admin';
    const row = document.createElement('div');
    row.className = 'chat-row ' + (isClient ? 'client' : 'admin');
    row.innerHTML = `
      <div class="chat-avatar ${isClient ? 'client' : 'admin'}">${isClient ? 'TI' : 'AJ'}</div>
      <div class="chat-bubble-col">
        <div class="chat-bubble ${isClient ? 'client' : 'admin'}"></div>
        <div class="chat-time"></div>
      </div>
    `;
    row.querySelector('.chat-bubble').textContent = m.text;
    row.querySelector('.chat-time').textContent = formatTime(m.createdAt);
    chatMessages.appendChild(row);
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }

  function unlockChat() {
    chatGate.style.display = 'none';
    chatBody.style.display = 'flex';
    fetch(`/api/messages/${sessionId}`).then(r => r.json()).then(list => {
      chatMessages.innerHTML = '';
      list.forEach(renderMessage);
    }).catch(() => {});
    chatInput.focus();
  }

  // Nese e ka dhene emrin me heret ne kete shfletues, e "kyçim" automatikisht
  if (clientName) unlockChat();

  function startChat() {
    const name = chatGateName.value.trim();
    if (!name) { chatGateName.focus(); return; }
    clientName = name;
    localStorage.setItem('chatName', name);
    unlockChat();
  }
  chatGateBtn?.addEventListener('click', startChat);
  chatGateName?.addEventListener('keydown', (e) => { if (e.key === 'Enter') startChat(); });

  socket.on('message-sync', (m) => {
    if (m.sessionId === sessionId) renderMessage(m);
  });

  async function sendMessage() {
    const text = chatInput.value.trim();
    if (!text) return;
    chatInput.value = '';
    try {
      await fetch('/api/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId, name: clientName || 'Vizitor', text })
      });
      // Mesazhi shfaqet vetem nje here: serveri e "jehon" mbrapsht ketij klienti
      // permes 'message-sync', s'ka nevoje ta vizatojme edhe lokalisht ketu.
    } catch (e) {
      renderMessage({ from: 'client', text, createdAt: new Date().toISOString() });
    }
  }

  chatSend?.addEventListener('click', sendMessage);
  chatInput?.addEventListener('keydown', (e) => { if (e.key === 'Enter') sendMessage(); });
})();
