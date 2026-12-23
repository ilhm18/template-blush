(() => {
  const params = new URLSearchParams(window.location.search);
  const guest = params.get('to') || params.get('tamu');
  if (guest) {
    document.getElementById('guest-name').textContent = guest;
  }

  // Cover Gate & Ambient Audio
  const coverGate = document.getElementById('cover-gate');
  const openBtn = document.getElementById('open-invitation-btn');
  const musicBtn = document.getElementById('music-btn');
  let audioCtx = null;
  let playing = false;
  let loopId = null;

  function playWarmChord() {
    if (!audioCtx) return;
    const freqs = [293.66, 369.99, 440.0, 554.37];
    const f = freqs[Math.floor(Math.random() * freqs.length)];
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'triangle';
    osc.frequency.value = f;
    gain.gain.setValueAtTime(0.001, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.035, audioCtx.currentTime + 0.15);
    gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 2.0);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 2.05);
  }

  function setMusic(state) {
    const next = typeof state === 'boolean' ? state : !playing;
    if (next) {
      if (!audioCtx) {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (Ctx) audioCtx = new Ctx();
      }
      if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
      playWarmChord();
      clearInterval(loopId);
      loopId = setInterval(playWarmChord, 2600);
      playing = true;
      musicBtn.classList.add('is-playing');
    } else {
      clearInterval(loopId);
      playing = false;
      musicBtn.classList.remove('is-playing');
    }
  }

  openBtn?.addEventListener('click', () => {
    coverGate.classList.add('is-open');
    document.body.classList.remove('locked');
    setMusic(true);
  });
  musicBtn?.addEventListener('click', () => setMusic());

  // Countdown
  const timerEl = document.getElementById('countdown-timer');
  const target = new Date(timerEl?.dataset.target || '2027-07-18T08:30:00+07:00').getTime();
  function tick() {
    const diff = Math.max(0, target - Date.now());
    document.getElementById('cd-days').textContent = String(Math.floor(diff / 86400000)).padStart(2, '0');
    document.getElementById('cd-hours').textContent = String(Math.floor((diff % 86400000) / 3600000)).padStart(2, '0');
    document.getElementById('cd-mins').textContent = String(Math.floor((diff % 3600000) / 60000)).padStart(2, '0');
    document.getElementById('cd-secs').textContent = String(Math.floor((diff % 60000) / 1000)).padStart(2, '0');
  }
  tick();
  setInterval(tick, 1000);

  // ICS Calendar
  const calBtn = document.getElementById('add-calendar-btn');
  if (calBtn) {
    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'BEGIN:VEVENT',
      'DTSTART:20270718T013000Z',
      'DTEND:20270718T073000Z',
      'SUMMARY:Pernikahan Alya & Bagas',
      'LOCATION:Joglo Taman Sari, Yogyakarta',
      'DESCRIPTION:Akad Nikah & Resepsi Alya & Bagas',
      'END:VEVENT',
      'END:VCALENDAR'
    ].join('\r\n');
    calBtn.href = 'data:text/calendar;charset=utf8,' + encodeURIComponent(ics);
  }

  // Tabs (Rundown)
  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach((b) => {
        b.classList.remove('is-active');
        b.setAttribute('aria-selected', 'false');
      });
      document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('is-active'));
      btn.classList.add('is-active');
      btn.setAttribute('aria-selected', 'true');
      document.getElementById('tab-' + btn.dataset.tab)?.classList.add('is-active');
    });
  });

  // Toast & Copy
  const toastEl = document.getElementById('toast');
  let toastId = null;
  function showToast(text) {
    toastEl.textContent = text;
    toastEl.classList.add('show');
    clearTimeout(toastId);
    toastId = setTimeout(() => toastEl.classList.remove('show'), 2400);
  }

  document.querySelectorAll('.copy-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const num = btn.dataset.copy || '';
      try {
        await navigator.clipboard.writeText(num);
        showToast('Rekening disalin: ' + num);
      } catch {
        showToast('Rekening: ' + num);
      }
    });
  });

  // RSVP & Filterable Wishes
  const KEY = 'be_wishes_v1';
  const seed = [
    { name: 'Dina & Kevin', status: 'Hadir', message: 'Selamat Alya & Bagas! Sampai jumpa di Yogyakarta!' },
    { name: 'Mas Hendro', status: 'Berhalangan', message: 'Mohon maaf belum bisa hadir langsung, doa terbaik selalu menyertai kalian.' }
  ];
  let currentFilter = 'ALL';

  function getWishes() {
    try {
      const raw = localStorage.getItem(KEY);
      return raw ? JSON.parse(raw) : seed;
    } catch {
      return seed;
    }
  }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function renderWishes() {
    const list = getWishes().filter((w) => currentFilter === 'ALL' || w.status === currentFilter);
    document.getElementById('wishes-list').innerHTML = list.map((w) => `
      <article class="wish-card">
        <div class="wish-card__top">
          <strong>${esc(w.name)}</strong>
          <span class="wish-tag">${esc(w.status)}</span>
        </div>
        <p>${esc(w.message)}</p>
      </article>
    `).join('');
  }

  document.querySelectorAll('.f-pill').forEach((pill) => {
    pill.addEventListener('click', () => {
      document.querySelectorAll('.f-pill').forEach((p) => p.classList.remove('is-active'));
      pill.classList.add('is-active');
      currentFilter = pill.dataset.filter || 'ALL';
      renderWishes();
    });
  });

  const form = document.getElementById('rsvp-form');
  form?.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('rsvp-name').value.trim();
    const status = document.getElementById('rsvp-status').value;
    const message = document.getElementById('rsvp-message').value.trim();
    if (!name || !message) return;
    const items = getWishes();
    items.unshift({ name, status, message });
    localStorage.setItem(KEY, JSON.stringify(items));
    form.reset();
    renderWishes();
    showToast('Konfirmasi & ucapan berhasil dikirim!');
  });
  renderWishes();

  // Lightbox
  const lb = document.getElementById('lightbox');
  const lbContent = document.getElementById('lightbox-content');
  const lbCaption = document.getElementById('lightbox-caption');
  document.querySelectorAll('.gal-tile').forEach((tile) => {
    tile.addEventListener('click', () => {
      lbContent.innerHTML = tile.innerHTML;
      lbCaption.textContent = tile.dataset.caption || '';
      lb.hidden = false;
    });
  });
  document.getElementById('lightbox-close')?.addEventListener('click', () => { lb.hidden = true; });
  lb?.addEventListener('click', (e) => { if (e.target === lb) lb.hidden = true; });

  // Reveal on scroll
  const obs = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (en.isIntersecting) en.target.classList.add('is-visible');
    });
  }, { threshold: 0.12 });
  document.querySelectorAll('.reveal').forEach((el) => obs.observe(el));
})();
