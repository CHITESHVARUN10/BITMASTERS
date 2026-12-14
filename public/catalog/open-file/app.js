/* ==========================================================================
   Paper Trail (demo) — behaviour
   The folder on the desk is a three-sheet form. Every choice redraws the
   itinerary page below it. All data below is invented sample content, and
   nothing is sent or stored; "Save as .txt" is a local download.
   ========================================================================== */
(() => {
  'use strict';

  const $ = (s, root = document) => root.querySelector(s);
  const all = (s, root = document) => Array.from(root.querySelectorAll(s));
  const less = matchMedia('(prefers-reduced-motion: reduce)');
  const rupees = n => '₹' + n.toLocaleString('en-IN');

  /* ---- Anchor scrolling (offsets the sticky demo bar) ------------------- */
  function go(el) {
    const offset = ($('.demo-bar').offsetHeight || 0) + 8;
    scrollTo({ top: el.getBoundingClientRect().top + scrollY - offset, behavior: less.matches ? 'auto' : 'smooth' });
    el.tabIndex = -1;
    el.focus({ preventScroll: true });
  }
  all('[data-go]').forEach(b => b.onclick = () => go($('#' + b.dataset.go)));

  /* ---- Destination data -------------------------------------------------
     base: rough ₹ per person per day for a homestay-level trip.
     beats: one entry per full day. Pace decides how many of am/pm/eve show. */
  const DESTINATIONS = {
    kerala: {
      name: 'Kerala backwaters', base: 5500,
      season: 'Best from November to February. The monsoon (June to August) is green and quiet, with fewer boats.',
      depart: 'Transfer to Kochi airport or Ernakulam station.',
      beats: [
        { t: 'Arrive in Kochi', am: 'Land in Kochi and drive to Fort Kochi (about 45 minutes).', pm: 'Walk past the Chinese fishing nets and the spice lanes of Jew Town.', eve: 'Dinner of karimeen pollichathu at a family-run kitchen.' },
        { t: 'Kumarakom', am: 'Drive south to Kumarakom through rubber and paddy country.', pm: 'Paddle a canoe through the narrow canals at the lake edge.', eve: 'Watch the sunset from the jetty with tea and banana fritters.' },
        { t: 'Houseboat day', am: 'Board a private kettuvallam houseboat on Vembanad Lake.', pm: 'Drift past fishing villages while the cook makes lunch on board.', eve: 'Moor beside the paddy fields for supper under lamplight.' },
        { t: 'Alleppey back lanes', am: 'Cycle the village roads between the canals.', pm: 'Visit a coir workshop and watch rope being spun by hand.', eve: 'Free evening in the cafés along the canal.' },
        { t: 'Up to Munnar', am: 'Drive three hours up through the Western Ghats.', pm: 'Walk through a tea estate and taste in the factory.', eve: 'Warm dinner and a blanket by the window.' },
        { t: 'Munnar valleys', am: 'Early start for the mist at Top Station.', pm: 'Spice-garden lunch and an easy walk by Mattupetty Dam.', eve: 'A long last dinner, and your hand-drawn map of everything you saw.' },
      ],
    },
    spiti: {
      name: 'Spiti Valley', base: 6500, minDays: 5,
      season: 'Best from May to October. Chandratal usually opens in June. Spiti sits above 3,500 m, so we suggest at least five days and a slower pace.',
      depart: 'Drive to Manali or back towards Shimla, depending on the road.',
      beats: [
        { t: 'Arrive in Kaza', am: 'Start early from Reckong Peo and follow the Spiti river up to Kaza.', pm: 'Check in and rest; the altitude is about 3,800 m.', eve: 'Gentle walk through town, then thukpa for dinner.' },
        { t: 'Acclimatise', am: 'Butter tea and a slow start in the old market.', pm: 'Visit Key Monastery in time for the prayer hour.', eve: 'Early dinner and stargazing from the guesthouse roof.' },
        { t: 'Langza and Hikkim', am: 'Drive to Langza for the Buddha statue and the fossil fields.', pm: 'Post a card at Hikkim, a famously high post office.', eve: 'Supper by the stove at a homestay in Komic.' },
        { t: 'Pin Valley', am: 'Drive into Pin Valley National Park, where ibex are sometimes seen.', pm: 'Walk to Mud village and visit the small gompa.', eve: 'Back in Kaza for dal and local barley bread.' },
        { t: 'Dhankar and Tabo', am: 'Climb to Dhankar monastery above the river junction.', pm: 'Visit the old painted caves at Tabo.', eve: 'Prayers at Tabo monastery as the lamps are lit.' },
        { t: 'Chandratal', am: 'Drive towards Chandratal, weather and road permitting.', pm: 'Walk to the lake and sit while the colour changes.', eve: 'Camp near the lake with a bonfire. Nights get very cold.' },
      ],
    },
    hampi: {
      name: 'Hampi and Badami', base: 4500,
      season: 'Best from October to February. April and May are very hot, so mornings and evenings do the work.',
      depart: 'Transfer to Hubballi airport or Hospet station.',
      beats: [
        { t: 'Arrive at Hospet', am: 'Land at Hubballi or step off the overnight train at Hospet.', pm: 'Check in across the river at Virupapura Gaddi.', eve: 'Dinner on a rooftop while the boulders turn pink.' },
        { t: 'Hampi royal centre', am: 'Cycle to the Vittala temple and its stone chariot at opening time.', pm: 'Rest through the heat, then see the Lotus Mahal and elephant stables.', eve: 'Watch the sunset from Matanga Hill.' },
        { t: 'Across the river', am: 'Cross the Tungabhadra by coracle.', pm: 'Climb Anjaneya Hill for the view over the valley.', eve: 'Chai and a picnic by the water.' },
        { t: 'Anegundi villages', am: 'Ride through banana plantations to the Anegundi craft cooperative.', pm: 'Swim at Sanapur lake if the water is calm.', eve: 'Slow dinner at a village guesthouse.' },
        { t: 'Badami', am: 'Drive two and a half hours to Badami and its red sandstone cliffs.', pm: 'Climb to the rock-cut cave temples above Agastya Lake.', eve: 'Walk the lakeside steps as the cliffs glow.' },
        { t: 'Aihole and Pattadakal', am: 'See the early temple experiments at Aihole.', pm: 'Visit the Pattadakal temples when the light softens.', eve: 'Last supper of jowar rotis and ennegayi.' },
      ],
    },
    meghalaya: {
      name: 'Meghalaya', base: 5000,
      season: 'Best from October to May. June to September brings very heavy rain and some closed trails.',
      depart: 'Transfer to Guwahati airport (about three hours, so leave early).',
      beats: [
        { t: 'Land in Shillong', am: 'Fly into Guwahati and drive three hours up to Shillong.', pm: 'Check in and have a jadoh lunch near Police Bazar.', eve: 'Live music at a café; there is a guitar on every corner.' },
        { t: 'Cherrapunji', am: 'Drive south to the waterfalls near Sohra.', pm: 'Visit the Mawsmai caves and Nohkalikai Falls.', eve: 'Watch clouds fill the valley from your stay in Sohra.' },
        { t: 'Living root bridges', am: 'Walk the stone steps down to the double-decker root bridge at Nongriat.', pm: 'Swim in the rainbow pools.', eve: 'Rest at a village homestay with no road access.' },
        { t: 'Mawlynnong', am: 'Climb back out slowly with breakfast at the top.', pm: 'Drive to Mawlynnong and walk the Sky View platform in the trees.', eve: 'Dinner in the village.' },
        { t: 'Dawki', am: 'Drive to Dawki and the glassy Umngot river.', pm: 'Take a wooden boat along the clear stretch near the border.', eve: 'Back to Shillong for hot momos.' },
        { t: 'Shillong slow day', am: 'Visit the museum of Northeast India cultures.', pm: 'Browse Iewduh market and watch the weavers.', eve: 'Final dinner with a view over Ward\'s Lake.' },
      ],
    },
  };

  const EXTRAS = {
    cooking: { label: 'Cooking class with a local family', price: 1200, per: 'person', day: 2 },
    sunrise: { label: 'Sunrise walk with a local guide', price: 800, per: 'person', day: 3 },
    craft: { label: 'Craft workshop with an artisan', price: 1500, per: 'person', day: 4 },
    photo: { label: 'Half day with a photographer-guide', price: 6000, per: 'group', day: 2 },
  };
  const STAY = { homestay: { label: 'Family homestay', mult: .8 }, heritage: { label: 'Heritage hotel', mult: 1.3 }, camp: { label: 'Boutique camp or lodge', mult: 1.1 } };
  const MOVE = { driver: { label: 'Private driver', perDay: 2800 }, train: { label: 'Trains and local transport', perDay: 700 }, self: { label: 'Self-drive', perDay: 1800 } };
  const PACE = { slow: 'Slow, one thing a day', balanced: 'Balanced, morning and afternoon', packed: 'Packed, from sunrise to supper' };

  /* ---- Builder sheets: what the folder shows ---------------------------- */
  const SHEETS = [
    { title: 'Where shall we go?', groups: [
      { key: 'dest', label: 'Destination', type: 'single', options: Object.entries(DESTINATIONS).map(([v, d]) => [v, d.name]) },
      { key: 'days', label: 'How long', type: 'single', options: [[3, '3 days'], [5, '5 days'], [7, '7 days']] },
      { key: 'people', label: 'Travellers', type: 'single', options: [[1, 'Just me'], [2, 'Two of us'], [4, 'Four of us'], [6, 'Six of us']] },
    ] },
    { title: 'How do you travel?', groups: [
      { key: 'pace', label: 'Pace', type: 'single', options: Object.entries(PACE) },
      { key: 'stay', label: 'Where you sleep', type: 'single', options: Object.entries(STAY).map(([v, s]) => [v, s.label]) },
      { key: 'move', label: 'Getting around', type: 'single', options: Object.entries(MOVE).map(([v, m]) => [v, m.label]) },
    ] },
    { title: 'What should we save room for?', groups: [
      { key: 'extras', label: 'Add any of these', type: 'multi', options: Object.entries(EXTRAS).map(([v, e]) => [v, e.label, e.per === 'group' ? rupees(e.price) + ' per group' : rupees(e.price) + ' each']) },
      { key: 'food', label: 'Food', type: 'single', options: [['Eats everything', 'Eats everything'], ['Vegetarian', 'Vegetarian'], ['Jain', 'Jain']] },
    ] },
  ];
  const FORWARD = ['Next: how you travel', 'Next: extras', 'See my itinerary ↓'];

  /* ---- State -------------------------------------------------------------- */
  const pick = { dest: null, days: 5, people: 2, pace: 'balanced', stay: 'homestay', move: 'driver', extras: new Set(), food: 'Eats everything' };
  let page = 0, mounted = false;

  /* ---- Itinerary logic ------------------------------------------------------- */
  // Retain the original route IDs so notes follow an outing when days move.
  let order = [];
  const additions = new Map();
  function resetRoute() {
    order = [];
    additions.clear();
  }
  const starts = $('.first-day');
  starts.onchange = update;
  function dayLabel(i) {
    const day = starts.valueAsDate;
    if (!day) return 'Day ' + (i + 1);
    day.setUTCDate(day.getUTCDate() + i);
    return day.toLocaleDateString('en-IN', {weekday:'short', day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
  }
  function buildPlan() {
    const d = DESTINATIONS[pick.dest];
    const n = pick.days;
    const days = [];
    if (order.length !== n - 1) order = Array.from({length:n-1}, (_, i) => i);
    for (let i = 0; i < n - 1; i++) {
      const id = order[i];
      const b = d.beats[id];
      const lines = [{ text: 'Morning: ' + b.am }];
      if (pick.pace === 'slow') lines.push({ text: 'The rest of the day is yours: a long lunch, a book, a nap.' });
      else {
        lines.push({ text: 'Afternoon: ' + b.pm });
        if (pick.pace === 'packed') lines.push({ text: 'Evening: ' + b.eve });
      }
      days.push({ id, title: dayLabel(i) + " · " + b.t, lines });
    }
    days.push({ title: dayLabel(n-1) + " · Departure", lines: [{ text: 'Slow breakfast, then ' + d.depart.charAt(0).toLowerCase() + d.depart.slice(1) }], depart: true });
    // Slot each chosen extra into its preferred day (never the departure day).
    pick.extras.forEach(key => {
      const e = EXTRAS[key], idx = Math.min(e.day, n - 1) - 1;
      days[order.indexOf(idx)].lines.push({ text: 'Added: ' + e.label + '.', extra: true });
    });
    // Rough, rounded cost per person (indicative only).
    let total = d.base * STAY[pick.stay].mult * n + MOVE[pick.move].perDay * n / pick.people;
    pick.extras.forEach(key => { const e = EXTRAS[key]; total += e.per === 'group' ? e.price / pick.people : e.price; });
    const perPerson = Math.round(total / 500) * 500;
    const notes = [];
    if (d.minDays && n < d.minDays) notes.push(`${d.name} sits at altitude. ${n} days is tight, so your planner may suggest adding rest days.`);
    if (pick.dest === 'spiti' && pick.pace === 'packed') notes.push('A packed pace is hard at altitude. A slower pace is kinder.');
    if (pick.move === 'self' && pick.dest === 'spiti') notes.push('Self-drive on Spiti roads needs a high-clearance vehicle and mountain experience.');
    return { d, days, perPerson, notes };
  }

  /* ---- Rendering the folder ----------------------------------------------------- */
  const tabs = all('.tabs button');
  const select = (list, i) => list.forEach((b, j) => b.setAttribute('aria-pressed', j === i));

  function render(i) {
    page = i;
    select(tabs, i);
    const sheet = SHEETS[i];
    $('.serial').textContent = `Sheet ${i + 1} of 3`;
    $('.leaf h2').textContent = sheet.title;
    const box = $('.options');
    box.replaceChildren();
    sheet.groups.forEach(g => {
      const wrap = document.createElement('div');
      wrap.className = 'group';
      wrap.setAttribute('role', 'group');
      wrap.setAttribute('aria-label', g.label);
      const name = document.createElement('span');
      name.className = 'group-name';
      name.textContent = g.label + (g.type === 'multi' ? ' (pick any)' : '');
      wrap.append(name);
      g.options.forEach(([value, label, hint]) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'option';
        b.dataset.value = value;
        b.append(label);
        if (hint) { const s = document.createElement('small'); s.textContent = hint; b.append(s); }
        b.setAttribute('aria-pressed', isPicked(g, value));
        b.onclick = () => {
          choose(g, value);
          all('.option', wrap).forEach(el => el.setAttribute('aria-pressed', isPicked(g, el.dataset.value)));
          update();
          if (g.key === 'dest' || g.key === 'days') showSeason();
        };
        wrap.append(b);
      });
      box.append(wrap);
    });
    $('.backward').hidden = i === 0;
    $('.forward').textContent = FORWARD[i];
    showSeason();
    // A quick "page turn" so the new sheet feels like paper.
    if (!less.matches && mounted) $('.leaf').animate([{ transform: 'translateY(4px) rotate(-4deg)', opacity: .65 }, { transform: 'rotate(-1deg)', opacity: 1 }], { duration: 290, easing: 'ease-out' });
  }
  // Option values are numbers for days/people, strings elsewhere; compare as strings.
  function isPicked(g, value) {
    return g.type === 'multi' ? pick.extras.has(value) : String(pick[g.key]) === String(value);
  }
  function choose(g, value) {
    if (g.type === 'multi') { pick.extras.has(value) ? pick.extras.delete(value) : pick.extras.add(value); return; }
    if (['dest','days'].includes(g.key) && String(value) !== String(pick[g.key])) {
      if (g.key === 'dest') resetRoute();
      else {
        order = order.filter(id=>id<Number(value)-1);
        while(order.length<Number(value)-1)order.push(order.length);
      }
    }
    pick[g.key] = typeof pick[g.key] === 'number' ? Number(value) : value;
  }
  function showSeason() {
    const el = $('.season');
    el.textContent = '';
    if (page !== 0 || !pick.dest) return;
    const d = DESTINATIONS[pick.dest];
    el.textContent = d.season + (d.minDays && pick.days < d.minDays ? ` ${pick.days} days is short for this one.` : '');
  }

  /* ---- Rendering the itinerary page ------------------------------------------------ */
  const empty = $('.empty'), planBox = $('.plan');
  function update() {
    $('.status').textContent = '';
    $('.manual')?.remove();
    if (!pick.dest) {
      empty.hidden = false; planBox.hidden = true;
      $('.date').textContent = 'Not started yet';
      return;
    }
    empty.hidden = true; planBox.hidden = false;
    const { d, days, perPerson, notes } = buildPlan();
    $('.date').textContent = `${d.name}, ${pick.days} days, ${pick.people === 1 ? 'one traveller' : pick.people + ' travellers'}`;
    const cost = $('.cost');
    cost.replaceChildren('About ', Object.assign(document.createElement('b'), { textContent: rupees(perPerson) }), ' per person, flights not included.' + (notes.length ? ' ' + notes.join(' ') : ''));
    const ol = $('.days');
    $('.edit-tip').textContent=order.length>2?'Move the days between arrival and departure, or add a stop. Your edits are included in the download.':'Add a stop to your itinerary. Choose five or seven days to rearrange outings.';
    $('.group-cost').textContent='Group estimate · '+rupees(perPerson*pick.people);
    ol.replaceChildren(...days.map((day,index) => {
      const li = document.createElement('li');
      if (day.depart) li.className = 'depart';
      const strong = document.createElement('strong');
      strong.textContent = day.title;
      li.append(strong, ...day.lines.map(l => {
        const s = document.createElement('span');
        s.textContent = l.text;
        if (l.extra) s.className = 'extra';
        return s;
      }));
      if (!day.depart) {
        const controls=document.createElement('div');
        controls.className='change-day';
        for (const dir of [-1,1]) {
          const button=document.createElement('button');
          button.textContent=dir<0?'↑ Earlier':'↓ Later';
          const to=index+dir;
          button.disabled=index===0||to<1||to>=order.length;
          button.setAttribute('aria-label',day.title+(dir<0?', move earlier':', move later'));
          button.onclick=()=>{
            [order[index],order[to]]=[order[to],order[index]];
            update();
            $('.days').children[to].querySelector('input').focus();
          };
          controls.append(button);
        }
        const note=document.createElement('input');
        note.setAttribute('aria-label','Extra stop for '+day.title);
        note.placeholder='Add a stop or reminder';
        note.maxLength=160;
        note.value=additions.get(day.id)||'';
        note.oninput=()=>{additions.set(day.id,note.value);$('.status').textContent='';$('.manual')?.remove();};
        if (index>0 && order.length>2) li.append(controls);
        li.append(note);
      }
      return li;
    }));
  }

  /* ---- Copy / save --------------------------------------------------------------------- */
  function draft() {
    const { d, days, perPerson, notes } = buildPlan();
    const wishes = $('.wishes textarea').value.trim();
    return [
      `Paper Trail, draft itinerary (demo)`,
      `${d.name}, ${pick.days} days, ${pick.people} traveller${pick.people > 1 ? 's' : ''}`,
      `Pace: ${PACE[pick.pace]}. Stay: ${STAY[pick.stay].label}. Getting around: ${MOVE[pick.move].label}. Food: ${pick.food}.`,
      ...days.map(day => day.title + '\n' + day.lines.map(l => '  - ' + l.text).join('\n') + (additions.get(day.id)?.trim() ? '\n  - '+additions.get(day.id).trim() : '')),
      `Indicative cost: about ${rupees(perPerson)} per person, flights not included.` + (notes.length ? '\n' + notes.join('\n') : ''),
      "Group estimate: "+rupees(perPerson*pick.people),
      wishes ? 'Notes for the planner: ' + wishes : 'Notes for the planner: none yet',
      'Sample draft only. Nothing has been booked or quoted.',
    ].join('\n\n');
  }
  async function copy(value) {
    const out = $('.status');
    try {
      await navigator.clipboard.writeText(value);
      out.textContent = 'Copied. Paste it into a message to a planner or a friend.';
    } catch {
      // Clipboard blocked: show a read-only box the visitor can select instead.
      let ta = $('.manual');
      if (!ta) { ta = document.createElement('textarea'); ta.className = 'manual'; ta.readOnly = true; ta.setAttribute('aria-label', 'Itinerary text to copy'); out.after(ta); }
      ta.value = value; ta.focus(); ta.select();
      out.textContent = 'Select the text below and copy it.';
    }
  }
  $('.plan .take').onclick = () => copy(draft());
  $('.save').onclick = () => {
    const url = URL.createObjectURL(new Blob([draft()], { type: 'text/plain;charset=utf-8' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: 'paper-trail-itinerary.txt' });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 3000);
    $('.status').textContent = 'Saved to your downloads as a text file.';
  };
  $('.clear').onclick = () => {
    Object.assign(pick, { dest: null, days: 5, people: 2, pace: 'balanced', stay: 'homestay', move: 'driver', food: 'Eats everything' });
    resetRoute(); starts.value=''; pick.extras.clear();
    $('.wishes textarea').value = '';
    render(0); update();
    go($('#folder'));
  };
  $('.wishes textarea').oninput = () => { $('.status').textContent = ''; };

  /* ---- Navigation inside the folder ---------------------------------------------------- */
  tabs.forEach((b, i) => b.onclick = () => render(i));
  $('.backward').onclick = () => render(page - 1);
  $('.forward').onclick = () => { if (page === 2) go($('#notes')); else render(page + 1); };

  render(0);
  update();
  mounted = true;
})();
