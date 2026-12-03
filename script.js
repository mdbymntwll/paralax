(() => {
  const board = document.getElementById('cards');
  const toggle = document.getElementById('arrange');
  const reset = document.getElementById('reset');
  const cards = () => Array.from(board.children);
  const defaults = cards().map(card => card.dataset.cardId);
  const key = 'paralax-bento-order-v1';
  let arranging = false;
  let drag = null;

  function apply(order) {
    if (!Array.isArray(order) || order.length !== defaults.length ||
        !defaults.every(id => order.includes(id))) return;
    const byId = new Map(cards().map(card => [card.dataset.cardId, card]));
    order.forEach(id => board.append(byId.get(id)));
  }
  function save() {
    try { localStorage.setItem(key, JSON.stringify(cards().map(card => card.dataset.cardId))); }
    catch { document.getElementById('hint').textContent = 'Storage is unavailable. Your order will last for this visit.'; }
  }
  function update() {
    const list = cards();
    list.forEach((card, index) => {
      card.querySelector('.moves').hidden = !arranging;
      card.querySelector('[data-move="-1"]').disabled = index === 0;
      card.querySelector('[data-move="1"]').disabled = index === list.length - 1;
    });
  }
  function announce(message) { document.getElementById('status').textContent = message; }
  function move(card, index, focus) {
    const list = cards();
    const before = list.indexOf(card);
    if (index < 0 || index >= list.length || before === index) return;
    if (before < index) list[index].after(card);
    else list[index].before(card);
    save();
    update();
    (focus?.disabled ? card.querySelector('.handle') : focus)?.focus({preventScroll:true});
    announce(card.querySelector('h3').textContent + ', position ' + (index + 1) + ' of ' + list.length + '.');
  }
  function cancelDrag() {
    if (!drag) return;
    drag.card.classList.remove('dragging');
    drag.target?.classList.remove('target');
    drag = null;
  }
  function setArrange(enabled) {
    cancelDrag();
    arranging = enabled;
    toggle.textContent = enabled ? 'Done' : 'Arrange';
    toggle.setAttribute('aria-pressed', String(enabled));
    reset.hidden = !enabled;
    document.getElementById('hint').hidden = !enabled;
    update();
  }
  try { apply(JSON.parse(localStorage.getItem(key))); } catch {}
  document.querySelector('.edit').hidden = false;
  toggle.addEventListener('click', () => setArrange(!arranging));
  reset.addEventListener('click', () => {
    cancelDrag();
    apply(defaults);
    save();
    update();
    announce('Original order restored.');
  });
  board.addEventListener('click', event => {
    const button = event.target.closest('[data-move]');
    if (!arranging || !button) return;
    const card = button.closest('.card');
    move(card, cards().indexOf(card) + Number(button.dataset.move), button);
  });
  board.addEventListener('keydown', event => {
    const handle = event.target.closest('.handle');
    const delta = {ArrowUp:-1, ArrowLeft:-1, ArrowDown:1, ArrowRight:1}[event.key];
    if (!arranging || !handle || !delta) return;
    event.preventDefault();
    const card = handle.closest('.card');
    move(card, cards().indexOf(card) + delta, handle);
  });
  board.addEventListener('pointerdown', event => {
    const handle = event.target.closest('.handle');
    if (!arranging || !handle || event.button !== 0 || drag) return;
    handle.setPointerCapture(event.pointerId);
    drag = {card:handle.closest('.card'), target:null, id:event.pointerId};
    drag.card.classList.add('dragging');
  });
  function targetAt(event) {
    const target = document.elementFromPoint(event.clientX,event.clientY)?.closest('.card');
    return target && board.contains(target) && target !== drag.card ? target : null;
  }
  board.addEventListener('pointermove', event => {
    if (drag?.id !== event.pointerId) return;
    drag.target?.classList.remove('target');
    drag.target = targetAt(event);
    drag.target?.classList.add('target');
  });
  board.addEventListener('pointerup', event => {
    if (drag?.id !== event.pointerId) return;
    const card = drag.card;
    const target = targetAt(event);
    cancelDrag();
    if (target) move(card, cards().indexOf(target), card.querySelector('.handle'));
  });
  for (const name of ['pointercancel','lostpointercapture']) {
    board.addEventListener(name,event => { if (drag?.id === event.pointerId) cancelDrag(); });
  }
  window.addEventListener('keydown',event => {
    if (event.key !== 'Escape' || !arranging) return;
    if (drag) cancelDrag();
    else { setArrange(false); toggle.focus(); }
  });

  const ripple = document.getElementById('ripple');
  ripple.closest('label').hidden = false;
  ripple.addEventListener('input', () => {
    const gain = Number(ripple.value) / 100;
    const paths = [];
    for (let y = -10; y < 345; y += 4) {
      let row = '';
      for (let x = 50; x < 320; x += 7) {
        const offset = gain * (Math.sin(x/39+y/49)*9 + Math.sin(x/83-y/32)*8 + (x-160)*.10);
        row += (row ? 'L' : 'M') + x + ',' + (y+offset).toFixed(1);
      }
      paths.push(row);
    }
    document.getElementById('contour').setAttribute('d', paths.join(' '));
  });
})();

for (const trigger of document.querySelectorAll('[data-open]')) {
  const dialog = document.getElementById('study-' + trigger.dataset.open);
  trigger.hidden = false;
  trigger.addEventListener('click', () => dialog.showModal());
}
