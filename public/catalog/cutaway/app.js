/* ==========================================================================
   Form & Field (demo) — behaviour
   1. The sign on the model follows the name typed in the hero.
   2. The model's floors separate with scroll or a button, and one floor can
      be focused.
   3. The space brief turns a few choices into floor areas, an indicative
      budget and a timeline using the simple formula in BRIEF_TYPES.
   Nothing is sent or stored; "Save as .txt" is a local download.
   ========================================================================== */
(() => {
  'use strict';

  const $ = (s, root = document) => root.querySelector(s);
  const all = (s, root = document) => Array.from(root.querySelectorAll(s));
  const less = matchMedia('(prefers-reduced-motion: reduce)');
  const site = $('.site');

  /* ---- Anchor scrolling (offsets the sticky demo bar) -------------------- */
  function go(el) {
    const offset = ($('.demo-bar').offsetHeight || 0) + 4;
    scrollTo({ top: el.getBoundingClientRect().top + scrollY - offset, behavior: less.matches ? 'auto' : 'smooth' });
    el.tabIndex = -1;
    el.focus({ preventScroll: true });
  }
  all('[data-go]').forEach(b => b.onclick = () => go($('#' + b.dataset.go)));

  const select = (list, i) => list.forEach((b, j) => b.setAttribute('aria-pressed', j === i));

  /* ======================================================================
     1. The sign on the model
     ====================================================================== */
  const input = $('#signage');
  const company = () => input.value.trim() || 'Corner Café';
  function fitSign() {
    const sign = $('.sign');
    sign.textContent = company();
    sign.setAttribute('font-size', 19);
    const measured = sign.getComputedTextLength();
    if (measured > 295) sign.setAttribute('font-size', 19 * 295 / measured); // shrink long names to fit the fascia
  }

  /* ======================================================================
     2. Floors: scroll-linked separation, button toggle and floor focus
     ====================================================================== */
  const explode = $('.explode');
  const house = $('.house');
  const note = $('.floor-note');
  const floorButtons = all('.floors button');
  const FLOOR_TEXT = {
    lower: 'Ground floor: the shopfront, counter and seating. Everything a visitor sees first, with the awning and glass to the street.',
    upper: 'Upper floor: the working studio, with long desks, shelves and north light. Quiet, and away from the street.',
  };
  let expanded = null, scrollValue = 0, focused = null;

  function spread() {
    const v = expanded === null ? scrollValue : +expanded;
    house.style.setProperty('--spread', v);
    explode.setAttribute('aria-pressed', v > .5);
    $('span', explode).textContent = v > .5 ? 'Join floors' : 'Separate floors';
  }
  explode.onclick = () => {
    expanded = explode.getAttribute('aria-pressed') !== 'true';
    spread();
  };
  floorButtons.forEach(b => b.onclick = () => {
    const same = focused === b.dataset.floor;
    focused = same ? null : b.dataset.floor;
    floorButtons.forEach(x => x.setAttribute('aria-pressed', x.dataset.floor === focused));
    if (focused) house.dataset.focus = focused; else delete house.dataset.focus;
    note.textContent = focused ? FLOOR_TEXT[focused] : '';
    if (focused) { expanded = true; spread(); } // pull the floors apart so the chosen one is easy to see
  });

  const scene = $('.scene');
  let frame = 0;
  function onScroll() {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      const y = -site.getBoundingClientRect().top; // how far the page has scrolled into the site
      scrollValue = less.matches ? 0 : Math.min(1, Math.max(0, (y - scene.offsetTop * .6) / (scene.offsetHeight * .48)));
      spread();
    });
  }
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);

  /* ======================================================================
     3. Space brief
     rate: indicative ₹ per sq ft (low, high) for fit-out and building work.
     split: default share of the area that is open to the public (ground floor).
     ====================================================================== */
  const BRIEF_TYPES = [
    { name: 'Café', rate: [2800, 4200], split: 70, tip: 'Visitors should reach the counter before the stairs. Seating and the counter belong on the ground floor.' },
    { name: 'Clinic', rate: [3200, 4800], split: 45, tip: 'Waiting and reception sit downstairs; consulting rooms need quiet, so they go up or to the back.' },
    { name: 'Boutique', rate: [2600, 3800], split: 60, tip: 'Put the best stock where the street can see it. Storage and the fitting room can live upstairs.' },
    { name: 'Home studio', rate: [2200, 3400], split: 35, tip: 'Keep the working floor separate from the living floor, with a door that closes at six.' },
  ];
  const PRIORITIES = ['Daylight', 'Acoustics', 'Storage', 'Step-free access', 'Planting'];
  const typeButtons = all('.revisions button');
  const prioButtons = all('.priorities button');
  const area = $('#area'), split = $('#split');
  let type = 0, approved = false;
  const priorities = new Set();

  /* Indian number style: lakh and crore, rounded to the nearest ₹50,000. */
  function inr(n) {
    n = Math.round(n / 50000) * 50000;
    return n >= 1e7 ? '₹' + (n / 1e7).toFixed(2) + ' crore' : '₹' + (n / 1e5).toFixed(1).replace('.0', '') + ' lakh';
  }

  function brief() {
    const t = BRIEF_TYPES[type], m2 = +area.value, share = +split.value;
    const sqft = m2 * 10.764;
    const bump = 1 + priorities.size * .04; // each priority adds about 4%
    const low = sqft * t.rate[0] * bump, high = sqft * t.rate[1] * bump;
    const weeks = Math.round(8 + m2 / 10 + priorities.size * .5);
    const ground = Math.round(m2 * share / 100);
    return { t, m2, share, low, high, weeks, ground, upper: m2 - ground };
  }

  const functions = [
    ['Dining','Counter','Kitchen','Pantry'],
    ['Reception','Waiting','Consulting','Office'],
    ['Display','Checkout','Fitting','Stock'],
    ['Workspace','Lobby','Living','Storage']
  ];
  const rooms = $('#rooms');
  let pinned;
  function layout(b) {
    return [b.ground,b.upper].map((size,i)=>{
      const main = Math.round(size * Number(rooms.value)/100);
      return [[functions[type][2*i],main],[functions[type][2*i+1],size-main]];
    });
  }
  function drawRooms(b) {
    $('.ratio').textContent=rooms.value+'%';
    $('.drawings').innerHTML=layout(b).map((pair,i)=>`
      <div class="drawing"><strong>${i?'Upper':'Ground'} floor · ${b.t.name}</strong>
        <div class="footprint" style="grid-template-columns:${rooms.value}fr ${100-rooms.value}fr">
          ${pair.map(([room,area])=>`<div><b>${room}</b>${area} m²</div>`).join('')}
        </div></div>`).join('');
    if(!pinned)return;
    const delta=b.ground-pinned.b.ground;
    const duration=b.weeks-pinned.b.weeks;
    const main=Number(rooms.value)-Number(pinned.ratio);
    const change=n=>n>0?'+'+n:String(n);
    $('.difference').textContent=`Pinned · ${pinned.b.t.name}, ${pinned.b.m2} m², ${pinned.ratio}% main rooms. Current change · ${change(main)} percentage points for main rooms, ${change(delta)} m² downstairs, ${change(duration)} weeks. Previous budget ${inr(pinned.b.low)} to ${inr(pinned.b.high)}.`;
  }
  $('.pin-plan').onclick=()=>{
    pinned={b:brief(),type,ratio:rooms.value,priorities:[...priorities]};
    $('.restore').disabled=false;
    $('.pin-plan').textContent='Replace draft';
    drawRooms(pinned.b);
  };
  $('.restore').onclick=()=>{
    type=pinned.type;
    area.value=pinned.b.m2;
    split.value=pinned.b.share;
    rooms.value=pinned.ratio;
    priorities.clear();
    pinned.priorities.forEach(p=>priorities.add(p));
    reopen();
  };
  rooms.oninput=()=>reopen();
  function update() {
    const b = brief();
    drawRooms(b);
    $('.sampleName').textContent = company();
    $('.mockAction').textContent = `${b.t.name}, ${b.m2} m²`;
    select(typeButtons, type);
    prioButtons.forEach((p, i) => p.setAttribute('aria-pressed', priorities.has(PRIORITIES[i])));
    $('.area-out').textContent = `${b.m2} m² (${Math.round(b.m2 * 10.764)} sq ft)`;
    $('.split-out').textContent = `${b.share}% ground floor`;
    area.setAttribute('aria-valuetext', `${b.m2} square metres`);
    // Slabs: grow in proportion to the split (minimum height keeps the text readable)
    const stack = $('.stack');
    stack.style.gridTemplateRows = `minmax(2.4em,${100 - b.share}fr) minmax(2.4em,${b.share}fr)`;
    stack.style.height = '11em';
    stack.classList.toggle('approved', approved);
    $('.slab.up span').textContent = `Upper floor, private: ${b.upper} m²`;
    $('.slab.down span').textContent = `Ground floor, public: ${b.ground} m²`;
    $('.budget').textContent = `${inr(b.low)} to ${inr(b.high)}`;
    $('.weeks').textContent = `${b.weeks} to ${b.weeks + 4} weeks`;

    // Advice that reacts to the choices
    const tips = [b.t.tip];
    if (priorities.has('Step-free access') && b.share < 40) tips.push('Step-free access works best with the public rooms on the ground floor, so consider a larger public share or a lift.');
    if (priorities.has('Acoustics') && b.share > 60) tips.push('With so much open to the public, a small acoustic buffer upstairs will keep the quiet floor quiet.');
    if (b.t.name === 'Clinic' && b.share > 65) tips.push('Clinics need private rooms. A public share this high leaves little space for them.');
    if (b.m2 < 60) tips.push('Under 60 m² the two floors will be compact. Expect built-in storage rather than loose furniture.');
    $('.result').textContent = approved ? 'Brief approved in this demo. Change anything to reopen it.' : tips.join(' ');
    $('.signoff').textContent = approved ? 'Approved ✓' : 'Approve this brief';
    $('.signoff').disabled = approved;
  }
  // A revised brief supersedes any previously copied draft.
  const reopen = () => {
    approved = false;
    status.textContent = '';
    $('.manual', form)?.remove();
    update();
  };

  typeButtons.forEach((btn, i) => btn.onclick = () => {
    type = i;
    split.value = BRIEF_TYPES[i].split; // each type starts from a sensible split
    reopen();
  });
  prioButtons.forEach((btn, i) => btn.onclick = () => {
    const p = PRIORITIES[i];
    priorities.has(p) ? priorities.delete(p) : priorities.add(p);
    reopen();
  });
  area.oninput = split.oninput = reopen;
  $('.signoff').onclick = () => { approved = true; update(); };
  input.oninput = () => { fitSign(); reopen(); };

  /* ======================================================================
     4. Enquiry form: copy or download the brief text
     ====================================================================== */
  const form = $('#outline');
  const status = $('.status', form);
  function briefText() {
    const b = brief();
    return [
      'Form & Field, space brief (demo)',
      `Project: ${company()}`,
      `Type: ${b.t.name}, ${b.m2} m² (${Math.round(b.m2 * 10.764)} sq ft)`,
      `Floors: ground ${b.ground} m² public, upper ${b.upper} m² private`,
      ...layout(b).map(pair=>pair.map(([room,size])=>room+' '+size+' m²').join(', ')),
      `Priorities: ${priorities.size ? [...priorities].join(', ') : 'none chosen yet'}`,
      `Indicative budget: ${inr(b.low)} to ${inr(b.high)}; ${b.weeks} to ${b.weeks + 4} weeks`,
      '',
      'About the space today:',
      form.elements.idea.value.trim(),
      '',
      'Sample design brief. Nothing has been quoted.',
    ].join('\n');
  }
  function needText() {
    if (form.elements.idea.value.trim()) return true;
    status.textContent = 'Add a few words about the space first. What is it, and what is not working?';
    form.elements.idea.focus();
    return false;
  }
  async function copy(value) {
    try {
      await navigator.clipboard.writeText(value);
      status.textContent = 'Copied. Paste it into an email or message.';
    } catch {
      // Clipboard blocked: offer a selectable box instead.
      let ta = $('.manual', form);
      if (!ta) { ta = document.createElement('textarea'); ta.className = 'manual'; ta.readOnly = true; ta.setAttribute('aria-label', 'Brief text to copy'); status.after(ta); }
      ta.value = value; ta.focus(); ta.select();
      status.textContent = 'Select the text below and copy it.';
    }
  }
  form.onsubmit = e => { e.preventDefault(); if (needText()) copy(briefText()); };
  $('.download', form).onclick = () => {
    if (!needText()) return;
    const url = URL.createObjectURL(new Blob([briefText()], { type: 'text/plain;charset=utf-8' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: 'form-and-field-brief.txt' });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 3000);
    status.textContent = 'Saved to your downloads as a text file.';
  };
  form.oninput = () => { status.textContent = ''; $('.manual', form)?.remove(); };

  /* ---- Boot ------------------------------------------------------------------ */
  split.value = BRIEF_TYPES[0].split;
  fitSign();
  document.fonts.ready.then(fitSign); // re-measure once the serif has loaded
  update();
  onScroll();
})();
