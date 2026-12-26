/**
 * Telegram for iOS with votes on the photos of an album. Tap a photo twice, and it gets your heart and more room. The more votes, the bigger
 * the photo: the answer to "which one?" can be seen without reading.
 */
import { ANSWER, CHAT, message, VOTES } from './chat';
import { FLOOR, H, W, type Feed, type Item } from './feed';
import { settled } from './glass';
import { ICONS } from './icons';
import { Tracker } from './motion';
import { backButton, chatScreen, el, title } from './screen';
import { VoteAlbum } from './vote';

if (/iPhone|iPad|Macintosh/.test(navigator.userAgent)) document.body.classList.add('apple');
const phone = document.getElementById('phone')!, bare = new URLSearchParams(location.search).has('bare');
const TWICE = 0.3;                                 // seconds between the two taps

let clock = 0, feed: Feed, item: Item, album: VoteAlbum;
let plan: { at: number; run: () => void }[] = [], asked = false;

async function start() {
  await document.fonts.ready;
  feed = chatScreen(phone);
  title(phone); backButton(phone);
  el('island', phone); el('clock', phone, '14:24'); el('system', phone, ICONS.system);
  item = feed.items.find((it) => it.shots)!;
  album = make(item);
  listen(); fit(); wake();
  Object.assign(window, { __settled: settled, __scene: { feed, item, album, again, get running() { return running; } }, __ready: true });
}
const make = (it: Item) => new VoteAlbum(it.media!, it.m.album!, it.shots!, 300, 300, { w: 'me', ...Object.fromEntries(Object.entries(CHAT.people!).map(([k, p]) => [k, p.avatar])) });

function frame(dt: number) {
  clock += dt;
  for (const p of plan.filter((q) => q.at <= clock)) p.run();
  plan = plan.filter((q) => q.at > clock);
  feed.step(dt); album.step(dt);
  feed.draw(); album.draw();
}
/** Your vote. The others look at the chat too: they vote a moment later, and then Leo sums it up. */
function vote(i: number, x: number, y: number) {
  album.vote('w', i, { x, y });
  navigator.vibrate?.(12);
  if (asked) return;
  asked = true;
  for (const [t, who, photo] of VOTES) plan.push({ at: clock + t, run: () => album.vote(who, photo) });
  plan.push({ at: clock + VOTES[VOTES.length - 1][0] + 1.15, run: () => feed.append(message('Today', `l 14:24 ${ANSWER[album.winner]}`)) });
}
/** For the loop of the video: the same conversation once more, further down. */
function again() {
  const from = feed.scroll.value;
  feed.veil = { from: feed.items.length, at: from };
  for (const m of CHAT.messages) { const it = feed.append(m); it.born.set(1); if (it.shots) make(it); }
  feed.lift.set(0);
  feed.scroll.place(from);
  wake();
  return feed.scroll.max;
}

// ---------- gestures ----------
type Grab = { kind: 'tap' | 'scroll' | 'idle'; x: number; y: number; last: number; track: Tracker };
let grab: Grab | undefined, tapped = { at: -9, photo: -1 };
const local = (e: PointerEvent): [number, number] => { const b = phone.getBoundingClientRect(), k = b.width / W; return [(e.clientX - b.left) / k, (e.clientY - b.top) / k]; };

function listen() {
  phone.addEventListener('pointerdown', (e) => {
    if (grab) return;
    const [x, y] = local(e);
    phone.setPointerCapture(e.pointerId);
    grab = { kind: 'idle', x, y, last: y, track: new Tracker() };
    if (y < 112 || y > FLOOR + 6) return;
    grab.kind = 'tap'; grab.track.reset(y, performance.now());
    feed.scroll.grab();
    wake();
  });
  phone.addEventListener('pointermove', (e) => {
    if (!grab) return;
    const [x, y] = local(e);
    grab.track.push(y, performance.now());
    if (grab.kind === 'tap' && Math.hypot(x - grab.x, y - grab.y) > 8) grab.kind = 'scroll';
    if (grab.kind === 'scroll') feed.scroll.drag(grab.last - y);
    grab.last = y;
    wake();
  });
  const finish = () => {
    if (!grab) return;
    const g = grab;
    grab = undefined;
    feed.scroll.release(g.kind === 'scroll' ? -g.track.velocity(performance.now()) : 0);
    if (g.kind === 'tap') {
      const x = g.x - item.x - 1, y = g.y - feed.screenY(item.y) - parseFloat(item.media!.style.top), photo = x >= 0 && x < 300 && y >= 0 && y < 300 ? album.under(x, y) : -1;
      if (photo >= 0 && photo === tapped.photo && clock - tapped.at < TWICE) { vote(photo, x, y); tapped = { at: -9, photo: -1 }; } else tapped = { at: clock, photo };
    }
    wake();
  };
  phone.addEventListener('pointerup', finish);
  phone.addEventListener('pointercancel', finish);
}

// ---------- the loop runs only while something moves ----------
let running = false, last = 0;
function wake() {
  if (running || !album) return;
  running = true; last = 0;
  requestAnimationFrame(loop);
}
function loop(now: number) {
  frame(last ? Math.min((now - last) / 1000, 1 / 24) : 1 / 60);
  last = now;
  if (grab || plan.length || clock - tapped.at < TWICE || !album.resting || !feed.resting) requestAnimationFrame(loop); else running = false;
}

/** On a computer - a phone in a frame, on a phone - the whole screen. */
function fit() {
  const w = innerWidth, h = innerHeight, wide = !bare && w > 520, k = bare ? 1 : wide ? Math.min(1.15, (h - 60) / (H + 24)) : Math.min(w / W, h / H);
  document.body.classList.toggle('framed', wide);
  document.body.classList.toggle('film', bare);          // recording without a graphics card: the blur needs a page to the right of the screen
  phone.style.transform = k === 1 ? '' : `scale(${k})`;
  if (bare) phone.style.cssText = 'left:0;top:0;margin:0';
}
addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('resize', () => { fit(); wake(); });
start();
