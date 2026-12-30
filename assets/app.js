// Brand Bloom Labs — motion layer, pinned stage, clock and enquiry form.

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
if (!reduced) document.documentElement.classList.add('js');

/* ---------- nav ---------- */

const nav = document.getElementById('nav');
const navLinks = document.getElementById('nav-links');
const navToggle = document.getElementById('nav-toggle');

navToggle.addEventListener('click', () => {
  const open = navLinks.classList.toggle('is-open');
  navToggle.setAttribute('aria-expanded', String(open));
});

navLinks.addEventListener('click', (event) => {
  if (event.target.matches('a')) {
    navLinks.classList.remove('is-open');
    navToggle.setAttribute('aria-expanded', 'false');
  }
});

/* ---------- anchor landing ---------- */

// The page can grow after the browser's first jump (fonts, images, reveals),
// so a link such as index.html#contact from another page can land too high.
// Re-run the jump once after load, and correct it while the page settles.
(function () {
  if (!location.hash) return;
  const id = decodeURIComponent(location.hash.slice(1));
  const target = document.getElementById(id);
  if (!target) return;

  let expected = null;
  const jump = () => {
    // Stop if the visitor has scrolled away from where we put them.
    if (expected !== null && Math.abs(scrollY - expected) > 2) return;
    const margin = parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
    const top = Math.max(0, Math.round(scrollY + target.getBoundingClientRect().top - margin));
    if (expected !== null && top === scrollY) return;
    const root = document.documentElement;
    const prev = root.style.scrollBehavior;
    root.style.scrollBehavior = 'auto';
    window.scrollTo(0, top);
    root.style.scrollBehavior = prev;
    expected = window.scrollY;
  };

  const start = () => {
    requestAnimationFrame(jump);
    setTimeout(jump, 400);
    setTimeout(jump, 1200);
  };
  if (document.readyState === 'complete') start();
  else addEventListener('load', start);
})();

/* ---------- reveals ---------- */

const reveal = (el) => el.classList.add('is-visible');

// Anything already on screen at load is revealed directly and never observed.
document.querySelectorAll('[data-reveal="now"]').forEach((el) => {
  requestAnimationFrame(() => requestAnimationFrame(() => reveal(el)));
});

const pending = new Set(document.querySelectorAll('[data-reveal]:not([data-reveal="now"])'));

const observer = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    reveal(entry.target);
    pending.delete(entry.target);
    observer.unobserve(entry.target);
  });
}, { rootMargin: '0px 0px -12% 0px', threshold: 0.08 });

pending.forEach((el) => observer.observe(el));

// Safety net: the same threshold, evaluated on the (already throttled) scroll tick,
// so a throttled or undelivered observer can never leave content invisible.
const checkPending = () => {
  if (!pending.size) return;
  const limit = innerHeight * 0.88;
  pending.forEach((el) => {
    if (el.getBoundingClientRect().top >= limit) return;
    reveal(el);
    observer.unobserve(el);
    pending.delete(el);
  });
};

/* ---------- scroll driven choreography ---------- */

const hero = document.querySelector('.hero');
const heroWord = document.querySelector('.hero__word');
const wipeTitle = document.querySelector('[data-wipe]');
const processSection = document.getElementById('process');
const needle = document.getElementById('dial-needle');
const marquee = document.querySelector('.stage__marquee');
const readout = document.getElementById('stage-readout');
const steps = Array.from(document.querySelectorAll('#steps .step'));
let ticking = false;
let activeStep = 0;

const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));

// Thin red line under the nav that fills as the page scrolls.
const progressBar = document.createElement('div');
progressBar.className = 'scroll-progress';
progressBar.setAttribute('aria-hidden', 'true');
document.body.appendChild(progressBar);

/* ---------- scroll-scrubbed frame ---------- */

const frameSection = document.getElementById('frames');
const frameCount = document.getElementById('frame-count');
const frameTc = document.getElementById('frame-tc');
const FRAME_TOTAL = 120;
// Same breakpoint as the stylesheet: below it the section has no scroll range,
// so the frame plays a short loop instead of being scrubbed by scroll.
const frameLoopNear = matchMedia('(max-width: 900px), (max-height: 640px)');
let frameShown = -1;
let frameLoopId = 0;
let frameLoopStart = 0;
let frameVisible = false;

const pad = (value, size) => String(value).padStart(size, '0');

const showFrame = (index) => {
  if (index === frameShown) return;
  frameShown = index;
  frameSection.style.setProperty('--fp', (index / FRAME_TOTAL).toFixed(4));
  frameCount.textContent = `FRAME ${pad(index, 3)} / ${FRAME_TOTAL}`;
  frameTc.textContent = `00:00:${pad(Math.floor(index / 24), 2)}:${pad(index % 24, 2)}`;
};

// Mobile loop: 5.2 s to open the bloom, then a short hold before it replays.
const stepLoop = (now) => {
  if (!frameLoopStart) frameLoopStart = now;
  const p = clamp(((now - frameLoopStart) % 6400) / 5200);
  showFrame(Math.round(p * FRAME_TOTAL));
  frameLoopId = requestAnimationFrame(stepLoop);
};

const stopFrameLoop = () => {
  if (frameLoopId) cancelAnimationFrame(frameLoopId);
  frameLoopId = 0;
  frameLoopStart = 0;
};

const startFrameLoop = () => {
  if (frameLoopId || reduced || !frameLoopNear.matches || !frameVisible) return;
  frameLoopStart = 0;
  frameLoopId = requestAnimationFrame(stepLoop);
};

const paintFrame = () => {
  if (!frameSection || !frameCount || !frameTc) return;
  if (frameLoopNear.matches) {
    // The loop drives the frame here; reduced motion keeps one still frame.
    if (reduced) showFrame(Math.round(0.62 * FRAME_TOTAL));
    return;
  }
  stopFrameLoop();
  const travel = frameSection.offsetHeight - innerHeight;
  const p = reduced || travel <= 0 ? 0.62 : clamp(-frameSection.getBoundingClientRect().top / travel);
  showFrame(Math.round(p * FRAME_TOTAL));
};

if (frameSection && frameCount && frameTc) {
  const frameObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      frameVisible = entry.isIntersecting;
      if (frameVisible) startFrameLoop();
      else stopFrameLoop();
    });
  }, { threshold: 0.25 });
  frameObserver.observe(frameSection);

  frameLoopNear.addEventListener('change', () => {
    stopFrameLoop();
    paintFrame();
    startFrameLoop();
  });
}

const paint = () => {
  ticking = false;

  nav.classList.toggle('is-stuck', scrollY > 40);
  checkPending();

  const maxScroll = document.documentElement.scrollHeight - innerHeight;
  progressBar.style.setProperty('--sp', maxScroll > 0 ? (scrollY / maxScroll).toFixed(4) : '0');

  paintFrame();

  if (reduced) return;

  if (hero && heroWord) {
    const height = hero.offsetHeight || 1;
    const p = clamp(scrollY / height);
    heroWord.style.setProperty('--par-word', `${(-p * 26).toFixed(2)}px`);
  }

  // The display headline is wiped left to right by scroll: it starts partly
  // revealed and completes as the hero leaves the viewport.
  if (hero && wipeTitle) {
    const travel = Math.max(1, hero.offsetHeight * 0.5);
    const p = clamp(scrollY / travel);
    wipeTitle.style.setProperty('--wipe', (0.68 + 0.32 * p).toFixed(4));
  }

  const timeline = document.querySelector('.timeline');
  if (timeline) {
    const rect = timeline.getBoundingClientRect();
    const p = clamp((innerHeight - rect.top) / (innerHeight + rect.height));
    timeline.style.transform = `translateY(${((1 - p) * 14).toFixed(2)}px) scale(${(0.97 + p * 0.03).toFixed(4)})`;
    timeline.classList.toggle('is-pop', p > 0.35 && p < 0.85);
  }

  if (!processSection || !needle || !marquee) return;

  const travel = processSection.offsetHeight - innerHeight;
  const p = travel > 0 ? clamp(-processSection.getBoundingClientRect().top / travel) : 0;
  const degrees = p * 360;

  needle.style.transform = `rotate(${degrees.toFixed(1)}deg)`;
  marquee.style.setProperty('--mx', `${(-p * 34).toFixed(2)}%`);

  const index = Math.min(3, Math.floor(p * 4));
  if (index !== activeStep) {
    activeStep = index;
    steps.forEach((step, i) => step.classList.toggle('is-active', i === index));
  }

  readout.textContent = `Step 0${index + 1} / 04 · ${String(Math.round(degrees)).padStart(3, '0')}°`;
};

const requestPaint = () => {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(paint);
};

addEventListener('scroll', requestPaint, { passive: true });
addEventListener('resize', requestPaint);
document.addEventListener('visibilitychange', requestPaint);
requestPaint();

/* ---------- auto-advancing progress rail ---------- */

const progSteps = Array.from(document.querySelectorAll('#prog-steps .prog__step'));
const progFill = document.getElementById('prog-fill');
const progCount = document.getElementById('prog-count');
let progIndex = 0;

const paintProgress = () => {
  progSteps.forEach((step, i) => {
    step.classList.toggle('is-active', i === progIndex);
    step.classList.toggle('is-done', i < progIndex);
    if (i === progIndex) step.setAttribute('aria-current', 'step');
    else step.removeAttribute('aria-current');
  });

  // The connecting line fills towards the active dot, then rewinds on restart.
  progFill.style.width = `${(progIndex / (progSteps.length - 1)) * 100}%`;
  progCount.textContent = `0${progIndex + 1} / 0${progSteps.length}`;
};

if (progSteps.length && progFill) {
  paintProgress();
  setInterval(() => {
    progIndex = (progIndex + 1) % progSteps.length;
    paintProgress();
  }, 1500);
}

/* ---------- India time ---------- */

const clock = document.getElementById('clock');
const renderClock = () => {
  const time = new Date().toLocaleTimeString('en-GB', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit'
  });
  clock.textContent = `IST ${time}`;
};
renderClock();
setInterval(renderClock, 30_000);

/* ---------- founder photo ---------- */

const founderImg = document.getElementById('founder-img');
const hideIfMissing = () => { if (!founderImg.naturalWidth) founderImg.hidden = true; };
founderImg?.addEventListener('load', hideIfMissing);
founderImg?.addEventListener('error', () => { founderImg.hidden = true; });
if (founderImg?.complete) hideIfMissing();

/* ---------- enquiry form ---------- */

const form = document.getElementById('enquiry-form');
const statusEl = document.getElementById('form-status');
const submitBtn = document.getElementById('submit-btn');
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i;
let sending = false;

// Supabase project settings. Both values are safe to publish: the key is the
// public "publishable" (or legacy "anon") key, and Row Level Security lets it
// only INSERT into the enquiries table — never read or change rows.
const SUPABASE_URL = 'https://nqwxbalnfnavjsczcvel.supabase.co';
const SUPABASE_KEY = 'sb_publishable_lB6o00TkoVwRa_JXnkO87Q_8f-3lCmL';
const SUPABASE_READY = !/YOUR-PROJECT/.test(SUPABASE_URL) && !!SUPABASE_KEY && !/^PASTE_/.test(SUPABASE_KEY);

const setFieldError = (name, message) => {
  const input = form.elements[name];
  const slot = form.querySelector(`[data-error-for="${name}"]`);
  if (slot) slot.textContent = message || '';
  if (input) {
    if (message) input.setAttribute('aria-invalid', 'true');
    else input.removeAttribute('aria-invalid');
  }
};

const validate = (data) => {
  const errors = {};
  if (data.name.trim().length < 2) errors.name = 'Please enter your full name.';
  if (!EMAIL_RE.test(data.email.trim())) errors.email = 'Please enter a valid email address.';
  if (!data.service) errors.service = 'Please choose the service you need.';
  if (data.details.trim().length < 10) errors.details = 'Please add a few details about the project.';
  return errors;
};

const setStatus = (message, type) => {
  statusEl.textContent = message;
  statusEl.className = 'form__status' + (type ? ` is-${type}` : '');
};

if (form) form.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (sending) return; // prevent duplicate submissions

  const data = Object.fromEntries(new FormData(form).entries());
  ['name', 'email', 'service', 'details'].forEach((key) => setFieldError(key, ''));

  // Honeypot: bots fill the hidden "company" field. Pretend success, send nothing.
  if (String(data.company || '').trim()) {
    form.reset();
    setStatus('Thank you — your enquiry has been sent. Gaurav will reply by email soon.', 'success');
    return;
  }

  const errors = validate(data);
  if (Object.keys(errors).length) {
    Object.entries(errors).forEach(([key, message]) => setFieldError(key, message));
    setStatus('Please fix the highlighted fields and try again.', 'error');
    form.elements[Object.keys(errors)[0]].focus();
    return;
  }

  if (!SUPABASE_READY) {
    setStatus(
      'The form is not connected yet. Please email glowbalbloomwork@gmail.com directly, or message @brandbloomlabs on Instagram.',
      'error'
    );
    return;
  }

  sending = true;
  submitBtn.disabled = true;
  submitBtn.textContent = 'Sending…';
  setStatus('');

  try {
    // Insert the enquiry into the "enquiries" table in Supabase (see supabase/schema.sql).
    const headers = {
      'Content-Type': 'application/json',
      apikey: SUPABASE_KEY,
      Prefer: 'return=minimal'
    };
    // Legacy anon keys are JWTs and also go in Authorization. New publishable keys go in apikey only.
    if (SUPABASE_KEY.indexOf('eyJ') === 0) headers.Authorization = `Bearer ${SUPABASE_KEY}`;

    const response = await fetch(`${SUPABASE_URL.replace(/\/$/, '')}/rest/v1/enquiries`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        name: data.name.trim(),
        email: data.email.trim(),
        service: data.service,
        details: data.details.trim()
      })
    });

    if (!response.ok) {
      const result = await response.json().catch(() => ({}));
      throw new Error(result.message || 'We could not send your enquiry.');
    }

    form.reset();
    setStatus('Thank you — your enquiry has been sent. Gaurav will reply by email soon.', 'success');
  } catch (error) {
    setStatus(
      `${error.message} Please email glowbalbloomwork@gmail.com directly, or message @brandbloomlabs on Instagram.`,
      'error'
    );
  } finally {
    sending = false;
    submitBtn.disabled = false;
    submitBtn.textContent = 'Send enquiry';
  }
});

/* ---------- custom cursor ---------- */

const finePointer = matchMedia('(pointer: fine)').matches;
if (finePointer && !reduced) {
  const cursor = document.createElement('div');
  cursor.className = 'cursor';
  cursor.innerHTML = '<span class="cursor__dot"></span><span class="cursor__ring"></span>';
  document.body.appendChild(cursor);

  const dot = cursor.querySelector('.cursor__dot');
  const ring = cursor.querySelector('.cursor__ring');

  const interactiveSelector = 'a, button, .pill, .svc, .review, .step, .plate__list li, .spec__row, .direct li, .founder__plate, input, textarea, select, label';

  let mx = 0, my = 0, rx = 0, ry = 0, visible = false;

  addEventListener('mousemove', (event) => {
    mx = event.clientX;
    my = event.clientY;
    if (!visible) { visible = true; cursor.classList.add('is-visible'); }
    const el = document.elementFromPoint(mx, my);
    const over = !!el && !!el.closest(interactiveSelector);
    cursor.classList.toggle('is-hover', over);
  });

  addEventListener('mouseleave', () => cursor.classList.remove('is-visible'));
  addEventListener('mouseenter', () => { if (visible) cursor.classList.add('is-visible'); });

  const tick = () => {
    rx += (mx - rx) * 0.16;
    ry += (my - ry) * 0.16;
    dot.style.transform = `translate3d(${mx}px, ${my}px, 0) translate(-50%, -50%)`;
    ring.style.transform = `translate3d(${rx}px, ${ry}px, 0) translate(-50%, -50%)`;
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

/* ---------- theme toggle ---------- */

(function () {
  const root = document.documentElement;
  const btn = document.getElementById('theme-toggle');
  if (!btn) return;

  const STORAGE_KEY = 'bbl-theme';

  function apply(theme, persist) {
    root.setAttribute('data-theme', theme);
    btn.setAttribute('aria-pressed', theme === 'dark' ? 'true' : 'false');
    btn.setAttribute('aria-label', theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
    if (persist) {
      try { localStorage.setItem(STORAGE_KEY, theme); } catch (e) {}
    }
  }

  let initial = null;
  try { initial = localStorage.getItem(STORAGE_KEY); } catch (e) {}
  if (initial !== 'light' && initial !== 'dark') {
    initial = (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light';
  }
  apply(initial, false);

  btn.addEventListener('click', function () {
    const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    apply(next, true);
  });
})();

/* ---------- brand scramble (looping crumble, 1.5s, left-to-right reveal) ---------- */

(function () {
  const els = document.querySelectorAll('.brand-scramble');
  if (!els.length) return;
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  const duration = 1500;
  const hold = 2600;

  const run = (el) => {
    const target = (el.dataset.text || 'BRANDBLOOMLABS').toUpperCase();
    const n = target.length;
    const lockAt = (i) => ((i + 1) / n) * (duration * 0.78);

    if (reduced) { el.textContent = target; return; }

    const start = performance.now();
    const render = (now) => {
      const elapsed = now - start;
      let out = '';
      for (let i = 0; i < n; i++) {
        out += (target[i] === ' ' || elapsed >= lockAt(i))
          ? target[i]
          : chars[Math.floor(Math.random() * chars.length)];
      }
      el.textContent = out;
      if (elapsed < duration) {
        requestAnimationFrame(render);
      } else {
        el.textContent = target;
        setTimeout(() => run(el), hold);
      }
    };
    requestAnimationFrame(render);
  };

  els.forEach(run);
})();

/* ---------- magnetic pills + card tilt ---------- */

if (window.matchMedia('(hover: hover) and (pointer: fine)').matches && !reduced) {
  document.querySelectorAll('.pill').forEach((btn) => {
    btn.addEventListener('pointermove', (e) => {
      const r = btn.getBoundingClientRect();
      const x = (e.clientX - r.left - r.width / 2) / r.width;
      const y = (e.clientY - r.top - r.height / 2) / r.height;
      btn.style.transform = `translate(${(x * 5).toFixed(2)}px, ${(y * 4).toFixed(2)}px)`;
    });
    btn.addEventListener('pointerleave', () => { btn.style.transform = ''; });
  });

  document.querySelectorAll('.svc, .review, .plate, .founder__plate').forEach((card) => {
    card.classList.add('is-tilt');
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left - r.width / 2) / r.width;
      const y = (e.clientY - r.top - r.height / 2) / r.height;
      card.style.setProperty('--ry', (x * 3.5).toFixed(2) + 'deg');
      card.style.setProperty('--rx', (-y * 3.5).toFixed(2) + 'deg');
      card.style.setProperty('--lift', '-3px');
    });
    card.addEventListener('pointerleave', () => {
      card.style.setProperty('--ry', '0deg');
      card.style.setProperty('--rx', '0deg');
      card.style.setProperty('--lift', '0px');
    });
  });
}

/* ---------- pointer spotlight on card holders ---------- */

(function () {
  if (window.matchMedia('(hover: none)').matches) return;

  const RINGED = '.plate, .fig, .timeline, .vtest__frame, .founder__plate';
  const CARDS = RINGED + ', .svc, .review, .step';
  const cards = Array.from(document.querySelectorAll(CARDS));
  if (!cards.length) return;

  cards.forEach((card) => {
    card.setAttribute('data-glow', card.matches(RINGED) ? 'ring' : '');

    const track = (e) => {
      const r = card.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      const spot = Math.round(Math.max(180, Math.min(360, Math.min(r.width, r.height) * 1.1)));
      card.style.setProperty('--mx', x.toFixed(0) + 'px');
      card.style.setProperty('--my', y.toFixed(0) + 'px');
      card.style.setProperty('--spot', spot + 'px');
      card.classList.add('is-glowing');
    };

    card.addEventListener('pointerenter', track);
    card.addEventListener('pointermove', track);
    card.addEventListener('pointerleave', () => {
      card.classList.remove('is-glowing');
      card.style.setProperty('--mx', '50%');
      card.style.setProperty('--my', '50%');
    });
  });
})();

/* ---------- privacy notice ---------- */

(function () {
  const KEY = 'bbl-privacy-choice';
  let choice = null;
  try { choice = localStorage.getItem(KEY); } catch (e) {}

  const banner = document.createElement('aside');
  banner.className = 'cookies';
  banner.id = 'privacy-banner';
  banner.setAttribute('role', 'dialog');
  banner.setAttribute('aria-label', 'Privacy notice');
  banner.hidden = true;
  banner.innerHTML =
    '<p class="mono">Privacy</p>' +
    '<p class="cookies__text">This site stores the details you send in the enquiry form so Gaurav can reply. ' +
    'No advertising or tracking. Read the <a href="privacy.html">privacy policy</a> and ' +
    '<a href="cookies.html">cookie policy</a>. If you Decline, please email us instead of using the form.</p>' +
    '<div class="cookies__actions">' +
    '<button class="pill pill--solid" type="button" id="privacy-accept">Accept</button>' +
    '<button class="pill" type="button" id="privacy-decline">Decline</button>' +
    '</div>';
  document.body.appendChild(banner);

  const show = () => { banner.hidden = false; };
  const dismiss = (value) => {
    try { localStorage.setItem(KEY, value); } catch (e) {}
    banner.hidden = true;
    document.dispatchEvent(new Event('bbl-privacy-done'));
  };

  banner.querySelector('#privacy-accept').addEventListener('click', () => dismiss('accepted'));
  banner.querySelector('#privacy-decline').addEventListener('click', () => dismiss('declined'));

  if (!choice) setTimeout(show, 600);

  document.querySelectorAll('[data-privacy-open]').forEach((el) => {
    el.addEventListener('click', () => {
      try { localStorage.removeItem(KEY); } catch (e) {}
      show();
    });
  });
})();

/* ---------- cookie notice ---------- */

(function () {
  const KEY = 'bbl-cookie-choice';
  let choice = null;
  try { choice = localStorage.getItem(KEY); } catch (e) {}

  const banner = document.createElement('aside');
  banner.className = 'cookies';
  banner.id = 'cookie-banner';
  banner.setAttribute('role', 'dialog');
  banner.setAttribute('aria-label', 'Cookie notice');
  banner.hidden = true;
  banner.innerHTML =
    '<p class="mono">Cookies</p>' +
    '<p class="cookies__text">This site uses only essential storage: your light or dark choice and this notice. ' +
    'No advertising or tracking cookies. Read the <a href="cookies.html">cookie policy</a>.</p>' +
    '<div class="cookies__actions">' +
    '<button class="pill pill--solid" type="button" id="cookie-accept">Accept</button>' +
    '<button class="pill" type="button" id="cookie-deny">Deny</button>' +
    '</div>';
  document.body.appendChild(banner);

  const show = () => { banner.hidden = false; };
  const dismiss = (value) => {
    try { localStorage.setItem(KEY, value); } catch (e) {}
    banner.hidden = true;
  };

  banner.querySelector('#cookie-accept').addEventListener('click', () => dismiss('accepted'));
  banner.querySelector('#cookie-deny').addEventListener('click', () => dismiss('denied'));

  if (!choice) {
    let privacyChoice = null;
    try { privacyChoice = localStorage.getItem('bbl-privacy-choice'); } catch (e) {}
    if (privacyChoice) {
      setTimeout(show, 900);
    } else {
      // Wait for the privacy notice first, then show the cookie notice.
      const afterPrivacy = () => {
        document.removeEventListener('bbl-privacy-done', afterPrivacy);
        setTimeout(show, 600);
      };
      document.addEventListener('bbl-privacy-done', afterPrivacy);
    }
  }

  document.querySelectorAll('[data-cookie-open]').forEach((el) => {
    el.addEventListener('click', () => {
      try { localStorage.removeItem(KEY); } catch (e) {}
      show();
    });
  });
})();
