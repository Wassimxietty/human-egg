(() => {
  'use strict';

  /* ---------- mobile menu ---------- */
  const burger = document.querySelector('.burger');
  const mnav = document.getElementById('mobileNav');
  const setMenu = open => {
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    mnav.hidden = !open;
  };
  burger.addEventListener('click', () => setMenu(mnav.hidden));
  mnav.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });

  /* ---------- background song: quiet, analog-treated, loops ---------- */
  // Browsers block sound until the visitor interacts, so it starts on the first tap / click / key.
  const bgm = document.getElementById('bgm');
  const soundBtn = document.getElementById('sound');
  const soundTxt = soundBtn.querySelector('.sound-t');
  const VOL = 0.16;
  let pref = null;
  try { pref = localStorage.getItem('he-sound'); } catch (e) {}
  let fadeT;
  const fadeTo = (target, ms, done) => {
    clearInterval(fadeT);
    const from = bgm.volume, t0 = performance.now();
    fadeT = setInterval(() => {
      const k = Math.min(1, (performance.now() - t0) / ms);
      bgm.volume = from + (target - from) * k;
      if (k >= 1) { clearInterval(fadeT); done && done(); }
    }, 40);
  };
  const setUi = on => {
    soundBtn.setAttribute('aria-pressed', String(on));
    soundTxt.textContent = on ? 'Sound on' : 'Sound off';
  };
  const soundOn = () => {
    bgm.volume = 0;
    const pr = bgm.play();
    if (pr && pr.then) pr.then(() => { setUi(true); fadeTo(VOL, 2500); }).catch(() => setUi(false));
    else { setUi(true); fadeTo(VOL, 2500); }
  };
  const soundOff = () => { setUi(false); fadeTo(0, 600, () => bgm.pause()); };
  soundBtn.addEventListener('click', e => {
    e.stopPropagation();
    const on = soundBtn.getAttribute('aria-pressed') === 'true';
    try { localStorage.setItem('he-sound', on ? 'off' : 'on'); } catch (err) {}
    on ? soundOff() : soundOn();
  });
  const firstTouch = e => {
    ['pointerdown', 'keydown', 'touchend'].forEach(t => removeEventListener(t, firstTouch, true));
    if (pref === 'off' || (e && e.target && e.target.closest && e.target.closest('#sound'))) return;
    if (bgm.paused) soundOn();
  };
  ['pointerdown', 'keydown', 'touchend'].forEach(t => addEventListener(t, firstTouch, true));
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && !bgm.paused) bgm.pause();
    else if (!document.hidden && soundBtn.getAttribute('aria-pressed') === 'true') bgm.play().catch(() => {});
  });

  /* ---------- hotel register → online spreadsheet ---------- */
  // Paste the Google Apps Script web-app URL here (see sheet/README.md). Each submission becomes a row.
  // While it is empty, the register falls back to opening an email.
  const SHEET_URL = 'https://script.google.com/macros/s/AKfycbwvAlsIOD0TEn4p3-QeREgVo9wDomq6c3vEQ9gvb4yS7JXFHoiI8oFyEC99CqFFS2zH/exec';

  const today = new Date();
  document.getElementById('today').textContent =
    today.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });

  const v = id => document.getElementById(id).value.trim();
  const err = document.getElementById('err');
  const done = document.getElementById('done');
  const reg = document.getElementById('register');
  const sendBtn = reg.querySelector('.send');

  const toSheet = data => fetch(SHEET_URL, {
    method: 'POST', mode: 'no-cors',
    body: new URLSearchParams(Object.assign({ page: location.href, sent: new Date().toISOString() }, data))
  });

  reg.addEventListener('submit', e => {
    e.preventDefault();
    const name = v('fName'), email = v('fEmail'), phone = v('fPhone');
    if (!name) { err.textContent = 'The register needs your name.'; document.getElementById('fName').focus(); return; }
    if (!email && !phone) { err.textContent = 'Leave an email or a phone so we can answer.'; document.getElementById('fEmail').focus(); return; }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { err.textContent = 'That email looks incomplete.'; document.getElementById('fEmail').focus(); return; }
    err.textContent = '';
    const data = { type: 'order', name, city: v('fCity'), wants: v('fWant'), message: v('fMsg'), email, phone, to: v('to') };

    if (!SHEET_URL) {
      const body = [`Hello, I'm ${name}${data.city ? `, writing from ${data.city}` : ''}.`, `I'd like ${data.wants}.`,
        data.message ? `\n${data.message}\n` : '', 'Reach me at:', email ? `Email: ${email}` : '', phone ? `Phone / Instagram: ${phone}` : '']
        .filter(Boolean).join('\n');
      location.href = `mailto:${data.to}?subject=${encodeURIComponent(`Human Egg: ${data.wants} (${name})`)}&body=${encodeURIComponent(body)}`;
      return;
    }
    sendBtn.disabled = true; sendBtn.textContent = 'Sending…';
    toSheet(data).then(() => {
      reg.reset();
      done.classList.remove('bad');
      done.textContent = 'Signed into the register. We will write back to you soon.';
      done.hidden = false;
      sendBtn.textContent = 'Sent';
    }).catch(() => {
      done.classList.add('bad');
      done.textContent = 'The register could not be reached. Please email wassimomari01@gmail.com instead.';
      done.hidden = false;
      sendBtn.disabled = false; sendBtn.textContent = 'Send';
    });
  });

  /* ---------- stay in the loop → same spreadsheet ---------- */
  document.getElementById('loopForm').addEventListener('submit', e => {
    e.preventDefault();
    const mail = v('loopEmail');
    const hint = document.getElementById('loopHint');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) { hint.textContent = 'Enter an email address first.'; return; }
    if (!SHEET_URL) {
      location.href = `mailto:wassimomari01@gmail.com?subject=${encodeURIComponent('Stay in the loop: Human Egg')}&body=${encodeURIComponent(`Please let me know about Human Egg signings and new stories.

My email: ${mail}`)}`;
      return;
    }
    toSheet({ type: 'newsletter', email: mail }).then(() => {
      document.getElementById('loopEmail').value = '';
      hint.textContent = 'You are on the list.';
    }).catch(() => { hint.textContent = 'Could not reach the list. Please email wassimomari01@gmail.com.'; });
  });

  /* ---------- gentle reveal on scroll ---------- */
  const targets = document.querySelectorAll('.about .lead, .facts > *, .sec-head, .floor, .passage, .question p, .float-book, .contact .lead, .email-card, .register-wrap, .loop > *');
  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const io = new IntersectionObserver(es => es.forEach(en => {
      if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
    }), { rootMargin: '0px 0px -8% 0px' });
    targets.forEach((t, i) => { t.classList.add('rv'); t.style.transitionDelay = (i % 5) * 60 + 'ms'; io.observe(t); });
  }
})();
