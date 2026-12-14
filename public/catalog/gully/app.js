/* ==========================================================================
   Gully Market (demo) — behaviour
   Everything is local: no network calls, no storage. The three shops are
   described in the SHOPS table below; the UI is rendered from that data.
   ========================================================================== */
(() => {
  'use strict';

  const $ = (s, root = document) => root.querySelector(s);
  const all = (s, root = document) => Array.from(root.querySelectorAll(s));
  const less = matchMedia('(prefers-reduced-motion: reduce)');
  const rupees = n => '₹' + n.toLocaleString('en-IN');

  /* ---- Shop data ---------------------------------------------------------
     groups[].options are [label, price add-on, optional light levels]. The
     total is (sum of add-ons) × quantity. `hours` are [open, close] in 24h
     IST, `closedDays` use JS getDay() numbers (0 = Sunday). */
  const SHOPS = [
    {
      id: 'bakehouse', name: 'Gulmohar Bakehouse', tab: 'Bakehouse',
      title: 'Order a cake.',
      blurb: 'Gulmohar Bakehouse bakes to order. Pick a flavour and a size, add a message for the top, and we will box it for your chosen day.',
      qtyLabel: 'Cakes', noteLabel: 'Message on the cake (optional)', notePlaceholder: 'Happy birthday, Aai',
      hours: [7, 21], closedDays: [],
      groups: [
        { key: 'Flavour', options: [['Chocolate truffle', 650], ['Alphonso mango', 720], ['Pineapple', 580]], pick: 1 },
        { key: 'Serves', options: [['4–6', 0], ['8–10', 550], ['12–16', 1100]], pick: 0 },
        { key: 'Collect on', options: [['Friday', 0], ['Saturday', 0], ['Sunday', 0]], pick: 1 },
      ],
      message: (v, q, n) => `Hi Gulmohar Bakehouse! Could I order ${q} ${v.Flavour.toLowerCase()} cake${q > 1 ? 's' : ''} serving ${v.Serves} and collect on ${v['Collect on']}?${n ? ` Please write “${n}” on top.` : ''}`,
    },
    {
      id: 'cycle', name: 'Kaka Cycle Works', tab: 'Cycle works',
      title: 'Book a repair.',
      blurb: 'Kaka Cycle Works plans the right tools and time before you arrive. Choose the job, your bicycle and a drop-off slot.',
      qtyLabel: 'Bicycles', noteLabel: 'Anything we should know? (optional)', notePlaceholder: 'Rear brake squeals',
      hours: [9, 19], closedDays: [0],
      groups: [
        { key: 'Job', options: [['Flat tyre', 80], ['Brake tune-up', 250], ['Gear tune-up', 350], ['Full service', 900]], pick: 1 },
        { key: 'Bicycle', options: [['Road', 0], ['Mountain', 0], ['Electric', 350]], pick: 0 },
        { key: 'Drop-off', options: [['9 am', 0], ['Noon', 0], ['4 pm', 0]], pick: 1 },
        { key: 'Handover', options: [['I bring it in', 0], ['Collect from my gate', 60]], pick: 0 },
      ],
      message: (v, q, n) => `Hi Kaka Cycle Works! Do you have a ${v['Drop-off']} slot tomorrow for ${q} ${v.Bicycle.toLowerCase()} bike${q > 1 ? 's' : ''}? The job is: ${v.Job.toLowerCase()}. ${v.Handover === 'I bring it in' ? 'I will bring it in.' : 'Please collect it from my gate.'}${n ? ' Note: ' + n : ''}`,
    },
    {
      id: 'nursery', name: 'Hariyali Nursery', tab: 'Nursery',
      title: 'Find a plant.',
      blurb: 'Hariyali Nursery matches plants to homes. Tell us how much light you get and we will flag any plant that may struggle.',
      qtyLabel: 'Plants', noteLabel: 'Gift note (optional)', notePlaceholder: 'For the new flat!',
      hours: [8, 20], closedDays: [],
      groups: [
        { key: 'Plant', options: [['Money plant', 180, ['Low', 'Indirect']], ['Snake plant', 320, ['Low', 'Indirect', 'Full sun']], ['Areca palm', 650, ['Indirect']], ['Monstera', 850, ['Indirect']]], pick: 1 },
        { key: 'Pot', options: [['Plain pot', 0], ['Terracotta', 120], ['Hand-painted', 280]], pick: 1 },
        { key: 'Light at home', options: [['Low', 0], ['Indirect', 0], ['Full sun', 0]], pick: 1 },
        { key: 'Handover', options: [['Collect from shop', 0], ['Lane delivery (2 km)', 40]], pick: 0 },
      ],
      message: (v, q, n) => `Hi Hariyali Nursery! Do you have ${q} ${v.Plant.toLowerCase()}${q > 1 ? 's' : ''} in a ${v.Pot.toLowerCase()}? My home has ${v['Light at home'].toLowerCase()} light. ${v.Handover === 'Collect from shop' ? 'I will collect.' : 'Please deliver within the lane radius.'}${n ? ' Gift note: ' + n : ''}`,
    },
  ];

  /* Per-shop state survives switching tabs. `placed` holds a demo order. */
  const state = SHOPS.map(s => ({
    pick: s.groups.map(g => g.pick), qty: 1, note: '', placed: null,
  }));
  let current = 0;

  /* ---- Smooth anchor scrolling (offsets the sticky demo bar) ------------- */
  function go(el) {
    const offset = ($('.demo-bar').offsetHeight || 0) + 8;
    const y = el.getBoundingClientRect().top + scrollY - offset;
    scrollTo({ top: y, behavior: less.matches ? 'auto' : 'smooth' });
    el.tabIndex = -1;
    el.focus({ preventScroll: true });
  }
  all('[data-go]').forEach(b => b.onclick = () => go($('#' + b.dataset.go)));

  /* ---- Opening hours: computed in Indian Standard Time -------------------- */
  function nowInIST() {
    const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', weekday: 'short', hour: 'numeric', minute: 'numeric', hour12: false }).formatToParts(new Date());
    const get = t => parts.find(p => p.type === t).value;
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    return { day: days.indexOf(get('weekday')), hour: (+get('hour')) % 24 + (+get('minute')) / 60 };
  }
  const fmtHour = h => (h % 12 || 12) + (h < 12 || h === 24 ? ' am' : ' pm');
  function isOpen(shop) {
    const t = nowInIST();
    return !shop.closedDays.includes(t.day) && t.hour >= shop.hours[0] && t.hour < shop.hours[1];
  }
  function renderHours() {
    const list = $('.hours');
    list.replaceChildren(...SHOPS.map(s => {
      const li = document.createElement('li');
      const open = isOpen(s);
      li.className = open ? 'open-now' : '';
      const days = s.closedDays.length ? 'Mon–Sat' : 'Every day';
      li.innerHTML = `<span>${s.name}</span><span>${days}, ${fmtHour(s.hours[0])}–${fmtHour(s.hours[1])}${open ? ' (open)' : ''}</span>`;
      return li;
    }));
    const n = SHOPS.filter(isOpen).length;
    $('.clock').textContent = n === 0
      ? 'All three shops are closed right now (Indian Standard Time). Orders placed now are made when they open.'
      : `${n} of 3 shops are open right now (Indian Standard Time).`;
  }

  /* ---- Order pad ------------------------------------------------------------- */
  const tabs = all('.shops button');
  const select = (list, i) => list.forEach((b, j) => b.setAttribute('aria-pressed', j === i));

  function priceOf(i) {
    const shop = SHOPS[i], st = state[i];
    const unit = shop.groups.reduce((sum, g, gi) => sum + g.options[st.pick[gi]][1], 0);
    return unit * st.qty;
  }
  function valuesOf(i) {
    const out = {};
    SHOPS[i].groups.forEach((g, gi) => out[g.key] = g.options[state[i].pick[gi]][0]);
    return out;
  }

  /* Draws the option groups for the current shop (only on tab change). */
  function renderShop(i) {
    current = i;
    const shop = SHOPS[i], st = state[i];
    select(tabs, i);
    $('.order h2').textContent = shop.title;
    $('.order .blurb').textContent = shop.blurb;
    const chip = $('.open-chip');
    const open = isOpen(shop);
    chip.className = 'open-chip' + (open ? '' : ' closed');
    chip.textContent = open
      ? `${shop.name} is open until ${fmtHour(shop.hours[1])}`
      : `${shop.name} is closed now. Opens ${fmtHour(shop.hours[0])}${shop.closedDays.length ? ' (Mon–Sat)' : ''}.`;
    $('.qty-label').textContent = shop.qtyLabel;
    $('.qty').setAttribute('aria-label', 'Number of ' + shop.qtyLabel.toLowerCase());
    $('.note-label').textContent = shop.noteLabel;
    const note = $('.note input');
    note.placeholder = shop.notePlaceholder;
    note.value = st.note;

    const box = $('.choices');
    box.replaceChildren();
    shop.groups.forEach((g, gi) => {
      const set = document.createElement('fieldset');
      const legend = document.createElement('legend');
      legend.textContent = g.key;
      set.append(legend);
      const buttons = g.options.map(([label, add], oi) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.innerHTML = label + (add ? `<small>+${rupees(add)}</small>` : '');
        b.onclick = () => { st.pick[gi] = oi; select(buttons, oi); st.placed = null; updateSlip(); };
        return b;
      });
      select(buttons, st.pick[gi]);
      set.append(...buttons);
      box.append(set);
    });
    updateSlip();
  }

  /* Redraws the slip: building view, or the placed-order tracker. */
  function updateSlip() {
    const i = current, shop = SHOPS[i], st = state[i];
    $('.qty-value').textContent = st.qty;
    $('.step[data-step="-1"]').disabled = st.qty <= 1;
    $('.step[data-step="1"]').disabled = st.qty >= 5;
    $('.slip-kind').textContent = st.placed ? 'Demo order confirmed' : 'Demo order slip';
    $('.slip-build').hidden = !!st.placed;
    $('.slip-placed').hidden = !st.placed;
    $('.slip-build .status').textContent = '';
    $('.manual')?.remove();
    if (st.placed) return drawTracker();

    const v = valuesOf(i);
    const lines = $('.lines');
    lines.replaceChildren();
    const add = (k, val) => { const d = document.createElement('div'); d.innerHTML = '<dt></dt><dd></dd>'; d.firstChild.textContent = k; d.lastChild.textContent = val; lines.append(d) };
    shop.groups.forEach((g, gi) => { const opt = g.options[st.pick[gi]]; add(g.key, opt[0] + (opt[1] ? ' (' + rupees(opt[1]) + ')' : '')); });
    add(shop.qtyLabel, '× ' + st.qty);
    if (st.note.trim()) add('Note', st.note.trim());
    $('.total strong').textContent = rupees(priceOf(i));

    // Nursery only: warn when the chosen plant dislikes the chosen light.
    const hint = $('.hint');
    hint.hidden = true;
    if (shop.id === 'nursery') {
      const plant = shop.groups[0].options[st.pick[0]];
      if (!plant[2].includes(v['Light at home'])) {
        hint.hidden = false;
        hint.textContent = `${plant[0]} prefers ${plant[2].join(' or ').toLowerCase()} light. It may struggle in ${v['Light at home'].toLowerCase()} light, so consider another plant.`;
      }
    }
  }

  /* ---- Placed order and simulated progress ---------------------------------------- */
  const STEP_TEXT = {
    bakehouse: ['Your order is with the baker. We will confirm the flavour and the box.', 'The cake is in the oven and will be decorated next.', 'Your cake is boxed and waiting on the shelf by the door.'],
    cycle: ['Your job card is written. A mechanic will check the slot.', 'Your bicycle is on the stand. We will call before any extra work.', 'Your bicycle is repaired, wiped down and tagged with your name.'],
    nursery: ['Your reservation is noted on the nursery board.', 'The plant is being potted and watered.', 'Your plant is potted and tagged. Collect it any time today.'],
  };
  function drawTracker() {
    const st = state[current], p = st.placed, shop = SHOPS[current];
    $('.order-no').textContent = '#' + p.no;
    $('.placed-summary').textContent = `${shop.name}: ${p.summary}. Total ${rupees(p.total)}, payable at the counter.`;
    all('.tracker li').forEach((li, idx) => {
      li.className = (idx < p.step || p.step >= 2) ? 'done' : idx === p.step ? 'now' : '';
      li.removeAttribute('aria-current');
      if (idx === p.step) li.setAttribute('aria-current', 'step');
    });
    const finished = p.step >= 2;
    $('.tracker-msg').textContent = STEP_TEXT[shop.id][p.step];
    const adv = $('.advance');
    adv.hidden = finished;
    $('.again').textContent = finished ? 'Start a new order' : 'Cancel and start over';
  }

  $('.place').onclick = () => {
    const st = state[current], shop = SHOPS[current], v = valuesOf(current);
    const bits = shop.groups.slice(0, 2).map(g => v[g.key]);
    st.placed = {
      no: 'GM-' + (1000 + Math.floor(Math.random() * 9000)),
      step: 0, total: priceOf(current),
      summary: `${st.qty} × ${bits.join(', ')}`,
    };
    updateSlip();
  };
  $('.advance').onclick = () => { const p = state[current].placed; if (p && p.step < 2) { p.step++; drawTracker(); } };
  $('.again').onclick = () => { state[current].placed = null; updateSlip(); };

  /* ---- Quantity and note ------------------------------------------------------------ */
  all('.step').forEach(b => b.onclick = () => {
    const st = state[current];
    st.qty = Math.max(1, Math.min(5, st.qty + +b.dataset.step));
    updateSlip();
  });
  $('.note input').oninput = e => { state[current].note = e.target.value; updateSlip(); };

  /* ---- Copy as message (clipboard with a manual fallback) ---------------------------- */
  async function copy(value, area) {
    const out = $('.status', area);
    try {
      await navigator.clipboard.writeText(value);
      out.textContent = 'Copied. Paste it into a chat to try it.';
    } catch {
      // Clipboard blocked (e.g. file:// or permissions): show a selectable box instead.
      let ta = $('.manual', area);
      if (!ta) { ta = document.createElement('textarea'); ta.className = 'manual'; ta.readOnly = true; ta.setAttribute('aria-label', 'Message to copy'); out.after(ta); }
      ta.value = value; ta.focus(); ta.select();
      out.textContent = 'Select the text below and copy it.';
    }
  }
  $('.copy').onclick = () => {
    const st = state[current];
    copy(SHOPS[current].message(valuesOf(current), st.qty, st.note.trim()), $('.slip-build'));
  };

  /* ---- Shop switching: tabs and painted doors ----------------------------------------- */
  tabs.forEach((b, i) => b.onclick = () => renderShop(i));
  all('.doors button').forEach((b, i) => b.onclick = () => { renderShop(i); go($('#counter')); });

  /* ---- Suggestion form: validates, then pins the note on the page only ---------------- */
  const form = $('#suggest');
  const area = form.elements.idea;
  const status = $('.status', form);
  const count = $('.count', form);
  area.oninput = () => {
    count.textContent = area.value.length + ' / 300';
    status.textContent = '';
  };
  form.onsubmit = e => {
    e.preventDefault();
    const text = area.value.trim();
    if (!text) {
      status.textContent = 'Write a few words first: which shop would you like on the lane?';
      area.focus();
      return;
    }
    $('.chalk blockquote', form).textContent = text;
    $('.chalk', form).hidden = false;
    form.querySelector('button.solid').hidden = true;
    area.hidden = true; count.hidden = true; status.textContent = '';
    $('.chalk .again-note').focus();
  };
  $('.again-note').onclick = () => {
    $('.chalk', form).hidden = true;
    form.querySelector('button.solid').hidden = false;
    area.hidden = false; count.hidden = false; area.value = ''; count.textContent = '0 / 300';
    area.focus();
  };

  /* ---- Gentle parallax on the street painting (skipped for reduced motion) ---------------- */
  const paint = $('.paint'), street = $('.street');
  let frame = 0;
  function parallax() {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      if (less.matches) return;
      const r = street.getBoundingClientRect();
      const p = (r.top + r.height / 2 - innerHeight / 2) / innerHeight; // -1..1 around centre
      paint.style.setProperty('--dy', Math.max(-3, Math.min(3, p * 3)) + '%');
    });
  }
  addEventListener('scroll', parallax, { passive: true });
  addEventListener('resize', parallax);

  /* ---- Boot ---------------------------------------------------------------------------------- */
  renderHours();
  renderShop(0);
  // Carry the selected item into the shop's live order pad.
  const drawings=[
    '<ellipse cx="150" cy="220" rx="115" ry="25" fill="#fff6d8"/><path d="M54 120v72a96 30 0 0 0 192 0v-72" fill="#ea8f30"/><path d="M54 156v13a96 30 0 0 0 192 0v-13a96 30 0 0 1-192 0" fill="#fff1c5"/><ellipse cx="150" cy="120" rx="96" ry="32" fill="#fff5d0"/><ellipse cx="150" cy="120" rx="79" ry="24" fill="#f3a823"/><path d="M115 115q23-38 70 0q-37 30-70 0" fill="#ffce44"/><circle cx="150" cy="99" r="15" fill="#be392b"/><path d="M150 87q5-26 27-23" fill="none"/>',
    '<g fill="none" stroke-width="9"><circle cx="77" cy="181" r="51"/><circle cx="226" cy="181" r="51"/><path d="M77 181l54-70h64l-51 70zm67 0-25-94m107 94-43-107h31" stroke="#be392b"/><path d="M100 85h40"/></g><circle cx="144" cy="181" r="10" fill="#fffef2"/>',
    '<g fill="#23835b"><path d="M138 182Q79 157 78 58Q137 96 138 182M150 178Q119 91 155 24Q184 94 150 178M160 182Q177 78 229 68Q228 146 160 182"/><path d="M146 180Q65 177 51 116Q124 130 146 180M152 183Q179 138 233 130Q208 182 152 183" fill="#80a234"/></g><path d="M89 170h122l-19 84h-86z" fill="#c4472c"/><rect x="80" y="168" width="140" height="25" rx="5" fill="#f88955"/>'
  ]
  collection([
    ['mango','Alphonso cake','Mango slices folded into a light vanilla sponge with fresh cream. The small cake serves four to six.','Pick a serving size, a message and a collection day.'],
    ['cycle','Brake tune-up','A check of both levers, cable tension and brake alignment at Kaka Cycle Works.','Choose a bicycle and drop-off slot. Parts are quoted separately.'],
    ['snake','Snake plant','Upright green leaves for a shelf or a shaded corner. A plain nursery pot is included.','Compare pots, check the light at home and choose collection or lane delivery.']
  ].map(([slug,name,description,detail],i)=>({
    slug,name,description,detail,i,target:'#counter',unit:['for 4–6','per cycle','with pot'][i],
    price:SHOPS[i].groups[0].options[1][1],action:['Personalise cake','Plan repair','Choose a pot'][i],
    art:`<svg viewBox="0 0 300 300" aria-hidden="true" style="background:${['#ffc346','#f4a688','#d7e6a7'][i]}"><g stroke="#103f36" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">${drawings[i]}</g></svg>`
  })),({i})=>{
    state[i].pick=SHOPS[i].groups.map(g=>g.pick)
    state[i].pick[0]=1
    if(i===2)state[i].pick[1]=0
    state[i].placed=null
    state[i].qty=1
    renderShop(i)
  })
  parallax();
})();
