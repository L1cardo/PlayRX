// Adapter troubleshooting (Windows): the steps, and the box where the driver file goes, which fills in the commands.
// The steps are README.md's "Adapter stopped working after a Windows update": change both together.
import {$, $$, esc, toast} from './arx.js';

export const SEE = "Get-CimInstance Win32_PnPSignedDriver | Where-Object DeviceID -match 'VID_0BDA&PID_B812|VID_2357&PID_(0115|0116|012D|0138)' | Format-List DeviceName, DriverProviderName, DriverVersion, InfName";
export const uses = inf => `Get-CimInstance Win32_PnPSignedDriver | Where-Object InfName -eq '${inf}' | Format-List DeviceName, DeviceID`;
export const remove = inf => `pnputil /delete-driver ${inf} /uninstall /force`;

// What was typed -> {inf: 'oem106.inf'} or {why: what is wrong with it} ('' = nothing typed yet).
// "106", "oem106", "OEM106.INF", "InfName : oem106.inf" are all fine. receivers: the files the receivers need.
// Only ever oem<number>.inf comes out, so nothing else can get into a command that runs as administrator.
export function readInf(text, receivers = []) {
  const t = String(text || '').trim().toLowerCase().replace(/^.*(infname|published name)\s*:\s*/, '').replace(/^["']|["']$/g, '').trim();
  if (!t) return {why: ''};
  const m = t.match(/^(?:oem)?(\d{1,5})(?:\.inf)?$/);
  if (m) {
    const inf = `oem${Number(m[1])}.inf`;
    if (receivers.includes(inf)) return {why: `${inf} is the receiver driver on this PC: that is the good one, don't remove it. Use the InfName of the adapter whose DriverProviderName is not libwdi.`};
    return {inf};
  }
  if (/rtl8812bu_winusb|802\.11ac_nic/.test(t)) return {why: 'That is the receiver driver: the good one, don\'t remove it.'};
  if (/^oemn+(\.inf)?$/.test(t)) return {why: 'Put your own number in place of NN, for example oem106.inf.'};
  if (/^[\w.-]+\.inf$/.test(t)) return {why: `${t} is Windows' own copy of a driver and can't be removed. Leave this empty and go to step 6.`};
  return {why: 'That is not a driver file. It looks like oem106.inf: the letters oem, then a number.'};
}

let S = {}, typed = null;  // typed: null = nothing changed by hand, the file the app found is used
// What the app found. Kept while the adapters are unplugged (step 4 asks for that): step 5 still needs it.
let kept = [], keptGood = [];
export function driverFiles(st = S.state) {
  const now = [...new Set((st?.driver_problems || []).map(p => p.inf.toLowerCase()).filter(f => /^oem\d+\.inf$/.test(f)))];
  if (st?.receiver_infs?.length) keptGood = st.receiver_infs;
  if (now.length || st?.adapters?.length) kept = now;
  return kept.filter(f => !keptGood.includes(f));
}
const found = () => driverFiles();
const good = () => (driverFiles(), keptGood);
const value = () => typed ?? found()[0] ?? '';
const app = () => esc(S.state?.product || 'the app');

const copyRow = c => `<div class="drv-cmd"><code class="mono">${esc(c)}</code><button class="btn btn-sm" data-copy="${esc(c)}">Copy</button></div>`;
const fillRow = k => `<div class="drv-cmd" data-fill="${k}"><code class="mono"></code><button class="btn btn-sm">Copy</button></div>`;
const step = (n, title, body) => `<section class="drv-step"><h4><i>${n}</i>${title}</h4><div>${body}</div></section>`;
const list = (...a) => `<ol>${a.map(x => `<li>${x}</li>`).join('')}</ol>`;
// what they see -> what it means
const then = (...rows) => `<table class="table drv-then"><thead><tr><th>You see</th><th>What to do</th></tr></thead><tbody>${rows.map(([a, b, bad]) => `<tr${bad ? ' class="bad"' : ''}><td>${a}</td><td>${b}</td></tr>`).join('')}</tbody></table>`;

export function driverSteps() {
  const f = found();
  return `
    <p>Windows Update sometimes puts a normal Wi-Fi driver on a receiver adapter. The adapter then shows <b>Wrong driver</b> or <b>USB 2 · too slow</b> and gives
      no picture. These steps remove that driver and put the receiver driver back. They take about 5 minutes.</p>
    <div class="row drv-tools"><button class="btn btn-sm" data-copy-steps>Copy all steps</button><span class="faint">${app()} has to be closed for steps 5 and 6: paste the steps into Notepad first.</span></div>
    ${step(1, 'Open Terminal as administrator', list(
      'Right-click the <b>Start</b> button.',
      'Click <b>Terminal (Admin)</b>. On Windows 10 it is called <b>Windows PowerShell (Admin)</b>.',
      'Click <b>Yes</b> when Windows asks. Keep this window open: every command below goes into it.'))}
    ${step(2, 'Check which driver the adapter has', list(
      'Plug in all your receiver adapters.',
      `Copy this, paste it into Terminal and press <b>Enter</b>:${copyRow(SEE)}`,
      'Look at <b>DriverProviderName</b> for each adapter:') + then(
      ['<span class="mono">libwdi</span>', 'This adapter has the right driver. If they all say libwdi, the driver is not the problem: stop here and try another USB 3 port.'],
      ['Anything else, usually <span class="mono">Realtek</span>', 'This adapter has the wrong driver. Find its <b>InfName</b>, for example <span class="mono">oem106.inf</span>, and go to step 3.'],
      ['Nothing at all', 'Windows does not see an RTL8812BU adapter. Plug it into another USB port and run the command again.']))}
    ${step(3, 'Enter the driver file', `
      <p>${f.length ? `${app()} found <b class="mono">${f.map(esc).join(', ')}</b> on this PC. Check that it is the <b>InfName</b> you saw in step 2. If yours is different, type yours instead.`
        : 'Type the <b>InfName</b> you saw in step 2. The number is different on every PC, so don\'t use one from a video or from someone else.'}${f.length > 1 ? ' With more than one file, do steps 3 to 5 once for each.' : ''}</p>
      <div class="drv-field"><label class="field"><span>Driver file (InfName)</span><input class="input mono" data-inf placeholder="oem106.inf" maxlength="60" spellcheck="false" autocomplete="off" value="${esc(value())}"></label>
        ${f.length ? '<button class="btn" data-inf-reset>Use the one found</button>' : ''}<div class="drv-said" data-said aria-live="polite"></div></div>`)}
    ${step(4, 'Check that nothing else uses it', `<p><b>Don't skip this on a laptop.</b> A few laptops have Wi-Fi inside that uses the same driver.</p>` + list(
      '<b>Unplug every receiver adapter.</b> Leave everything else plugged in.',
      `Copy this into Terminal and press <b>Enter</b>:${fillRow('uses')}`) + then(
      ['Nothing at all', 'Only your receivers use this driver. <b>Plug them back in</b> and go to step 5.'],
      ['Any device', '<b>Stop. Don\'t do step 5.</b> That device needs this driver: it is this PC\'s own Wi-Fi or another Wi-Fi adapter. Plug the receivers back in and go to step 6.', true]))}
    ${step(5, 'Remove the wrong driver', list(
      `Copy this, but don't run it yet:${fillRow('remove')}`,
      `Close ${app()}.`,
      'Paste it into Terminal and press <b>Enter</b>.') + then(
      ['Driver package deleted', 'Go to step 6.'],
      ['Access is denied', 'Terminal was not opened as administrator. Do step 1 again, then this step.'],
      ['The file can\'t be found', 'The number is wrong or has changed. Do steps 2 and 3 again.']))}
    ${step(6, 'Put the receiver driver back', list(
      `Check that ${app()} is closed and your receiver adapters are plugged in.`,
      `Open the <b>Start</b> menu, type <b>Set up adapters</b> and open <b>${app()} - Set up adapters</b>. Click <b>Yes</b> when Windows asks.`,
      'It lists the adapters it found. Press <b>Y</b>. If it warns that one looks like this PC\'s own Wi-Fi, press <b>Enter</b> to leave everything as it is.',
      'When it says <b>Done</b>, unplug the adapters and plug them back in.'))}
    ${step(7, 'Check that it worked', list(
      `Start ${app()} and open <b>Adapters &amp; scan</b>.`,
      'Look at the <b>Link</b> column:') + then(
      ['USB 3', 'Fixed.'],
      ['Wrong driver', 'Windows had a second copy of the Wi-Fi driver. Do the steps again from step 2: the InfName will be a different one.'],
      ['USB 2 · too slow', 'The driver is right now, but the port is too slow. Plug the adapter straight into another USB 3 port.']))}
    <section class="drv-step"><h4>If it keeps coming back</h4><div><p>Windows Update may install the driver again. On <b>Windows Pro</b> you can stop that. It also stops all other driver updates
      from Windows Update, so it is your choice. Windows Home has no such setting: do the steps again if it happens.</p>${list(
      'Open the <b>Start</b> menu, type <b>gpedit.msc</b> and press <b>Enter</b>.',
      'Open <b>Computer Configuration → Administrative Templates → Windows Components → Windows Update → Manage updates offered from Windows Update</b>.',
      'Open <b>Do not include drivers with Windows Updates</b>, choose <b>Enabled</b> and click <b>OK</b>.')}</div></section>
    <section class="drv-step"><h4>If this PC's own Wi-Fi stopped working</h4><div><p>Nothing is broken: it only needs its driver back.</p>${list(
      'Get online another way: a network cable, or a phone on a USB cable with <b>USB tethering</b> on.',
      'Unplug the receiver adapters.',
      'Right-click the <b>Start</b> button and open <b>Device Manager</b>.',
      'Look under <b>Universal Serial Bus devices</b>. If the Wi-Fi card is there, right-click it, choose <b>Uninstall device</b>, tick the box that also removes its driver, and click <b>Uninstall</b>.',
      'Click <b>Action → Scan for hardware changes</b>. Windows often finds the Wi-Fi driver by itself.',
      'Still no Wi-Fi? Open <b>Settings → Windows Update → Advanced options → Optional updates → Driver updates</b>, or get the Wi-Fi driver from the laptop maker\'s support page.')}</div></section>`;
}

// Puts the file into the commands of steps 4 and 5; without a good one they can't be copied.
function fill(root) {
  const input = $('[data-inf]', root);
  if (!input) return;
  const r = readInf(input.value, good()), said = $('[data-said]', root);
  for (const row of $$('[data-fill]', root)) {
    const b = $('button', row), c = (row.dataset.fill === 'uses' ? uses : remove)(r.inf || 'oemNN.inf');
    $('code', row).textContent = c;
    row.classList.toggle('off', !r.inf);
    b.disabled = !r.inf;
    b.title = r.inf ? '' : 'Enter the driver file in step 3 first';
    if (r.inf) b.dataset.copy = c; else delete b.dataset.copy;
  }
  said.className = 'drv-said ' + (r.inf ? 'good' : r.why ? 'bad' : '');
  said.textContent = r.inf ? `${r.inf} is now in the commands of steps 4 and 5.` : r.why || 'Steps 4 and 5 are filled in when you enter it.';
  const back = $('[data-inf-reset]', root);
  if (back) back.disabled = r.inf === found()[0];
}

// Draws the steps into box (again only when what the app found has changed)
export function showDriverSteps(box, state) {
  S = state;
  const sig = JSON.stringify([found(), good()]);
  if (box.dataset.sig === sig || box.contains(document.activeElement) && document.activeElement.matches('[data-inf]')) return;
  box.dataset.sig = sig;
  box.innerHTML = driverSteps();
  fill(box);
  if (box.dataset.wired) return;
  box.dataset.wired = 1;
  box.addEventListener('input', e => { if (e.target.matches('[data-inf]')) typed = e.target.value, fill(box); });
  box.addEventListener('click', e => {
    if (e.target.closest('[data-inf-reset]')) typed = null, $('[data-inf]', box).value = value(), fill(box);
    if (e.target.closest('[data-copy-steps]')) copyText(stepsText(box), 'Steps copied: paste them into Notepad');
  });
}
export async function copyText(t, said = 'Copied') {
  try { await navigator.clipboard.writeText(t); toast(said); } catch { prompt('Copy this:', t); }
}

// The steps as plain text, with the file already in the commands.
export function stepsText(box) {
  const out = [], line = n => n.textContent.replace(/\s+/g, ' ').trim();
  const walk = n => {
    for (const c of n.children) {
      if (c.matches('.drv-tools, .drv-field')) { if (c.matches('.drv-field')) out.push('Driver file: ' + (readInf($('input', c).value, good()).inf || '(put your own in place of oemNN.inf below)')); }
      else if (c.matches('section')) {
        const h = $('h4', c), n = $('i', h);
        out.push('', n ? `STEP ${n.textContent}: ${line(h).slice(n.textContent.length).trim()}` : line(h).toUpperCase());
        walk($('div', c));
      } else if (c.matches('ol')) [...c.children].forEach((li, i) => {
        const cmd = $('code', li), t = li.cloneNode(true);
        for (const x of $$('.drv-cmd', t)) x.remove();
        out.push(`  ${i + 1}. ${line(t)}`);
        if (cmd) out.push('', cmd.textContent, '');
      });
      else if (c.matches('table')) for (const r of $$('tbody tr', c)) out.push(`     - ${line(r.cells[0])}: ${line(r.cells[1])}`);
      else out.push(line(c));
    }
  };
  walk(box);
  return out.join('\r\n').trim() + '\r\n';
}

// The two simpler problems, for the Adapters page
export const simpleSteps = (state) => {
  S = state;
  return {
    none: list('Plug the adapter straight into a <b>USB 3</b> port (usually blue), not through a hub.',
      `Close ${app()}.`,
      `Open the <b>Start</b> menu, type <b>Set up adapters</b> and open <b>${app()} - Set up adapters</b>. Click <b>Yes</b> when Windows asks.`,
      'It lists the adapters it found. Press <b>Y</b>. If it warns that one looks like this PC\'s own Wi-Fi, press <b>Enter</b> to leave everything as it is.',
      `When it says <b>Done</b>, unplug the adapter, plug it back in and start ${app()}.`,
      'If the tool found <b>none</b>, try another USB port. Still none: the adapter probably has another chip. Only <b>RTL8812BU</b> works.'),
    slow: list('Plug the adapter straight into a <b>USB 3</b> port (usually blue): no hub, no long cable.',
      'Press <b>Rescan USB</b> at the top of this page and look at the <b>Link</b> column.',
      'Still <b>USB 2</b>? Try every other USB 3 port, one at a time, and rescan after each.',
      '<b>USB 2</b> in every port? Windows may have changed the driver: open <b>Wrong driver</b> below.'),
  };
};
