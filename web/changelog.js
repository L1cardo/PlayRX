// What changed in each version that went to GitHub, newest first: the What's new page, and the note shown once after an
// update. Versions built in between are not listed: their changes are in the next one that goes to GitHub.
//
// The top entry is the version being worked on, with EVERYTHING since the last one on GitHub. While working: keep its v
// the same as VERSION, add each change to it, and rewrite or remove a line that a later change replaced, so it reads as
// one release. Before a commit: check it against the changes themselves (git log / git diff since the last version on
// GitHub), and add its version to SHIPPED in that same commit. The next change after it starts a new top entry.
// scripts/check-changelog.js (run by stage-win.sh and export-rx.js) refuses a list that does not keep to this.
//
// One change per line, in words a pilot understands:
//   ['new' | 'better' | 'fixed', 'text']                    both apps
//   ['new', 'text', 'rx']                                   Play RX only

// Someone else's code (or find) in a change: thank them in that change's own line, with a link to their GitHub profile,
// written [name](https://github.com/name). Only such links work here.

// The versions on GitHub, oldest first. The two apps do not always go out together: an entry only one of them has is
// shown as part of the other's next version.
export const SHIPPED = {
  rx: ['0.9.2.44', '0.9.2.55', '0.9.2.62', '0.9.2.80', '0.9.2.108', '0.9.3.01', '0.9.3.03', '0.9.3.43', '0.9.3.44', '0.9.3.45', '0.9.3.46', '0.9.3.47', '0.9.3.64', '0.9.3.65', '0.9.3.66', '0.9.3.74', '0.9.3.82'],
};

export const LOG = [
  {v: '0.9.3.82', d: '2026-12-23', c: [
    ['new', 'fpvDROID, a new choice beside Diversity and Fusion on the Live page: analog video by the decoder of the fpvDROID app, with its own way of combining both antennas. In our recordings of a weak signal it held the picture together where Diversity broke up, and it uses much less processor than Fusion. Diversity stays the default. Thanks to [Auburn](https://github.com/Auburn), who wrote it.'],
    ['new', 'Four switches for it in Settings → Picture: Weak signal recovery (brings shapes back out of the static), Noise filter, Hide static rows and Auto levels. Thanks to [Auburn](https://github.com/Auburn).'],
    ['better', 'HDZero: far fewer wrong squares while the quad moves past walls and the ground, where reflections keep changing. Thanks to [Auburn](https://github.com/Auburn).'],
    ['better', 'When the USB port resets under an adapter, the feed carries on after a moment instead of the adapter being opened again, and the USB 3 link is no longer allowed to doze off between bursts of video. Thanks to [Auburn](https://github.com/Auburn).'],
    ['new', 'TP-Link Archer T5U Plus adapters are recognised. Nobody has tried one with this app yet, so tell us how it goes. Thanks to [Auburn](https://github.com/Auburn).'],
    ['better', 'Windows: adapters start about five times faster (measured: 2 seconds instead of 10). Thanks to [Uncle-Wade](https://github.com/Uncle-Wade), who found out how.'],
    ['better', 'A short USB hiccup no longer restarts the feed: the lost moment is skipped and the picture carries on. Thanks to [snokvist](https://github.com/snokvist) (wifi-sdr) and [Uncle-Wade](https://github.com/Uncle-Wade).'],
    ['better', 'An adapter that drops out, or is unplugged and plugged in again, comes back much sooner. Its feed says Reconnecting meanwhile. Thanks to [Uncle-Wade](https://github.com/Uncle-Wade).'],
    ['fixed', 'An adapter could be opened in the middle of its switch to USB 3 and then fail to start. Thanks to [Uncle-Wade](https://github.com/Uncle-Wade).'],
    ['new', 'An adapter that stops hearing anything while it is running is noticed and reset by itself. Thanks to [Uncle-Wade](https://github.com/Uncle-Wade), who met it in flight.'],
    ['new', 'Signal analyser, a new page in the side menu: it listens on 5 GHz and 2.4 GHz with one of your adapters and shows what else is on the air. It names Wi-Fi (and its channel), Bluetooth or radio control links, microwave ovens and other analog or HDZero transmitters, and spots raised noise.'],
    ['new', 'The analyser says what to change: which video channels are clear, which Wi-Fi channel to move your router to, and when to move the adapter. Save each spot you try and it shows which was best.'],
    ['better', 'Set up adapters (and the installer) now lists the adapters it found and asks before it changes a driver. It warns when one looks like the computer\'s own Wi-Fi.'],
    ['new', 'Adapters & scan has a new Adapter not working? section: find what you see and follow short numbered steps. For a wrong driver, type your driver file into the box and the commands to copy are filled in for you.'],
    ['new', 'Picture drop-down on the Live page: Auto, 4:3 or 16:9 for every feed. Click a feed to show it alone and it changes only that one.'],
    ['fixed', 'Picture set to Auto no longer jumps between 4:3 and 16:9 in a weak signal: noise could be taken for the camera saying it is 16:9. A camera that really is 16:9 now stays 16:9 through weak spots.'],
    ['better', 'Fixing a wrong driver is safer on laptops: a clear check that the built-in Wi-Fi does not use the same driver, the app refuses the receiver\'s own driver file, and steps to get Wi-Fi back.'],
  ]},
  {v: '0.9.3.74', d: '2026-12-22', c: [
    ['new', 'Fusion: a second way to use an adapter\'s two antennas. Each one is cleaned up before they are added together, which helps with a weak signal and with reflections off walls and the ground. It uses more processor than Diversity. Pick Diversity, Fusion or One antenna on the Live page, or in Settings → Receivers.'],
    ['better', 'Analog: the picture holds still in a weak signal. When noise hides the start of a picture, it is drawn where it was due instead of jumping or going missing. Thanks to [Auburn](https://github.com/Auburn) for writing it (fpvDROID) and [Uncle-Wade](https://github.com/Uncle-Wade) for bringing it to Play RX.'],
    ['better', 'Analog: when the PC falls behind and loses a moment of signal, the picture stays in place instead of jumping. Thanks to [Uncle-Wade](https://github.com/Uncle-Wade), whose work this is based on.'],
    ['new', 'Record signal on analog feeds too: saves 3 seconds of the raw signal from both antennas, to help us improve the picture in a weak signal.'],
    ['better', 'Analog: some cameras let the whole picture\'s brightness level rise and fall. The picture now holds through that in a weak signal instead of dropping out.'],
    ['better', 'The note after an update is a larger window, with every earlier update further down.'],
  ]},
  {v: '0.9.3.66', d: '2026-12-22', c: [
    ['new', 'TP-Link Archer T3U Plus and T3U adapters: the adapter setup installs their driver, and they are shown by name.'],
    ['fixed', 'With no feeds yet, the OBS page points to the Feeds page.', 'rx'],
  ]},
  {v: '0.9.3.65', d: '2026-12-22', c: [
    ['fixed', 'An adapter no longer stops after about 7 minutes ("stream keeps failing: deadline" in the log). The program that runs on the adapter was out of date. Thanks to [witw2](https://github.com/witw2) for finding it.', 'rx'],
  ]},
  {v: '0.9.3.64', d: '2026-12-22', c: [
    ['new', 'Guided setup: on a new installation, short steps check the adapter, get a first picture (it can look for the quad\'s channel), set up the picture and show what OBS or FPV Trackside needs. Every step can be skipped. Open it any time from Settings → Guided setup.'],
    ['new', 'Recording: the Record button on the Live page saves every feed as MP4 files, with a timer. Nothing is recorded until you press it. Folder, quality and disk limit are in Settings → Recording.', 'rx'],
    ['new', 'Recording and a lost feed: it waits for the feed to come back (0 to 60 seconds, 10 by default), then saves the clip, says so in the top bar, and starts a new clip by itself when the feed returns.'],
    ['new', 'Settings → Recording → Record no signal / static: keep recording a feed while it has no signal.'],
    ['new', 'Settings → Picture → Static instead of No Signal: an analog feed with no signal shows the receiver\'s own static, like goggles do.'],
    ['new', 'Settings → Picture → Sharper feeds: less compression to the app and to OBS on the same PC.'],
    ['new', 'Settings → Picture → HDZero clean-up: stray wrong squares are repaired, without adding delay.'],
    ['new', 'HDZero 1080p30, and 16:9 HDZero cameras are recognised by themselves. Thanks to [Auburn](https://github.com/Auburn), whose decoder (fpvDROID) does this.'],
    ['new', 'A warning on every page when Windows Update has put its Wi-Fi driver on an adapter.'],
    ['new', 'What\'s new: each release and what changed in it, shown once after an update. Open it any time from the side menu, or by clicking the version number at the top.'],
    ['better', 'HDZero: a new decoder that corrects for the adapter\'s own filter, holds on in weak signal and uses both antennas (with Diversity on). Far fewer wrong squares in the picture. Thanks to [Auburn](https://github.com/Auburn), whose decoder it is (fpvDROID, built on [gilankpam](https://github.com/gilankpam)\'s).'],
    ['better', 'Analog: an adapter\'s two antennas are lined up exactly before they are combined. Thanks to [Auburn](https://github.com/Auburn) for the method (fpvDROID).'],
    ['better', '16:9 cameras keep every line of the picture, and stay 16:9 while the signal is weak or lost.'],
    ['better', 'Adapters & scan has a step-by-step guide for an adapter that stopped working after a Windows update: check the driver, remove the wrong one, set the adapter up again. Each command has a Copy button.'],
    ['better', 'Labels on the Live feeds are easier to read over a bright or noisy picture.'],
    ['fixed', 'A feed set to HDZero could go back to analog when it took over a spare adapter.'],
  ]},
  {v: '0.9.3.47', d: '2026-12-06', c: [
    ['fixed', 'HDZero 720p60 no longer flashes frames of noise (seen on a Nano 90).'],
  ]},
  {v: '0.9.3.46', d: '2026-12-06', c: [
    ['new', 'HDZero 540p60 (narrow band). The app finds the mode by itself.'],
  ]},
  {v: '0.9.3.45', d: '2026-12-06', c: [
    ['new', 'HDZero at 90 fps, for example the Nano 90.'],
  ]},
  {v: '0.9.3.44', d: '2026-12-05', c: [
    ['new', 'Record signal on HDZero feeds: saves a second of the raw radio signal, to help get a new HDZero mode working.'],
  ]},
  {v: '0.9.3.43', d: '2026-12-04', c: [
    ['new', 'OBS on / off in the top bar: blanks the OBS sources and stops their video when you are not streaming.'],
    ['new', 'The Log page shows where the processor time goes, feed by feed.'],
    ['new', 'HDZero: set a feed\'s System to HDZero to receive an HDZero video transmitter on Raceband. Thanks to [gilankpam](https://github.com/gilankpam) for the decoder (kepyur).'],
    ['new', '16:9 analog cameras: Picture on each feed is Auto, 4:3 or 16:9. Auto follows the camera\'s own widescreen signal.'],
    ['new', 'A 16:9 camera fills the whole frame of its FPV Trackside stream and of the low latency window.'],
    ['better', 'Each feed is its own card, so nothing is cut off on a smaller window.', 'rx'],
    ['better', 'Settings: every control sits in one column, and on a narrow window the sections become tabs along the top.'],
    ['better', 'The OBS page and the Feeds cards are lined up.', 'rx'],
    ['better', 'Less work for the PC: faster picture compression, and no video sent to pages that are hidden.'],
    ['better', 'A 16:9 camera gets a 16:9 tile on the Live page.'],
    ['better', 'The pilot name on a Live tile no longer has a dark shadow box behind it.'],
  ]},
  {v: '0.9.3.06', d: '2026-11-29', c: [
  ]},
  {v: '0.9.3.03', d: '2026-11-29', c: [
    ['better', 'The guide has advice for slower PCs, such as the Intel N100.'],
  ]},
  {v: '0.9.3.01', d: '2026-11-29', c: [
    ['new', 'Linux: the app has its own window on a desktop, and an entry in the applications menu.'],
    ['new', 'Settings → Receivers → Spread decoding over more cores, for slower PCs.'],
    ['better', 'Decoding is about 14% faster for everyone, with the same picture.'],
    ['fixed', 'A clean picture again: since 0.9.2.108 the adapter received a channel twice as wide as the video needs, which added grain and coloured speckle.'],
  ]},
  {v: '0.9.2.108', d: '2026-11-26', c: [
    ['new', 'HD button on the Live page: still parts of the picture settle down, and there is less noise near the edge of range.'],
    ['new', 'Settings → Picture → Sharp OSD: crisper on-screen text with no coloured fringes and no added delay.'],
    ['new', 'USB 3 recovery (Settings → Receivers): an adapter whose USB link locks up is freed in place instead of being restarted. Thanks to [Auburn](https://github.com/Auburn) for finding the fix.'],
    ['new', 'USB check (Settings → Receivers): 20 seconds of every adapter\'s stream, as a report you can copy.'],
  ]},
  {v: '0.9.2.80', d: '2026-11-23', c: [
    ['new', 'Play RX for macOS (Apple silicon) and Linux.', 'rx'],
    ['better', 'The last leftover recording settings are gone: Play RX shows live video only.', 'rx'],
  ]},
  {v: '0.9.2.79', d: '2026-11-23', c: [
  ]},
  {v: '0.9.2.78', d: '2026-11-23', c: [
    ['new', 'Low latency mode (Windows): one feed in its own window, each line drawn as it arrives, with a reading of the delay and a switch to pause the other feeds.'],
    ['better', 'OBS sources reload themselves after an update.'],
    ['fixed', 'A power cut while saving can no longer empty the settings.'],
    ['fixed', 'Security: other devices on your network can only read the app\'s own pages.'],
  ]},
  {v: '0.9.2.62', d: '2026-11-19', c: [
    ['new', 'Live page: change a feed\'s channel on its tile, + Watch a channel, and a full-screen button on each feed. Thanks to Tinkerfox and Auburn for the idea.'],
    ['better', 'Full screen: the feeds are centred, with a short last row centred under the others.'],
    ['better', '"Weak signal" instead of NO SIGNAL when a picture is still getting through.'],
    ['fixed', 'Mac: adapters that start in USB 2 are switched to USB 3.'],
    ['fixed', 'Mac: Remove, and everything else that asks "Are you sure?", works.'],
    ['fixed', 'Full screen with more than one feed showed an empty grey screen.'],
    ['fixed', 'An adapter that comes back at USB 2 after a replug is switched to USB 3 again.'],
  ]},
  {v: '0.9.2.55', d: '2026-11-18', c: [
    ['better', 'Feed node: the gain set on the main PC drives the node\'s adapter.'],
    ['better', 'Windows: an adapter starts in about 11 seconds instead of 47.'],
    ['better', 'A late block of data from an adapter is skipped instead of restarting its whole stream.'],
    ['fixed', 'Feed nodes show up in the list of video sources.'],
    ['fixed', 'The installer lets phones and feed nodes through the Windows firewall on a private network.'],
  ]},
  {v: '0.9.2.44', d: '2026-11-18', c: [
    ['new', 'The first public release of Play RX.', 'rx'],
    ['new', 'A link to the Discord in the side menu.'],
  ]},
  {v: '0.9.2.42', d: '2026-11-18', c: [
    ['new', 'The version number shows in the window title and the top bar.'],
    ['new', 'Use a USB video receiver or capture card for a feed (Windows).'],
    ['new', 'Feed node: use the adapters of another PC on your network.'],
    ['better', 'A new icon for Live.', 'rx'],
    ['fixed', 'Removing a feed shows straight away.', 'rx'],
    ['fixed', 'Mac: the app builds again with the FPV Trackside streams in it.'],
  ]},
  {v: '0.9.2', d: '2026-11-16', c: [
    ['new', 'FPV Trackside: every feed as its own video stream.'],
    ['new', 'Each feed as a camera in Windows, for Discord, OBS and others.'],
  ]},
  {v: '0.9.1', d: '2026-11-16', c: [
    ['new', 'Analog 5.8 GHz video from RTL8812BU USB Wi-Fi adapters, one feed for each, in the app and in OBS. Built on the work of [gilankpam](https://github.com/gilankpam) (kepyur, the video decoder), [snokvist](https://github.com/snokvist) (wifi-sdr, the adapter\'s raw signal) and [OpenIPC](https://github.com/OpenIPC) (devourer, the adapter\'s driver): thank you.'],
  ]},
];

const parts = v => String(v || '').split('.').map(Number);
// < 0, 0, > 0: is version a older than, the same as or newer than b
export const cmpVer = (a, b) => {
  const x = parts(a), y = parts(b);
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const d = (x[i] || 0) - (y[i] || 0);
    if (d) return d;
  }
  return 0;
};

// What this app's What's new shows ('league' or 'rx'), newest first: its versions on GitHub and the one being worked on,
// each with every change since the one before, new things first. The first version of all has only what was new.
const KINDS = ['new', 'better', 'fixed'];
export const logFor = app => {
  const mine = [...SHIPPED[app]];
  if (cmpVer(LOG[0].v, mine[mine.length - 1]) > 0) mine.push(LOG[0].v);
  return mine.map((v, i) => {
    const part = LOG.filter(e => cmpVer(e.v, v) <= 0 && (!i || cmpVer(e.v, mine[i - 1]) > 0)).reverse();
    const c = part.flatMap(e => e.c).filter(x => (!x[2] || x[2] === app) && (i || x[0] === 'new'));
    return {v, d: part.length ? part[part.length - 1].d : '', c: KINDS.flatMap(k => c.filter(x => x[0] === k))};
  }).filter(e => e.c.length).reverse();
};
