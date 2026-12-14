/* ==========================================================================
   Night Shift (demo) — behaviour
   Three small features: the route scrubber, the pace/pass builder and the
   note form. All state lives in memory; nothing is sent or stored.
   ========================================================================== */
(() => {
  'use strict';

  const $ = (s, root = document) => root.querySelector(s);
  const all = (s, root = document) => Array.from(root.querySelectorAll(s));
  const less = matchMedia('(prefers-reduced-motion: reduce)');

  /* ---- Anchor scrolling (offsets the sticky demo bar) --------------------- */
  function go(el) {
    const offset = ($('.demo-bar').offsetHeight || 0) + 4;
    scrollTo({ top: el.getBoundingClientRect().top + scrollY - offset, behavior: less.matches ? 'auto' : 'smooth' });
    el.tabIndex = -1;
    el.focus({ preventScroll: true });
  }
  all('[data-go]').forEach(b => b.onclick = () => go($('#' + b.dataset.go)));

  /* ======================================================================
     1. Route scrubber
     The slider value is distance in hundredths of a kilometre (0–500).
     The runner dot sits at the same fraction along the SVG path.
     ====================================================================== */
  const STOPS = [
    { km: 0, name: 'Bandra Fort entrance', text: 'Everyone gathers by the gate at 6:45 pm. Leaders hand out pace flags and clip-on lights.' },
    { km: 1.2, name: 'Bandstand promenade', text: 'A wide, well-lit stretch beside the sea. Good place to settle into your rhythm.' },
    { km: 2.5, name: 'Carter Road turnaround', text: 'Water point and a two-minute regroup. The walk crew can cut back along the road from here.' },
    { km: 3.8, name: 'The steps below Mount Mary', text: 'A short rise with uneven paving. Leaders call out cyclists and cars as you pass.' },
    { km: 5, name: 'Back at the fort', text: 'Finish together. Chai is on the steps and the slowest runner always gets the loudest cheer.' },
  ];
  const slider = $('.compare input');
  const loop = $('.loop-done');
  const runnerDot = $('.runner');
  const total = loop.getTotalLength();
  slider.step = 5; // 50 m steps, so arrow keys feel sensible

  // Stop markers on the map, placed along the actual path
  const stopsGroup = $('.stops');
  const markers = STOPS.map(s => {
    const p = loop.getPointAtLength(total * s.km / 5);
    const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    c.setAttribute('cx', p.x); c.setAttribute('cy', p.y); c.setAttribute('r', 7);
    stopsGroup.append(c);
    return c;
  });

  function setRoute(value) {
    const km = value / 100;
    slider.value = value;
    // Progress line and runner dot
    loop.style.strokeDasharray = (km / 5 * 100) + ' 100';
    const pt = loop.getPointAtLength(total * km / 5);
    runnerDot.setAttribute('cx', pt.x); runnerDot.setAttribute('cy', pt.y);
    // Which stop are we at / heading to?
    let idx = 0;
    STOPS.forEach((s, i) => { if (km >= s.km - 0.001) idx = i; });
    markers.forEach((c, i) => { c.setAttribute('class', i === idx ? 'here' : i < idx ? 'passed' : ''); });
    const stop = STOPS[idx], next = STOPS[idx + 1];
    const away = next ? ((next.km - km) * 1000) : 0;
    $('.km').textContent = km.toFixed(1) + ' km';
    $('.place').textContent = stop.name;
    $('.detail').textContent = stop.text + (next ? ` Next: ${next.name}, ${away >= 1000 ? (away / 1000).toFixed(1) + ' km' : Math.round(away / 10) * 10 + ' m'} ahead.` : '');
    slider.setAttribute('aria-valuetext', `${km.toFixed(1)} kilometres. ${stop.name}`);
    $('.prev').disabled = km <= 0;
    $('.next').disabled = km >= 5;
    $('.side-chip').hidden = km > 0.4;
    $('.side-chip.right').hidden = km < 4.6;
  }
  slider.oninput = () => setRoute(+slider.value);
  $('.prev').onclick = () => {
    const km = slider.value / 100;
    const prev = [...STOPS].reverse().find(s => s.km < km - 0.001);
    if (prev) setRoute(prev.km * 100);
  };
  $('.next').onclick = () => {
    const km = slider.value / 100;
    const next = STOPS.find(s => s.km > km + 0.001);
    if (next) setRoute(next.km * 100);
  };
  setRoute(0);

  /* ======================================================================
     2. Pace group and sample pass
     Groups are chosen from a 5 km time. `left` is how many places remain
     for this Friday (invented); the fastest group is full to show the
     waitlist state.
     ====================================================================== */
  const GROUPS = [
    { max: 30, name: 'Tempo crew', left: 0, flag: 'aqua', text: 'A sustained run for regular runners. Leaders hold an even pace and call out each kilometre.' },
    { max: 50, name: 'Social jog', left: 4, flag: 'white', text: 'A conversational pace with short walking breaks. Nobody is dropped; the group regroups at the turnaround.' },
    { max: 99, name: 'Walk crew', left: 9, flag: 'orange', text: 'An easy walk with time to regroup at the halfway point. Jog a few stretches if you feel like it.' },
  ];
  const time = $('#time');
  const presets = all('.pace button');
  const nameInput = $('.runner-name input');
  const bookBtn = $('.book');
  const pass = $('.pass');

  const mmss = minutesPerKm => {
    const m = Math.floor(minutesPerKm), s = Math.round((minutesPerKm - m) * 60);
    return `${m}:${String(s).padStart(2, '0')}`;
  };
  const groupFor = t => GROUPS.find(g => t <= g.max);

  /* The next Friday run, worked out in Indian Standard Time. */
  function nextFriday() {
    const f = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', year: 'numeric', month: 'numeric', day: 'numeric', weekday: 'short', hour: 'numeric', hour12: false }).formatToParts(new Date());
    const get = t => +f.find(p => p.type === t).value;
    const wd = f.find(p => p.type === 'weekday').value;
    const dow = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(wd);
    let add = (5 - dow + 7) % 7;
    if (add === 0 && get('hour') >= 20) add = 7; // tonight's run is over
    const d = new Date(Date.UTC(get('year'), get('month') - 1, get('day') + add));
    return d;
  }
  const friday = nextFriday();
  const fridayText = friday.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
  $('.run-date').textContent = fridayText.replace(/^Friday, /, 'Fri ') + ', 7 pm';

  function renderPace() {
    const t = +time.value, g = groupFor(t);
    $('.time-out').textContent = `${t} min, about ${mmss(t / 5)} per km`;
    time.setAttribute('aria-valuetext', `${t} minutes for 5 kilometres`);
    presets.forEach(b => b.setAttribute('aria-pressed', +b.dataset.time === t));
    $('.group').textContent = g.name;
    $('.desc').textContent = g.text;
    const spots = $('.spots');
    spots.classList.toggle('full', g.left === 0);
    spots.textContent = g.left === 0
      ? `${g.name} is full this Friday. You can preview a waitlist pass instead.`
      : `${g.left} ${g.left === 1 ? 'place' : 'places'} left this Friday.`;
    bookBtn.firstChild.textContent = g.left === 0 ? 'Preview waitlist pass ' : 'Preview my pass ';
    closePass();
  }
  function closePass() {
    pass.hidden = true;
    bookBtn.setAttribute('aria-expanded', 'false');
    bookBtn.hidden = false;
  }
  time.oninput = renderPace;
  presets.forEach(b => b.onclick = () => { time.value = b.dataset.time; renderPace(); });
  nameInput.oninput = () => { if (!pass.hidden) drawPass(); };

  // Distribute seconds across five kilometres without changing the target total.
  function splits() {
    const target = Number(time.value) * 60;
    const slope = Number($('#strategy').value);
    const grid = $('.split-board');
    grid.replaceChildren();
    let elapsed = 0;
    const clock = seconds => Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
    for (let i=0;i<5;i++) {
      const seconds = target/5 + slope * (2-i)*12;
      elapsed += seconds;
      const part=document.createElement('div');
      part.style.setProperty('--distance', (i+1)*20+'%');
      part.innerHTML = `<span>${i+1} km</span><b>${clock(seconds)} / km</b><span>${clock(elapsed)}</span>`;
      grid.append(part);
    }
    const finish=19*60+Number(time.value);
    $('.finish').textContent='Target finish · '+ Math.floor(finish/60)+':'+String(finish%60).padStart(2,'0')+' IST';
    const actual=$('#actual');
    const delta=Math.round(+actual.value*60-target);
    $('.comparison').textContent=!actual.value?'':!actual.checkValidity()?'Enter 1–180 minutes.':delta===0?'Right on target.':clock(Math.abs(delta))+(delta>0?' behind target.':' ahead of target.');
  }
  $('#strategy').onchange=$('#actual').oninput=splits;
  function drawPass() {
    splits();
    const g = groupFor(+time.value);
    const who = nameInput.value.trim() || 'Runner';
    const full = g.left === 0;
    pass.classList.toggle('waitlist', full);
    $('.pass-line').textContent = full
      ? `${who}, you are 3rd on the ${g.name} waitlist for ${fridayText}.`
      : `${who}, you are in the ${g.name} (${g.flag} flag) for ${fridayText}, 7 pm.`;
    $('.pass-meet').textContent = full
      ? 'Come to the fort by 6:45 pm anyway. Leaders release unclaimed places at 6:55 pm in waitlist order.'
      : 'Meet at the Bandra Fort entrance by 6:45 pm. Look for the leader holding your pace flag.';
  }
  bookBtn.onclick = () => {
    drawPass();
    pass.hidden = false;
    bookBtn.setAttribute('aria-expanded', 'true');
    bookBtn.hidden = true;
    pass.scrollIntoView({ block: 'nearest', behavior: less.matches ? 'auto' : 'smooth' });
  };

  /* Calendar file built in the browser: a local download, nothing uploaded. */
  $('.ics').onclick = () => {
    const g = groupFor(+time.value);
    const ymd = friday.toISOString().slice(0, 10).replace(/-/g, '');
    const ics = [
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Night Shift demo//EN', 'BEGIN:VEVENT',
      `UID:night-shift-demo-${ymd}@example.invalid`,
      `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}`,
      `DTSTART:${ymd}T133000Z`, `DTEND:${ymd}T150000Z`, // 7:00 to 8:30 pm IST
      `SUMMARY:Night Shift Friday run (${g.name}${g.left === 0 ? ', waitlist' : ''})`,
      'LOCATION:Bandra Fort entrance\\, Mumbai',
      'DESCRIPTION:Meet at 6:45 pm. '+time.value+' min. '+$('#strategy').selectedOptions[0].textContent+'.',
      'END:VEVENT', 'END:VCALENDAR',
    ].join('\r\n');
    const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: 'night-shift-friday.ics' });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  renderPace();

  /* ======================================================================
     3. Note form: validates, then shows the note on the page only
     ====================================================================== */
  const form = $('#brief');
  const area = form.elements.idea;
  const status = $('.status', form);
  area.oninput = () => { status.textContent = ''; };
  form.onsubmit = e => {
    e.preventDefault();
    const text = area.value.trim();
    if (!text) {
      status.textContent = 'Add a line first. Even "no injuries, just nervous" helps the leaders.';
      area.focus();
      return;
    }
    $('.sent blockquote', form).textContent = text;
    $('.sent', form).hidden = false;
    area.hidden = true; $('label[for=idea]', form).hidden = true;
    $('.action', form).hidden = true; status.textContent = '';
    $('.again-note', form).focus();
  };
  $('.again-note').onclick = () => {
    $('.sent', form).hidden = true;
    area.hidden = false; $('label[for=idea]', form).hidden = false;
    $('.action', form).hidden = false;
    area.focus();
  };

  /* ======================================================================
     4. Hero motion: slow zoom on the photo and the second line "runs"
     ====================================================================== */
  const lead = $('.lead'), race = $('.race'), h1 = $('h1');
  let frame = 0;
  function onScroll() {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      if (less.matches) return;
      const p = Math.min(1, Math.max(0, scrollY / lead.offsetHeight));
      race.style.setProperty('--zoom', 1 + .14 * p);
      h1.style.setProperty('--run', 15 * p + 'cqw');
    });
  }
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();
})();
