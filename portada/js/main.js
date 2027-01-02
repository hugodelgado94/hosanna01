// Apologética Católica · landing → menu.
// One scroll / swipe down on the landing (the hands) plays the "dive": the camera zooms into the gap between
// the fingers, a flash of light fills the screen, and the menu rises out of it. Scrolling up at the top of the
// menu plays it back. No libraries.
(() => {
  const $ = (id) => document.getElementById(id);
  const stage = $('stage'), hero = $('hero'), img = $('heroImg'), spark = $('spark'), streak = $('streak');
  const shade = $('heroShade'), text = $('heroText'), menu = $('menu'), head = $('menuHead'), chips = $('chips');
  const flashEl = $('flash'), cue = $('cue');
  const items = Array.from(document.querySelectorAll('#panels > li'));

  const DURATION = 1700;                       // ms for the full dive
  const clamp = (x) => Math.max(0, Math.min(1, x));
  const reduceMotion = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };

  let p = 0, raf = 0, goal = null;             // p: 0 = landing, 1 = menu

  function render() {
    const rm = reduceMotion();
    const zoom = rm ? 0 : p * p;
    const flash = rm ? 0 : (p < 0.5 ? 0 : p < 0.78 ? (p - 0.5) / 0.28 : 1 - (p - 0.78) / 0.22);
    const textOp = 1 - clamp(p / 0.22);
    const menuOp = clamp((p - 0.76) / 0.2);
    const reveal = (start) => clamp((p - start) / 0.14);

    img.style.transform = 'scale(' + (1 + 6 * zoom).toFixed(3) + ')';
    img.style.filter = 'brightness(' + (1 + 0.6 * zoom).toFixed(3) + ')';
    spark.style.transform = 'scale(' + (1 + 15 * zoom).toFixed(3) + ')';
    streak.style.opacity = shade.style.opacity = text.style.opacity = textOp.toFixed(3);
    hero.style.visibility = p >= 0.999 ? 'hidden' : 'visible';

    menu.style.opacity = menuOp.toFixed(3);
    menu.style.transform = 'translateY(' + ((1 - menuOp) * 30).toFixed(1) + 'px)';
    menu.style.pointerEvents = p > 0.95 ? 'auto' : 'none';
    flashEl.style.opacity = Math.max(0, flash).toFixed(3);

    // Every reveal lasts 0.14 and ends by p = 1, so the menu is fully visible when the dive finishes.
    const h = reveal(0.8), c = reveal(0.86);
    head.style.opacity = h.toFixed(3); head.style.transform = 'translateY(' + ((1 - h) * 24).toFixed(1) + 'px)';
    chips.style.opacity = c.toFixed(3); chips.style.transform = 'translateY(' + ((1 - c) * 24).toFixed(1) + 'px)';
    items.forEach((li, i) => {
      const r = reveal(0.8 + i * 0.012);       // staggered: panel VI starts at 0.86, done at 1
      li.style.opacity = r.toFixed(3);
      li.style.transform = 'translateY(' + ((1 - r) * 34).toFixed(1) + 'px)';
    });

    // Only the visible screen can take keyboard focus / clicks.
    menu.inert = p < 0.95;
    hero.inert = p > 0.05;
  }

  function go(target) {
    if (goal === target || p === target) return;
    goal = target;
    cancelAnimationFrame(raf);
    const from = p, t0 = performance.now(), dur = (reduceMotion() ? 500 : DURATION) * Math.abs(target - from);
    const step = (now) => {
      const k = Math.min(1, (now - t0) / dur);
      const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;   // ease in-out
      p = from + (target - from) * e;
      render();
      if (k < 1) { raf = requestAnimationFrame(step); return; }
      raf = 0; goal = null;
      (target === 1 ? menu : hero).focus({ preventScroll: true });
    };
    raf = requestAnimationFrame(step);
  }

  // Mouse wheel / trackpad
  stage.addEventListener('wheel', (e) => { if (p < 0.02 && e.deltaY > 8) go(1); }, { passive: true });
  menu.addEventListener('wheel', (e) => { if (p > 0.98 && e.deltaY < -8 && menu.scrollTop <= 0) go(0); }, { passive: true });

  // Touch: swipe up on the landing to dive; swipe down at the top of the menu to go back
  let ty = null;
  stage.addEventListener('touchstart', (e) => { ty = e.touches[0] ? e.touches[0].clientY : null; }, { passive: true });
  stage.addEventListener('touchmove', (e) => {
    if (ty == null || !e.touches[0]) return;
    const dy = e.touches[0].clientY - ty;
    if (p < 0.02 && dy < -40) { ty = null; go(1); }
    else if (p > 0.98 && dy > 70 && menu.scrollTop <= 0) { ty = null; go(0); }
  }, { passive: true });

  // Keyboard
  window.addEventListener('keydown', (e) => {
    const t = e.target;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    if (p < 0.02 && ['ArrowDown', 'PageDown', ' ', 'Spacebar'].includes(e.key)) { e.preventDefault(); go(1); }
    else if (p > 0.98 && ['ArrowUp', 'PageUp'].includes(e.key) && menu.scrollTop <= 0) { e.preventDefault(); go(0); }
  });

  // The "Desliza hacia abajo" cue can also be clicked / tapped
  cue.addEventListener('click', () => go(1));

  // Panels: the one under the pointer (or focused) widens to show its description
  const setActive = (li) => items.forEach((x) => x.classList.toggle('is-active', x === li));
  items.forEach((li) => {
    li.addEventListener('mouseenter', () => setActive(li));
    li.addEventListener('focusin', () => setActive(li));
  });

  // "Contacto": the address is put together here so it never appears in the HTML (same trick as the old home page).
  const mail = ['hugo.delgado', 'mail.grokbot.com'].join('@');
  document.querySelectorAll('.mail-link').forEach((a) => { a.href = 'mailto:' + mail; a.title = mail; });

  // In-page links (Misión) scroll only the menu, smoothly, never the frame around it.
  menu.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('a[href^="#"]');
    const target = a && a.getAttribute('href').length > 1 && document.getElementById(a.getAttribute('href').slice(1));
    if (!target || !menu.contains(target)) return;
    e.preventDefault();
    const top = target.getBoundingClientRect().top - menu.getBoundingClientRect().top + menu.scrollTop - 24;
    menu.scrollTo({ top, behavior: reduceMotion() ? 'auto' : 'smooth' });
  });

  // Inner pages link back to index.html#recursos (old shared links also use #videos, #mision and #contacto):
  // open the menu at that spot, skipping the landing.
  function openFromHash() {
    const id = location.hash.slice(1);
    if (!['recursos', 'videos', 'mision', 'contacto'].includes(id)) return;
    cancelAnimationFrame(raf); raf = 0; goal = null; p = 1;
    render();
    stage.scrollTop = 0; window.scrollTo(0, 0);  // undo the browser's own jump to the anchor
    menu.scrollTop = id === 'recursos' ? 0
      : $(id).getBoundingClientRect().top - menu.getBoundingClientRect().top + menu.scrollTop - 24;
  }
  window.addEventListener('hashchange', openFromHash);
  window.addEventListener('load', openFromHash);

  // Latest videos, from data/videos.json (same file and number of videos as the previous home page).
  fetch('data/videos.json', { cache: 'no-cache' }).then((r) => r.json()).then((d) => {
    const videos = (d.videos || []).slice(0, 6);
    if (!videos.length) return;
    const el = (tag, cls, txt) => { const x = document.createElement(tag); if (cls) x.className = cls; if (txt) x.textContent = txt; return x; };
    $('vgrid').replaceChildren(...videos.map((v) => {
      const li = el('li'), a = el('a', 'vcard'), img = el('img', 'vthumb'), time = el('time', '', new Date(v.published)
        .toLocaleDateString('es', { day: 'numeric', month: 'long', year: 'numeric' }));
      a.href = v.url; a.target = '_blank'; a.rel = 'noopener';
      img.src = v.thumb; img.alt = ''; img.loading = 'lazy'; img.width = 480; img.height = 270;
      time.dateTime = v.published;
      a.append(img, time, el('h3', '', v.title)); li.append(a);
      return li;
    }));
    $('videos').hidden = false;
    openFromHash();                            // the grid moved what is below it
  }).catch(() => {});                          // no list: the section stays hidden

  render();
  openFromHash();
})();
