(() => {
  const canvas = document.querySelector('#space');
  const ctx = canvas.getContext('2d', { alpha: true });
  const bento = document.querySelector('.bento');
  const arrangeToggle = document.querySelector('#arrangeToggle');
  const arrangeLabel = arrangeToggle?.querySelector('.layout-button-label');
  const resetLayout = document.querySelector('#resetLayout');
  const layoutStatus = document.querySelector('#layoutStatus');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(pointer:fine)').matches;
  const storageKey = 'paralax-bento-order-v1';
  const defaultOrder = [...bento.querySelectorAll('.card')].map((card) => card.dataset.cardId);

  let width = 0, height = 0, dpr = 1, raf = 0;
  let pointerX = 0, pointerY = 0, targetX = 0, targetY = 0;
  let stars = [];
  let arranging = false;
  let statusTimer = 0;
  let drag = null;

  function cards() {
    return [...bento.querySelectorAll('.card')];
  }

  function announce(message, sticky = false) {
    if (!layoutStatus) return;
    clearTimeout(statusTimer);
    layoutStatus.textContent = message;
    layoutStatus.classList.add('is-visible');
    if (!sticky) statusTimer = window.setTimeout(() => layoutStatus.classList.remove('is-visible'), 2600);
  }

  function validOrder(order) {
    return Array.isArray(order) && order.length === defaultOrder.length &&
      defaultOrder.every((id) => order.includes(id));
  }

  function applyOrder(order) {
    if (!validOrder(order)) return false;
    order.forEach((id) => {
      const card = bento.querySelector(`[data-card-id="${id}"]`);
      if (card) bento.appendChild(card);
    });
    return true;
  }

  function loadOrder() {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey));
      applyOrder(saved);
    } catch (_) {
      // Local storage may be unavailable in privacy modes; the site still works.
    }
  }

  function saveOrder() {
    try {
      localStorage.setItem(storageKey, JSON.stringify(cards().map((card) => card.dataset.cardId)));
    } catch (_) {}
  }

  function setArrangeMode(enabled) {
    arranging = enabled;
    bento.classList.toggle('is-arranging', enabled);
    document.body.classList.toggle('layout-editing', enabled);
    arrangeToggle?.setAttribute('aria-pressed', String(enabled));
    if (arrangeLabel) arrangeLabel.textContent = enabled ? 'Done' : 'Arrange';
    if (resetLayout) resetLayout.hidden = !enabled;
    cards().forEach((card) => card.setAttribute('aria-disabled', String(enabled)));
    if (enabled) {
      announce('Drag any block to rearrange it. Use arrow keys while focused for precise moves.', true);
    } else {
      layoutStatus?.classList.remove('is-visible');
      announce('Layout saved on this device.');
    }
  }

  function resetSavedOrder() {
    applyOrder(defaultOrder);
    try { localStorage.removeItem(storageKey); } catch (_) {}
    announce('Original layout restored.');
  }

  loadOrder();

  arrangeToggle?.addEventListener('click', () => setArrangeMode(!arranging));
  resetLayout?.addEventListener('click', resetSavedOrder);

  bento.addEventListener('click', (event) => {
    if (!arranging) return;
    event.preventDefault();
    event.stopPropagation();
  }, true);

  bento.addEventListener('keydown', (event) => {
    if (!arranging) return;
    const card = event.target.closest('.card');
    if (!card) return;
    const list = cards();
    const index = list.indexOf(card);
    let targetIndex = index;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') targetIndex = Math.max(0, index - 1);
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') targetIndex = Math.min(list.length - 1, index + 1);
    if (targetIndex === index) return;
    event.preventDefault();
    const target = list[targetIndex];
    if (targetIndex < index) bento.insertBefore(card, target);
    else bento.insertBefore(card, target.nextSibling);
    saveOrder();
    card.focus({ preventScroll: true });
    announce(`${card.querySelector('.wordmark')?.alt || 'Block'} moved to position ${targetIndex + 1}.`);
  });

  function startDrag(event, card) {
    const rect = card.getBoundingClientRect();
    drag = {
      card,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      rect,
      active: false,
      placeholder: null,
    };
  }

  function activateDrag() {
    if (!drag || drag.active) return;
    const { card, rect } = drag;
    const sizeClass = [...card.classList].find((name) => name.endsWith('-card'));
    const placeholder = document.createElement('div');
    placeholder.className = `card-placeholder ${sizeClass || ''}`;
    placeholder.setAttribute('aria-hidden', 'true');
    placeholder.style.minHeight = `${rect.height}px`;
    card.before(placeholder);
    document.body.appendChild(card);
    card.classList.add('is-dragging');
    Object.assign(card.style, {
      left: `${rect.left}px`,
      top: `${rect.top}px`,
      width: `${rect.width}px`,
      height: `${rect.height}px`,
    });
    drag.placeholder = placeholder;
    drag.active = true;
  }

  function movePlaceholder(clientX, clientY) {
    if (!drag?.active) return;
    const target = document.elementFromPoint(clientX, clientY)?.closest('.card');
    if (!target || target === drag.card || target.parentElement !== bento) return;
    const rect = target.getBoundingClientRect();
    const dx = clientX - (rect.left + rect.width / 2);
    const dy = clientY - (rect.top + rect.height / 2);
    const after = Math.abs(dy) > Math.abs(dx) ? dy > 0 : dx > 0;
    bento.insertBefore(drag.placeholder, after ? target.nextSibling : target);
  }

  function finishDrag(cancelled = false) {
    if (!drag) return;
    const { card, placeholder, active } = drag;
    if (active && placeholder) {
      placeholder.replaceWith(card);
      card.classList.remove('is-dragging');
      card.removeAttribute('style');
      if (!cancelled) {
        saveOrder();
        announce('Layout saved.');
      }
    }
    drag = null;
  }

  bento.addEventListener('pointerdown', (event) => {
    if (!arranging || event.button !== 0) return;
    const card = event.target.closest('.card');
    if (!card) return;
    event.preventDefault();
    startDrag(event, card);
  });

  window.addEventListener('pointermove', (event) => {
    if (!drag || event.pointerId !== drag.pointerId) return;
    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    if (!drag.active && Math.hypot(dx, dy) > 7) activateDrag();
    if (!drag.active) return;
    drag.card.style.transform = `translate3d(${dx}px, ${dy}px, 0) rotate(${Math.max(-.8, Math.min(.8, dx * .002))}deg) scale(1.012)`;
    movePlaceholder(event.clientX, event.clientY);
  }, { passive: true });

  window.addEventListener('pointerup', (event) => {
    if (drag && event.pointerId === drag.pointerId) finishDrag(false);
  });
  window.addEventListener('pointercancel', (event) => {
    if (drag && event.pointerId === drag.pointerId) finishDrag(true);
  });
  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && drag) finishDrag(true);
    else if (event.key === 'Escape' && arranging) setArrangeMode(false);
  });

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.min(300, Math.max(120, Math.floor(width * height / 6500)));
    stars = Array.from({ length: count }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: Math.random() * 1.25 + .2,
      a: Math.random() * .75 + .15,
      layer: i % 3,
      twinkle: Math.random() * Math.PI * 2,
    }));
  }

  function draw(time = 0) {
    ctx.clearRect(0, 0, width, height);
    pointerX += (targetX - pointerX) * .035;
    pointerY += (targetY - pointerY) * .035;

    const galaxy = ctx.createRadialGradient(width * .72 + pointerX * 9, -20 + pointerY * 8, 5, width * .72, 20, Math.max(180, width * .28));
    galaxy.addColorStop(0, 'rgba(54,128,194,.12)');
    galaxy.addColorStop(.3, 'rgba(24,79,127,.06)');
    galaxy.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = galaxy;
    ctx.fillRect(0, 0, width, height);

    for (const s of stars) {
      const depth = (s.layer + 1) * .85;
      const x = s.x + pointerX * depth * 10;
      const y = s.y + pointerY * depth * 8;
      const pulse = reducedMotion ? 1 : .72 + Math.sin(time * .0011 + s.twinkle) * .28;
      ctx.beginPath();
      ctx.fillStyle = `rgba(${s.layer === 2 ? '139,201,255' : '220,238,250'},${s.a * pulse})`;
      ctx.arc(x, y, s.r * (s.layer === 2 ? 1.15 : 1), 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.strokeStyle = 'rgba(99,151,196,.075)';
    ctx.lineWidth = .65;
    for (let i = 0; i < stars.length; i += 19) {
      const a = stars[i], b = stars[(i + 7) % stars.length];
      const ax = a.x + pointerX * (a.layer + 1) * 8;
      const ay = a.y + pointerY * (a.layer + 1) * 6;
      const bx = b.x + pointerX * (b.layer + 1) * 8;
      const by = b.y + pointerY * (b.layer + 1) * 6;
      const dx = ax - bx, dy = ay - by;
      if (dx * dx + dy * dy < 26000) {
        ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
      }
    }
    if (!reducedMotion) raf = requestAnimationFrame(draw);
  }

  window.addEventListener('resize', resize, { passive: true });
  window.addEventListener('pointermove', (event) => {
    targetX = (event.clientX / Math.max(1, width) - .5) * 1.7;
    targetY = (event.clientY / Math.max(1, height) - .5) * 1.7;
    document.documentElement.style.setProperty('--mx', `${targetX * 8}px`);
    document.documentElement.style.setProperty('--my', `${targetY * 8}px`);
  }, { passive: true });

  resize();
  draw();

  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) if (entry.isIntersecting) entry.target.classList.add('is-visible');
  }, { threshold: .09 });
  cards().forEach((el, index) => {
    el.style.transitionDelay = `${index * 55}ms`;
    observer.observe(el);
  });

  if (!reducedMotion && finePointer) {
    cards().forEach((card) => {
      card.addEventListener('pointermove', (event) => {
        if (arranging || card.classList.contains('is-dragging')) return;
        const r = card.getBoundingClientRect();
        const x = (event.clientX - r.left) / r.width - .5;
        const y = (event.clientY - r.top) / r.height - .5;
        card.style.transform = `perspective(1100px) rotateX(${-y * 1.2}deg) rotateY(${x * 1.2}deg) translateY(-2px)`;
      });
      card.addEventListener('pointerleave', () => {
        if (!card.classList.contains('is-dragging')) card.style.transform = '';
      });
    });
  }

  window.addEventListener('pagehide', () => cancelAnimationFrame(raf));
})();
