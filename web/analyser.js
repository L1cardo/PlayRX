// The Analyser page: what else is on the air around an adapter, what it does to the video, and what to change.
// The radio side (src/radio/analyse.cpp) sweeps and names what it hears; read() here turns that into advice.
import {$, $$, esc, get, post, toast, ask, fit, cssVar, every} from './arx.js';

const BANDS = {
  fpv: {name: '5.8 GHz video', lo: 5635, hi: 5965, grid: 'g5', tick: 20},
  '5g': {name: 'All of 5 GHz', lo: 5150, hi: 5990, grid: 'g5', tick: 50},
  '2g': {name: '2.4 GHz', lo: 2400, hi: 2484, grid: 'g24', tick: 10},
};
const inFpv = s => s.hi > 5640 && s.lo < 5960;
const quantile = (a, q) => { const b = a.filter(v => v != null).sort((x, y) => x - y); return b.length ? b[Math.min(b.length - 1, Math.floor(q * b.length))] : null; };
const list = a => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]);
const VIDEO = ['analog', 'hdzero'];

// Pure: what was heard -> what it is, how each channel fares and what to do.
// j: /api/analyser; feeds: [{name, channel, mhz}] in use; channels: [{name, mhz}]; o: {slot: 'feed' | 'pilot', low: the
// quietest noise this adapter has had, gate: antenna 2 may be a gate antenna}
export function read(j, feeds, channels, o = {}) {
  const word = o.slot || 'feed';
  const g5 = j.g5, vid = g5 ? quantile(g5.med.slice(Math.round((5640 - g5.lo) / g5.cell), Math.round((5960 - g5.lo) / g5.cell)), .15) : null,
    noise5 = vid ?? (g5 ? quantile(g5.med, .15) : null),  // of the video band: an adapter's own noise differs by 10 dB from one end of 5 GHz to the other
    noise24 = j.g24 ? quantile(j.g24.med, .15) : null;
  const near = mhz => channels.filter(c => 'RFABEL'.includes(c.name[0]) && Math.abs(c.mhz - mhz) <= 6)
    .sort((a, b) => Math.abs(a.mhz - mhz) - (a.name[0] === 'R') - Math.abs(b.mhz - mhz) + (b.name[0] === 'R'))[0];  // (Raceband when it is as good as level)
  const src = (j.sources || []).filter(s => s.kind !== 'steady' || s.db >= 8).map(  // (less is the adapter's own ripple)
    s => {
    const own = s.mhz > 5000 && [...VIDEO, 'steady', 'tone'].includes(s.kind) ? feeds.find(f => Math.abs(f.mhz - s.mhz) < 7) : null;
    return {...s, own};
  });

  // ---- the list: neighbouring Wi-Fi channels of about the same strength are one network using a wide channel
  const found = [];
  const wifi = src.filter(s => s.kind === 'wifi').sort((a, b) => a.mhz - b.mhz);
  for (const s of wifi) {
    const p = found[found.length - 1];
    if (p && s.mhz > 3000 && s.ch - p.chs[p.chs.length - 1] === 4 && Math.abs(p.db - s.db) < 9) {
      p.chs.push(s.ch), p.hi = s.hi, p.mhz = (p.lo + p.hi) / 2, p.duty = Math.max(p.duty, s.duty), p.db = Math.max(p.db, s.db);
    } else found.push({...s, chs: [s.ch]});
  }
  for (const s of found) {
    const near = s.mhz < 3000 && s.detail !== 'ofdm' ? 'near ' : '';  // (2.4 GHz channels overlap: only a confirmed one is sure)
    s.name = `Wi-Fi ${near}channel${s.chs.length > 1 ? 's' : ''} ${s.chs.length > 1 ? `${s.chs[0]}–${s.chs[s.chs.length - 1]}` : s.chs[0]}`;
    s.short = `Wi-Fi ${s.chs.length > 1 ? `${s.chs[0]}–${s.chs[s.chs.length - 1]}` : s.chs[0]}`;
    s.what = s.duty < .01 ? 'A network that is there but hardly used right now. It gets worse when someone uses it.'
      : s.duty < .15 ? 'A network in light use.' : 'A busy network.';
  }
  for (const s of src) {
    if (s.kind === 'wifi') continue;
    const ch = near(s.mhz);
    const at = ch ? ` on ${ch.name}` : '';
    const t = {
      analog: ['Analog video' + at, 'Analog ' + (ch?.name || ''), s.own ? `This is ${s.own.name}, on ${s.own.channel}.` : 'An analog video transmitter. Someone else\'s quad, or one of yours left on.'],
      hdzero: ['HDZero' + at, 'HDZero ' + (ch?.name || ''), s.own ? `This is ${s.own.name}, on ${s.own.channel}.` : 'An HDZero video transmitter. Someone else\'s quad, or one of yours left on.'],
      hopping: ['Bluetooth or a radio control link', 'Bluetooth / radio control', 'Short bursts jumping all over 2.4 GHz: headphones, a mouse, a phone, or a 2.4 GHz radio such as ExpressLRS. They look alike here.'],
      beacons: ['Bluetooth, idle', 'Bluetooth', 'Bluetooth devices announcing themselves. Harmless.'],
      microwave: ['Microwave oven', 'Microwave oven', 'On and off with the mains, all over 2.4 GHz. It stops when the oven does.'],
      steady: ['Unknown steady signal' + at, 'Unknown', s.own ? `Probably ${s.own.name}, on ${s.own.channel}, but its picture could not be made out.` : 'Always on and wide, with no analog or HDZero picture found in it: another digital video system (DJI, Walksnail), a wireless camera or a video sender.'],
      bursts: ['Unknown bursts', 'Unknown bursts', 'Comes and goes, and is not Wi-Fi: another digital video system (DJI, Walksnail) or a wireless link.'],
      noise: ['Noise across a wide stretch', 'Noise', 'No single transmitter: usually electronics close to the adapter.'],
      tone: ['Narrow steady signal' + at, 'Narrow signal', s.own ? `Probably ${s.own.name} with no camera picture.` : 'A video transmitter with no camera connected looks like this. So does stray noise from a computer or the adapter itself.'],
    }[s.kind];
    if (t) found.push({...s, name: t[0], short: t[1].trim(), what: t[2]});
  }
  // stretches where the noise itself is higher than in the rest of the band
  if (vid != null) {
    const W = Math.round(20 / g5.cell);
    // against the quietest stretch within 100 MHz: the adapter's own noise slopes by some 7 dB over the band
    const around = i => Math.min(...[-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5].map(k => i + k * W).filter(a => a >= 0 && a + W <= g5.med.length).map(a => quantile(g5.med.slice(a, a + W), .3) ?? 999));
    for (let i = Math.round((5640 - g5.lo) / g5.cell); i + W <= g5.med.length; i += W) {
      if (g5.lo + i * g5.cell >= 5960) break;
      const lo = g5.lo + i * g5.cell, hi = lo + 20, part = g5.med.slice(i, i + W);
      if (part.filter(v => v != null).length < W * .8) continue;
      const up = quantile(part, .3) - around(i);
      if (up < 7 || found.some(s => s.duty > .4 && s.kind !== 'rise' && s.lo < hi && s.hi > lo)
        || found.some(s => s.kind !== 'rise' && s.db > up + 6 && s.lo - 22 < hi && s.hi + 22 > lo)) continue;  // (a strong signal's own skirts)
      const p = found.find(s => s.kind === 'rise' && s.hi === lo);
      if (p) p.hi = hi, p.db = Math.max(p.db, up), p.mhz = (p.lo + p.hi) / 2;
      else found.push({kind: 'rise', mhz: lo + 10, lo, hi, db: up, duty: 1, name: 'Raised noise', short: 'Raised noise', what: 'The background is higher here than in the rest of the band: usually electronics close to the adapter.'});
    }
  }

  // ---- each video channel
  const rate = c => {
    const mine = feeds.find(f => Math.abs(f.mhz - c.mhz) < 3);
    const hits = found.filter(s => s.mhz > 3000 && !(s.own && (!mine || s.own === mine)) && (s.kind === 'tone' ? Math.abs(s.mhz - c.mhz) < 9 : VIDEO.includes(s.kind) ? Math.abs(s.mhz - c.mhz) < 18 : s.lo + 2 < c.mhz + 8 && s.hi - 2 > c.mhz - 8));
    const video = hits.filter(s => VIDEO.includes(s.kind));
    const bad = hits.filter(s => !VIDEO.includes(s.kind) && s.kind !== 'tone' && (s.duty >= .02 && s.db >= 12));
    const near2 = found.filter(s => s.own && Math.abs(s.mhz - c.mhz) < 18 && s.own !== mine);
    const seen = g5 && g5.med[Math.floor((c.mhz - g5.lo) / g5.cell)] != null;
    return {...c, mine, hits, state: !seen ? 'unknown' : video.length ? 'taken' : bad.length ? 'busy' : hits.length ? 'some' : near2.length && !mine ? 'near' : 'clear'};
  };
  const chans = channels.filter(c => 'RF'.includes(c.name[0])).map(rate);
  const free = chans.filter(c => c.state === 'clear' && !c.mine);
  // the ones to suggest: Raceband first, the furthest from everything heard
  const room = c => Math.min(999, ...found.filter(s => s.mhz > 3000).map(s => Math.max(s.lo - c.mhz, c.mhz - s.hi)), ...feeds.map(f => Math.abs(f.mhz - c.mhz)));
  const best = [...free].sort((a, b) => (b.name[0] === 'R') - (a.name[0] === 'R') || room(b) - room(a)).slice(0, 3);
  const bestTxt = best.length ? list(best.map(c => c.name)) : '';

  // ---- what to do, the most useful first
  const todo = [];
  const add = (sev, title, text) => todo.push({sev, title, text});
  if (j.overload_mhz) add('bad', 'Something very strong is right beside the adapter', `At ${Math.round(j.overload_mhz)} MHz it is more than the adapter can take, and it blots out weaker signals. Move the adapter at least 2 m from any quad that is switched on, and from routers.`);
  const clash = feeds.map(f => ({f, r: rate({name: f.channel, mhz: f.mhz})})).filter(x => ['busy', 'some', 'taken'].includes(x.r.state));
  for (const {f, r} of clash) {
    const h = r.hits.slice().sort((a, b) => b.duty * 40 + b.db - a.duty * 40 - a.db)[0];
    add(r.state === 'some' ? 'warn' : 'bad', `${f.name} on ${f.channel} shares its frequency with ${h.kind === 'wifi' ? h.short : h.name[0].toLowerCase() + h.name.slice(1)}`,
      (bestTxt ? `Change it to ${bestTxt.replace(' and ', ' or ')}, which ${best.length > 1 ? 'are' : 'is'} clear here` : 'No other channel is clear here') +
      (h.kind === 'wifi' ? ', or move that Wi-Fi to channel 36, 40, 44 or 48.' : h.kind === 'rise' || h.kind === 'noise' ? ', or move the adapter away from the computer.' : '.'));
  }
  const w58 = found.filter(s => s.kind === 'wifi' && s.mhz > 3000 && inFpv(s));
  if (w58.length) {
    const strong = Math.max(...w58.map(s => s.db)) > 35;
    add(w58.some(s => s.duty >= .02 && s.db >= 12) ? 'warn' : 'info', `Wi-Fi is using the video band (${list(w58.map(s => s.short.replace('Wi-Fi ', 'channel ').replace(/^channel (.*–.*)$/, 'channels $1')))})`,
      `If it is your router, set its 5 GHz channel to 36, 40, 44 or 48: those are well away from the video channels. ${strong ? 'It is strong, so it is close: it could be this computer\'s own Wi-Fi. Turn Wi-Fi off here and see if it goes; a network cable avoids it.' : 'If it is a neighbour\'s, use a channel away from it, and put the adapter where a wall or your body is not between it and the quad.'}`);
  }
  const rise = found.filter(s => (s.kind === 'rise' || s.kind === 'noise') && s.mhz > 3000 && inFpv(s));
  if (rise.length) add('warn', `More noise than normal at ${list(rise.map(s => `${Math.round(s.lo)}–${Math.round(s.hi)} MHz`))}`, 'Something electrical is close to the adapter. Put it on a USB 3 extension cable, 1 m or more from the computer, screens, USB drives and power supplies, then check again.');
  const up = noise5 != null && o.low != null ? noise5 - o.low : 0;
  if (up > 5) add('warn', `The background is ${Math.round(up)} dB noisier than this adapter's best`, 'It has been quieter in another place or at another time. Try it higher up, away from the computer, and check again.');
  const others = found.filter(s => VIDEO.includes(s.kind) && !s.own && s.mhz > 3000);
  if (others.length) add('warn', `${others.length > 1 ? 'Other video transmitters are' : 'Another video transmitter is'} on (${list(others.map(s => near(s.mhz)?.name || Math.round(s.mhz) + ' MHz'))})`, 'Stay two Raceband channels away from it where you can. If it is one of yours, switch it off or into pit mode until it flies.');
  const odd = found.filter(s => ['steady', 'bursts', 'tone'].includes(s.kind) && !s.own && s.mhz > 3000 && inFpv(s));
  if (odd.length) add('info', `Something unknown at ${list(odd.map(s => Math.round(s.mhz) + ' MHz'))}`, 'To find it, leave this running and switch things off one at a time: cameras, baby monitors, other quads, USB devices. When it goes from the graph, that was it.');
  // the two antennas: compare what both hear well
  const both = found.filter(s => s.db_b > -90 && s.mhz > 3000 && Math.max(s.db, s.db_b) > 18);
  const diff = both.length ? quantile(both.map(s => s.db - s.db_b), .5) : 0;
  if (Math.abs(diff) > 12) add('info', `Antenna ${diff > 0 ? 2 : 1} hears much less than antenna ${diff > 0 ? 1 : 2} (${Math.round(Math.abs(diff))} dB)`, `Check that it is screwed on fully and is a 5.8 GHz antenna.${o.gate ? ' If it is a gate antenna pointing away, this is normal.' : ''}`);
  const mw = found.find(s => s.kind === 'microwave');
  const bt = found.find(s => s.kind === 'hopping');
  if (mw) add('info', 'A microwave oven is running', 'It does not reach 5.8 GHz video, but it can disturb a 2.4 GHz radio link. Keep the transmitter away from it, or wait until it is done.');
  if (bt || found.some(s => s.kind === 'wifi' && s.mhz < 3000)) {
    add('info', '2.4 GHz is in use' + (bt ? ' by Bluetooth or a radio' : ' by Wi-Fi'), 'This does not disturb 5.8 GHz video. It matters only for a 2.4 GHz radio control link: if yours loses packets, move the router or Bluetooth devices away from where you stand.');
  }
  todo.sort((a, b) => ['bad', 'warn', 'info'].indexOf(a.sev) - ['bad', 'warn', 'info'].indexOf(b.sev));
  const verdict = todo.some(t => t.sev === 'bad') ? 'bad' : todo.some(t => t.sev === 'warn') ? 'warn' : 'good';
  const head = {bad: `Change something before you fly`, warn: 'Usable, but it could be better', good: 'A good spot'}[verdict];
  const seen = chans.filter(c => c.state !== 'unknown').length;
  const sum = !seen ? '' : bestTxt ? `Clearest for another ${word}: ${bestTxt}.` : 'No video channel is fully clear.';
  found.sort((a, b) => (b.mhz > 3000 && inFpv(b)) - (a.mhz > 3000 && inFpv(a)) || (b.mhz > 3000) - (a.mhz > 3000) || a.mhz - b.mhz);
  return {found, chans, best, todo, verdict, head, sum, noise5, noise24};
}

const store = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem('arx.an.' + k) || 'null'); localStorage.setItem('arx.an.' + k, JSON.stringify(v)); } catch { return null; } };
const CH = {clear: ['Clear', 'pill-good'], some: ['Some', 'pill-warn'], busy: ['Busy', 'pill-bad'], taken: ['In use', 'pill-bad'], near: ['Next to yours', 'pill-warn'], unknown: ['–', 'plain']};
const often = s => (s.duty >= .9 ? 'all the time' : s.duty < .01 ? 'under 1% of the time' : `${Math.round(s.duty * 100)}% of the time`);
const colour = v => {
  const st = [[17, 17, 19], [20, 60, 120], [0, 160, 190], [245, 179, 1], [255, 255, 255]];
  const x = Math.max(0, Math.min(.999, v)) * (st.length - 1), i = Math.floor(x), f = x - i;
  return st[i].map((q, k) => Math.round(q + (st[i + 1][k] - q) * f));
};

// app: {S, onState, usedSlots, isRx, adapterName}
export function view(el, app) {
  const {S, onState, usedSlots, isRx, adapterName} = app;
  const word = isRx() ? 'feed' : 'pilot';
  let alive = true, j = {}, r = null, band = 'fpv', hold = [], wfAt = -1, adSig = '', pick = store('adapter') || '', busy = false, note = '';
  el.innerHTML = `
    <div class="view-head"><h1>Signal analyser</h1><span class="sub an-subt">what else is on the air here</span><div class="spacer"></div>
      <select class="select an-ad" id="an-ad" title="The adapter to listen with"></select>
      <button class="btn" id="an-stop">Stop</button><button class="btn btn-primary" id="an-go">Check this spot</button></div>
    <div class="card an-sum" id="an-sum"></div>
    <div class="card"><div class="card-h"><div class="seg" id="an-band">${Object.entries(BANDS).map(([k, b]) => `<button data-b="${k}">${b.name}</button>`).join('')}</div>
      <div class="spacer"></div><span class="faint an-read" id="an-read"></span>
      <div class="legend"><span><i style="background:var(--series-b)"></i>Average</span><span><i style="background:var(--series-a)"></i>Peak</span></div></div>
      <div class="card-b stack"><canvas class="graph" id="an-sp" style="height:260px"></canvas><canvas class="graph" id="an-wf" style="height:110px;image-rendering:pixelated"></canvas>
        <div class="hint">Height is how far a signal stands above the background noise. Below it, newest at the top, is the same over time.</div></div></div>
    <div class="grid-2 an-grid"><div>
      <div class="card"><div class="card-h"><h3>What to do</h3></div><div class="card-b" id="an-todo"></div></div>
      <div class="card"><div class="card-h"><h3>What it hears</h3></div><div class="card-b flush"><table class="table an-src"><thead><tr><th>Source</th><th class="r">MHz</th><th class="r">Strength</th><th class="r">On air</th></tr></thead><tbody id="an-src"></tbody></table></div></div>
      </div><div class="card"><div class="card-h"><h3>Video channels</h3></div><div class="card-b flush" id="an-ch"></div></div></div>
    <div class="card"><div class="card-h"><h3>Compare spots</h3><span class="faint">find the best place for the adapter</span><div class="spacer"></div><button class="btn btn-sm" id="an-clear">Clear list</button><button class="btn btn-sm" id="an-save">Save this spot</button></div>
      <div class="card-b flush"><table class="table"><thead><tr><th>Spot</th><th>Adapter</th><th class="r">Clear channels</th><th class="r">Noise</th><th class="r">Your quad</th><th></th></tr></thead><tbody id="an-spots"></tbody></table></div></div>`;
  const feeds = () => usedSlots().filter(s => !s.video).map(s => ({name: s.name, channel: s.channel, mhz: s.mhz}));
  const lows = () => store('low') || {};

  function render() {
    const on = !!j.running, ads = S.state?.adapters || [];
    // the adapter list: spares first, a feed's own says so
    const slotOf = id => usedSlots().find(s => s.adapter === id);
    const sig = JSON.stringify([ads.map(a => [a.id, a.label, a.user]), on, j.adapter]);
    const sel = $('#an-ad', el);
    if (sig !== adSig && document.activeElement !== sel) {
      adSig = sig;
      const order = [...ads].sort((a, b) => !!slotOf(a.id) - !!slotOf(b.id));
      if (!ads.some(a => a.id === pick)) pick = order[0]?.id || '';
      sel.innerHTML = order.map(a => `<option value="${esc(a.id)}">${esc(adapterName(a.id))} · ${slotOf(a.id) ? esc(slotOf(a.id).name) : 'spare'}</option>`).join('') || '<option value="">No adapter found</option>';
      sel.value = on ? j.adapter : pick;
    }
    sel.disabled = on || !ads.length;
    $('#an-go', el).disabled = busy || !ads.length || j.checking;
    $('#an-go', el).textContent = j.checking ? `Checking ${Math.round(100 * j.done / Math.max(1, j.total))}%` : j.checked ? 'Check again' : 'Check this spot';
    $('#an-stop', el).disabled = !on;
    $$('#an-band button', el).forEach(b => b.classList.toggle('on', b.dataset.b === band));
    const has = r && r.noise5 != null || r && r.noise24 != null;
    const done = has && !j.checking;
    const s = $('#an-sum', el);
    const paused = on && j.slot ? usedSlots().find(x => x.slot === j.slot) : null;
    const pause = paused ? ` <span class="faint">${esc(paused.name)} is paused until you stop or leave this page.</span>` : '';
    s.innerHTML = j.checking ? `<div class="an-bar"><i style="width:${100 * j.done / Math.max(1, j.total)}%"></i></div><b>Listening on 5 GHz and 2.4 GHz…</b><p>Leave the adapter where it is. Keep quads switched off to see only the interference.${pause}</p>`
      : done ? `<b class="an-${r.verdict}">${esc(r.head)}</b><p>${esc(j.checked ? r.sum : 'Only part of the band has been checked. Press Check this spot for the whole picture.')}${pause}</p>`
      : `<b>Find out what is disturbing your video</b><p>Put the adapter where you want to use it, switch your quads off and press Check this spot. For about a minute it listens for Wi-Fi, Bluetooth, other video transmitters and noise, then says what to change. The adapter's ${word} stops while it listens.</p>`;
    if (j.note || note) s.innerHTML += `<p class="an-warn">${esc(note || 'Stopped: ' + j.note + '.')}</p>`;
    $('#an-todo', el).innerHTML = !has || j.checking ? `<div class="empty">${j.checking ? 'Still listening…' : 'Nothing checked yet.'}</div>`
      : r.todo.length ? r.todo.map(t => `<div class="an-do ${t.sev}"><i></i><div><b>${esc(t.title)}</b><p>${esc(t.text)}</p></div></div>`).join('')
      : `<div class="an-do good"><i></i><div><b>Nothing to change</b><p>No interference found in the video band.</p></div></div>`;
    $('#an-src', el).innerHTML = r?.found.length ? r.found.map(f => `<tr><td><b>${esc(f.name)}</b><div class="faint">${esc(f.what)}</div></td><td class="r">${f.kind === 'wifi' || f.hi - f.lo > 21 ? `${Math.round(f.lo)}–${Math.round(f.hi)}` : Math.round(f.mhz)}</td><td class="r">${Math.round(f.db)} dB</td><td class="r">${often(f)}</td></tr>`).join('')
      : `<tr><td colspan="4"><div class="empty">${j.checking ? 'Still listening…' : has ? 'Nothing but background noise.' : 'Nothing checked yet.'}</div></td></tr>`;
    const row = c => `<div class="an-c${c.mine ? ' mine' : ''}" title="${esc(c.hits.map(h => h.name).join(', ') || (c.mine ? c.mine.name : ''))}"><b>${esc(c.name)}</b><span class="faint">${c.mhz}</span><span class="pill plain ${CH[c.state][1]}">${CH[c.state][0]}</span></div>`;
    const cs = r?.chans || [];
    $('#an-ch', el).innerHTML = cs.length ? `<div class="an-chs"><div>${cs.filter(c => c.name[0] === 'R').map(row).join('')}</div><div>${cs.filter(c => c.name[0] === 'F').map(row).join('')}</div></div>` : '<div class="empty">Nothing checked yet.</div>';
    spots();
    $('#an-save', el).disabled = !j.checked || j.checking;
    $('#an-save', el).title = j.checked ? '' : 'Check this spot first';
  }

  function spots() {
    const l = store('spots') || [];
    const low = Math.min(...l.map(s => s.noise));
    // with the quad heard at every spot: where it stands highest over the noise; else the most clear channels, then the quietest
    const quad = l.length > 1 && l.every(s => s.quad != null);
    const top = l.length > 1 ? [...l].sort((a, b) => (quad ? b.quad - a.quad : 0) || b.clear - a.clear || a.noise - b.noise)[0] : null;
    const h = l.map((s, i) => `<tr><td><input class="input inline" data-i="${i}" value="${esc(s.name)}" maxlength="40">${s === top ? '<span class="pill pill-good plain">Best so far</span>' : ''}</td><td>${esc(s.adapter)}</td><td class="r">${s.clear} of ${s.of}</td>
      <td class="r">${s.noise - low < .5 ? 'quietest' : `+${Math.round(s.noise - low)} dB`}</td><td class="r">${s.quad == null ? '–' : Math.round(s.quad) + ' dB'}</td><td class="r"><button class="btn btn-sm btn-ghost" data-del="${i}">Remove</button></td></tr>`).join('')
      || '<tr><td colspan="6"><div class="empty">Check a spot, save it, move the adapter and check again. To compare how well each spot hears your quad, leave the quad on in the same place each time.</div></td></tr>';
    const b = $('#an-spots', el);
    if (b.dataset.h !== h && !b.contains(document.activeElement)) b.dataset.h = h, b.innerHTML = h;
    $('#an-clear', el).disabled = !l.length;
  }

  function draw(fresh) {
    const B = BANDS[band], c = $('#an-sp', el), d = fit(c), g = c.getContext('2d'), w = c.width, h = c.height, G = j[B.grid];
    g.clearRect(0, 0, w, h);
    const top = 30 * d, bot = h - 34 * d, X = m => (m - B.lo) / (B.hi - B.lo) * w, Y = v => bot - Math.max(0, Math.min(60, v)) / 60 * (bot - top);
    g.font = `${11 * d}px ${cssVar('--font')}`;
    const text = (t, x, y, col) => { const tw = g.measureText(t).width; g.fillStyle = col; g.fillText(t, Math.max(3 * d, Math.min(w - tw - 3 * d, x - tw / 2)), y); return tw; };
    g.strokeStyle = '#26262a';
    for (let v = 0; v <= 60; v += 20) { g.beginPath(); g.moveTo(0, Y(v)); g.lineTo(w, Y(v)); g.stroke(); if (v) { g.fillStyle = cssVar('--text-3'); g.fillText(`${v} dB`, 4 * d, Y(v) - 3 * d); } }
    // MHz along the bottom: fewer when it is narrow
    const every = [1, 2, 4].find(k => (B.hi - B.lo) / (B.tick * k) * 48 * d < w) || 4;
    for (let m = Math.ceil(B.lo / B.tick) * B.tick; m <= B.hi; m += B.tick * every) text(String(m), X(m), h - 5 * d, cssVar('--text-3'));
    const mine = feeds();
    const marks = band === '2g' ? [1, 6, 11, 13].map(n => ({name: 'Wi-Fi ' + n, mhz: 2407 + 5 * n})) : S.channels.filter(k => k.name[0] === 'R');
    if (band !== '5g' || w > 700 * d) for (const m of marks) text(m.name, X(m.mhz), h - 20 * d, mine.some(f => Math.abs(f.mhz - m.mhz) < 3) ? cssVar('--accent') : cssVar('--text-2'));
    const ref = r && (band === '2g' ? r.noise24 : r.noise5);
    if (!G || ref == null) { text(j.checking ? 'Still listening…' : 'Press Check this spot', w / 2, h / 2, cssVar('--text-3')); return; }
    // what is what: a band behind the curve, its name on top (two rows, so neighbours do not run together)
    const ends = [-1e9, -1e9];
    for (const s of [...r.found].sort((a, b) => a.mhz - b.mhz)) {
      if (s.hi < B.lo || s.lo > B.hi) continue;
      const col = s.own ? '74,222,128' : s.kind === 'wifi' ? '57,135,229' : VIDEO.includes(s.kind) ? '248,113,113' : '161,161,170';
      const a = X(Math.max(B.lo, s.lo)), z = X(Math.min(B.hi, s.hi));
      g.fillStyle = `rgba(${col},.14)`; g.fillRect(a, top, Math.max(2 * d, z - a), bot - top);
      const mid = (a + z) / 2, tw = g.measureText(s.short).width, k = mid - tw / 2 > ends[0] ? 0 : mid - tw / 2 > ends[1] ? 1 : -1;
      if (k >= 0) { text(s.short, mid, (12 + 13 * k) * d, `rgb(${col})`); ends[k] = Math.max(mid, tw / 2) + tw / 2 + 8 * d; }
    }
    const i0 = Math.max(0, Math.floor((B.lo - G.lo) / G.cell)), i1 = Math.min(G.mean.length, Math.ceil((B.hi - G.lo) / G.cell));
    const line = (arr, col, fill) => {
      let up = false;
      g.beginPath();
      for (let i = i0; i < i1; i++) {
        if (arr[i] == null) { up = false; continue; }
        const x = X(G.lo + (i + .5) * G.cell), y = Y(arr[i] - ref);
        if (up) g.lineTo(x, y); else g.moveTo(x, y);
        up = true;
      }
      g.strokeStyle = col; g.lineWidth = d * (fill ? 1.5 : 1); g.stroke(); g.lineWidth = d;
    };
    if (hold.length !== G.peak.length) hold = [...G.peak];
    else if (fresh) hold = G.peak.map((v, i) => (v == null ? null : Math.max(v, (hold[i] ?? -200) - 1)));
    line(hold, cssVar('--series-a')); line(G.mean, cssVar('--series-b'), true);
    if (j.running && !j.checking && j.mhz > B.lo && j.mhz < B.hi) { g.fillStyle = cssVar('--accent'); g.fillRect(X(j.mhz) - 8 * d, bot + 1 * d, 16 * d, 2 * d); }
    if (!fresh) return;
    const wf = $('#an-wf', el), n = i1 - i0, wg = wf.getContext('2d');
    if (wf.width !== n || wf.dataset.b !== band) { wf.width = n; wf.height = 110; wf.dataset.b = band; }
    wg.drawImage(wf, 0, 0, n, 109, 0, 1, n, 109);
    const px = wg.createImageData(n, 1);
    for (let i = 0; i < n; i++) px.data.set([...colour(G.peak[i0 + i] == null ? 0 : (G.peak[i0 + i] - ref - 4) / 45), 255], i * 4);
    wg.putImageData(px, 0, 0);
  }

  function take(x) {
    const had = j;
    const full = 'sources' in x;
    j = full ? x : {...had, ...x};
    if (!j.running) j.checking = false;  // stopped half-way: a new check can start
    if (full) {
      const id = j.adapter || pick;
      r = read(j, feeds(), S.channels, {slot: word, low: lows()[id], gate: !isRx()});
      if (j.running && had.checking && !j.checking && j.checked && r.noise5 != null) {  // the check is done: remember this adapter's quietest
        const l = lows();
        if (l[id] == null || r.noise5 < l[id]) l[id] = r.noise5, store('low', l);
      }
    }
    render();
    draw(full && j.seq !== wfAt && !!j.running);
    if (full) wfAt = j.seq;
  }
  async function send(body) {
    busy = true; note = '';
    try { take(await post('/api/analyser', body)); } catch (e) { note = e.body?.error || 'The app did not answer.'; }
    busy = false;
    render();
  }
  $('#an-go', el).onclick = async () => {
    const s = usedSlots().find(x => x.adapter === pick);
    if (!j.running && s && s.state === 'locked' && !await ask({title: `Pause ${s.name}?`, text: `${esc(s.name)} uses this adapter, so its picture stops while the analyser listens. It comes back when you press Stop or leave this page.`, ok: 'Pause and check'})) return;
    hold = [];
    send({do: 'start', adapter: pick, band: 'check'});
  };
  $('#an-stop', el).onclick = () => send({do: 'stop'});
  $('#an-ad', el).onchange = e => { pick = e.target.value; store('adapter', pick); e.target.blur(); };
  $('#an-band', el).onclick = e => {
    const b = e.target.closest('[data-b]');
    if (!b) return;
    band = b.dataset.b;
    if (j.running && !j.checking) send({do: 'band', band});
    render(); draw(false);
  };
  $('#an-sp', el).onmousemove = e => {
    const B = BANDS[band], b = e.target.getBoundingClientRect(), m = B.lo + (e.clientX - b.left) / b.width * (B.hi - B.lo), G = j[B.grid];
    const v = G?.mean[Math.floor((m - G.lo) / G.cell)], ref = band === '2g' ? r?.noise24 : r?.noise5;
    $('#an-read', el).textContent = `${Math.round(m)} MHz` + (v != null ? ` · ${Math.max(0, Math.round(v - ref))} dB` : '');
  };
  $('#an-sp', el).onmouseleave = () => { $('#an-read', el).textContent = ''; };
  $('#an-save', el).onclick = () => {
    const l = store('spots') || [], quads = r.found.filter(s => s.own && VIDEO.includes(s.kind)).map(s => Math.max(s.db, s.db_b));
    let n = l.length + 1;
    while (l.some(s => s.name === `Spot ${n}`)) n++;
    l.push({name: `Spot ${n}`, adapter: adapterName(j.adapter || pick), clear: r.chans.filter(c => c.state === 'clear' || (c.mine && c.state === 'near')).length, of: r.chans.length, noise: r.noise5, quad: quads.length ? Math.max(...quads) : null});
    store('spots', l.slice(-20));
    spots();
    toast('Spot saved: move the adapter and check again');
  };
  $('#an-clear', el).onclick = async () => { if (await ask({title: 'Clear the saved spots?', ok: 'Clear list'})) store('spots', []), spots(); };
  $('#an-spots', el).addEventListener('change', e => { const l = store('spots') || [], s = l[e.target.dataset.i]; if (s) s.name = e.target.value.trim() || s.name, store('spots', l); });
  $('#an-spots', el).addEventListener('keydown', e => { if (e.key === 'Enter') e.target.blur(); });
  $('#an-spots', el).addEventListener('focusout', () => setTimeout(() => alive && spots()));
  $('#an-spots', el).addEventListener('click', e => { const i = e.target.dataset.del; if (i === undefined) return; const l = store('spots') || []; l.splice(i, 1); store('spots', l); e.target.blur(); spots(); });
  const size = () => draw(false);
  addEventListener('resize', size);
  const off = onState(() => { render(); });
  const stop = every(400, async () => take(await get('/api/analyser?since=' + (j.seq || 0))), () => alive);
  render(); draw(false);
  return {unmount() { alive = false; off(); stop(); removeEventListener('resize', size); if (j.running) post('/api/analyser', {do: 'stop'}).catch(() => {}); }};
}
