// A small pile to try on the page: toss a tile, then tap its twin before it lands.
(() => {
  const stage = document.querySelector('.stage'), clock = stage.querySelector('.clock'), say = document.querySelector('.say');
  const still = matchMedia('(prefers-reduced-motion: reduce)'), AIR = 6000;
  stage.removeAttribute('role');
  stage.removeAttribute('aria-label');

  const tiles = [...stage.querySelectorAll('.t')].map((span) => {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = span.className;
    el.style.cssText = span.style.cssText;
    el.append(...span.childNodes);
    span.replaceWith(el);
    const { n, x, y, l } = span.dataset, t = { el, name: n, x: +x, y: +y, layer: +l, gone: false };
    el.addEventListener('click', () => tap(t));
    return t;
  });
  let up = tiles.find((t) => t.el.classList.contains('up')), left = AIR, last = 0, running = false; // the first throw waits for you

  const covered = (t) => tiles.some((p) => !p.gone && p !== up && p.layer > t.layer && Math.abs(p.x - t.x) < 2 && Math.abs(p.y - t.y) < 2);
  const twinOf = (t) => tiles.find((p) => p !== t && !p.gone && p.name === t.name);

  function draw() {
    for (const t of tiles) {
      const under = t !== up && covered(t), twin = Boolean(up) && t === twinOf(up) && !under;
      t.el.hidden = t.gone;
      t.el.classList.toggle('up', t === up);
      t.el.classList.toggle('under', under);
      t.el.classList.toggle('twin', twin);
      t.el.setAttribute('aria-disabled', under || t === up);
      t.el.setAttribute('aria-label', t.name + (t === up ? ', in the air' : under ? ', covered' : twin ? ', the twin' : ''));
    }
    ring();
  }
  function ring() {
    const share = up ? left / AIR : 0;
    clock.style.visibility = share > 0 ? '' : 'hidden';
    clock.style.strokeDashoffset = 100 - share * 100;
    clock.style.stroke = share > .5 ? '#6fe08a' : share > .2 ? '#ff9a3d' : '#ff5a4d';
  }
  function tick(now) {
    if (!running) return;
    left -= Math.min(100, now - last); // a hidden page does not eat the time
    last = now;
    if (left <= 0) {
      up = null;
      running = false;
      say.textContent = 'It landed! In the game, that costs a heart.';
      draw();
    } else {
      ring();
      requestAnimationFrame(tick);
    }
  }
  function tap(t) {
    if (t === up) return;
    if (covered(t)) { say.textContent = 'That one is covered.'; return; }
    if (!up) {
      up = t;
      left = AIR;
      running = true;
      last = performance.now();
      const twin = twinOf(t);
      say.textContent = covered(twin) ? 'Its twin is still covered!' : 'Quick, tap its twin!';
      draw();
      requestAnimationFrame(tick);
      return;
    }
    if (t !== twinOf(up)) { say.textContent = `Not that one. Find the ${up.name}!`; return; }
    const late = left < AIR * .2, keys = t.el.matches(':focus-visible');
    burst(t);
    t.gone = up.gone = true;
    up = null;
    running = false;
    const more = tiles.filter((p) => !p.gone).length;
    say.textContent = !more ? 'Pile cleared!' : late ? 'Just in time!' : 'Caught! Now toss any tile.';
    draw();
    if (!more) again();
    else if (keys) tiles.find((p) => !p.gone && !covered(p)).el.focus();
  }
  function burst(t) {
    if (still.matches || !stage.animate) return;
    const box = stage.getBoundingClientRect(), from = t.el.getBoundingClientRect();
    const meet = [box.left + box.width / 2 - from.left - from.width / 2, box.top + box.height * .11 - from.top - from.height / 2];
    for (const [el, frames] of [
      [t.el, [{ transform: 'none' }, { transform: `translate(${meet[0]}px, ${meet[1]}px)`, offset: .6 }, { transform: `translate(${meet[0] + 40}px, ${meet[1]}px) scale(.5)`, opacity: 0 }]],
      [up.el, [{ transform: 'none' }, { transform: 'scale(1.15, .85)', offset: .6 }, { transform: 'translateX(-40px) scale(.5)', opacity: 0 }]],
    ]) {
      const ghost = el.cloneNode(true);
      ghost.classList.remove('twin');
      ghost.setAttribute('aria-hidden', 'true');
      ghost.tabIndex = -1;
      ghost.style.zIndex = 7;
      ghost.style.pointerEvents = 'none';
      stage.append(ghost);
      ghost.animate(frames, { duration: 300, easing: 'ease-out' }).onfinish = () => ghost.remove();
    }
    for (let i = 0; i < 16; i++) {
      const c = document.createElement('i'), a = i / 16 * Math.PI * 2, r = box.width * (.16 + .1 * (i % 3));
      c.className = 'crumb';
      c.style.background = ['#fff', '#ffe27a', '#c9302c'][i % 3];
      stage.append(c);
      c.animate([{ transform: 'translate(-50%, -50%) scale(0)' }, { transform: `translate(${Math.cos(a) * r}px, ${Math.sin(a) * r * .7}px) rotate(200deg)`, opacity: 1, offset: .5 }, { transform: `translate(${Math.cos(a) * r * 1.2}px, ${Math.sin(a) * r * .7 + 50}px) rotate(420deg)`, opacity: 0 }], { duration: 800, delay: 170, easing: 'ease-out', fill: 'backwards' }).onfinish = () => c.remove();
    }
  }
  function again() {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'again';
    b.textContent = 'Deal again';
    b.addEventListener('click', () => {
      b.remove();
      for (const t of tiles) t.gone = false;
      say.textContent = 'Toss any open tile.';
      draw();
      tiles[tiles.length - 1].el.focus({ preventScroll: true });
    });
    stage.append(b);
    b.focus({ preventScroll: true });
  }

  left = AIR * .78;
  say.textContent = "Try it: tap the taco's twin!";
  draw();
})();
