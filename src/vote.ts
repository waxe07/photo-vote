/**
 * An album where every photo can be voted for. A photo with more votes takes more room, the others move aside, the size of the album stays.
 * In Telegram every photo of an album is a message of its own, so a vote is an ordinary reaction to one of them.
 */

import { avatar, FOCUS } from './images';
import { clamp, lerp, smooth, Spring } from './motion';
import { el } from './screen';

const GRID = 2, LEAST = 62;                        // pt: between the photos, and the narrowest photo
const GROW = { stiffness: 150, damping: 17 };
const FACE = 20, STEP = 15;                        // avatars in the reaction
const HEART = 'M12 21S2.500 15.300 2.500 8.700C2.500 5.500 5 3.300 7.700 3.300c1.800 0 3.400 1 4.300 2.600.900-1.600 2.500-2.600 4.300-2.600 2.700 0 5.200 2.200 5.200 5.400C21.500 15.300 12 21 12 21z';
const heart = (size: number) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24"><path d="${HEART}" fill="#ff3b4e"/></svg>`;

type Voter = { who: string; node: HTMLElement; on: Spring; x: Spring };
type Shot = { node: HTMLElement; weight: Spring; chip: HTMLElement; tint: HTMLElement; heart: HTMLElement; wide: Spring; mine: Spring; beat: Spring; voters: Voter[]; x: number; y: number; w: number; h: number };
type Flight = { node: HTMLElement; shot: number; x: number; y: number; pop: Spring; go: Spring; age: number };

export class VoteAlbum {
  readonly shots: Shot[];
  private flights: Flight[] = [];
  private rows: number[][];

  constructor(readonly root: HTMLElement, ids: string[], nodes: HTMLElement[], readonly width: number, readonly height: number, private faces: Record<string, string>) {
    // Two or three photos in a row, as in the albums of the app.
    const n = ids.length, cut = n <= 2 ? [n] : n === 3 ? [1, 2] : n === 4 ? [2, 2] : n <= 6 ? [Math.floor(n / 2), Math.ceil(n / 2)] : [3, Math.ceil((n - 3) / 2), Math.floor((n - 3) / 2)];
    let at = 0;
    this.rows = cut.map((k) => Array.from({ length: k }, () => at++));
    this.shots = nodes.map((node, i) => {
      node.style.backgroundPosition = FOCUS[ids[i]] ?? '50% 50%';
      const chip = el('react', node, `<div class="tint"></div><div class="heart">${heart(16)}</div>`), wide = new Spring(30, { stiffness: 260, damping: 24 });
      wide.unit = 20;
      return { node, weight: new Spring(1, GROW), chip, tint: chip.firstElementChild as HTMLElement, heart: chip.lastElementChild as HTMLElement, wide, mine: new Spring(0), beat: new Spring(1, { stiffness: 420, damping: 16 }), voters: [], x: 0, y: 0, w: 0, h: 0 };
    });
    this.draw();
  }

  /** The photo under a point of the album. */
  under(x: number, y: number) { return this.shots.findIndex((s) => x >= s.x && x < s.x + s.w && y >= s.y && y < s.y + s.h); }
  votes(i: number) { return this.shots[i].voters.filter((v) => v.on.target === 1).length; }
  get winner() { return this.shots.reduce((best, _, i) => this.votes(i) > this.votes(best) ? i : best, 0); }
  voteOf(who: string) { return this.shots.findIndex((s) => s.voters.some((v) => v.who === who && v.on.target === 1)); }

  /** One person, one photo: a second vote moves the first one, the same vote again takes it back. */
  vote(who: string, i: number, at?: { x: number; y: number }) {
    const before = this.voteOf(who);
    if (before >= 0) for (const v of this.shots[before].voters) if (v.who === who) v.on.to(0);
    if (before !== i) {
      const s = this.shots[i];
      let v = s.voters.find((q) => q.who === who);
      if (!v) {
        v = { who, node: avatar(this.faces[who], FACE), on: new Spring(0, { stiffness: 330, damping: 20 }), x: new Spring(0, { stiffness: 260, damping: 26 }) };
        v.x.unit = 20;
        s.chip.append(v.node); s.voters.push(v);
      }
      if (at) this.fly(i, at, v); else { v.on.to(1); s.beat.velocity = 5; }
    }
    this.arrange();
  }
  private fly(shot: number, { x, y }: { x: number; y: number }, v: Voter) {
    const node = el('bigheart', this.root, heart(64)), pop = new Spring(0, { stiffness: 420, damping: 19 }), go = new Spring(0, { stiffness: 210, damping: 27 });
    pop.to(1);
    this.flights.push({ node, shot, x, y, pop, go, age: 0 });
    v.on.to(1);
  }
  private arrange() {
    for (const s of this.shots) {
      const on = s.voters.filter((v) => v.on.target === 1), n = on.length;
      s.weight.to(1 + 3.3 * (1 - Math.exp(-n / 2.1)));
      s.wide.to(n ? 30 + 4 + FACE + STEP * (n - 1) : 30);
      s.mine.to(on.some((v) => v.who === 'w') ? 1 : 0);
      on.forEach((v, k) => { if (v.on.value < 0.01) v.x.set(k * STEP); else v.x.to(k * STEP); v.node.style.zIndex = String(9 - k); });
    }
  }

  get resting() { return !this.flights.length && this.shots.every((s) => s.weight.resting && s.wide.resting && s.mine.resting && s.beat.resting && s.voters.every((v) => v.on.resting && v.x.resting)); }
  step(dt: number) {
    for (const s of this.shots) { for (const q of [s.weight, s.wide, s.mine, s.beat]) q.step(dt); for (const v of s.voters) { v.on.step(dt); v.x.step(dt); } }
    for (const f of this.flights) {
      f.age += dt; f.pop.step(dt);
      if (f.age > 0.34) f.go.to(1);
      f.go.step(dt);
      if (f.go.value > 0.985 && f.go.target === 1) { f.node.remove(); this.shots[f.shot].beat.velocity = 7; f.age = -1; }
    }
    this.flights = this.flights.filter((f) => f.age >= 0);
  }

  draw() {
    const { shots, rows, width, height } = this, room = height - GRID * (rows.length - 1);
    // A row is as tall as the middle weight of its photos asks for, a photo is as wide as its own weight asks for.
    const mean = rows.map((r) => r.reduce((a, i) => a + shots[i].weight.value, 0) / r.length), all = mean.reduce((a, b) => a + b, 0);
    let y = 0;
    rows.forEach((r, k) => {
      const h = k === rows.length - 1 ? height - y : room * lerp(1 / rows.length, mean[k] / all, 0.86), w0 = width - GRID * (r.length - 1), sum = r.reduce((a, i) => a + shots[i].weight.value, 0);
      const share = r.map((i) => Math.max(LEAST, w0 * shots[i].weight.value / sum)), fix = (w0 - share.reduce((a, b) => a + b, 0)), big = share.indexOf(Math.max(...share));
      share[big] += fix;
      let x = 0;
      r.forEach((i, q) => {
        const s = shots[i], w = q === r.length - 1 ? width - x : share[q];
        Object.assign(s, { x, y, w, h });
        s.node.style.transform = `translate(${x.toFixed(2)}px,${y.toFixed(2)}px)`; s.node.style.width = `${w.toFixed(2)}px`; s.node.style.height = `${h.toFixed(2)}px`;
        x += w + GRID;
      });
      y += h + GRID;
    });
    shots.forEach((s, i) => {
      const landed = !this.flights.some((f) => f.shot === i && s.voters.filter((v) => v.on.target === 1).length === 1), some = Math.max(0, ...s.voters.map((v) => v.on.value)), fly = this.flights.find((f) => f.shot === i), a = landed ? some : some * smooth(clamp((fly!.go.value - 0.45) / 0.5));
      s.chip.style.opacity = String(clamp(a * 1.5)); s.chip.style.visibility = a < 0.004 ? 'hidden' : '';
      s.chip.style.transform = `scale(${(0.5 + 0.5 * Math.max(0, a)).toFixed(4)})`; s.chip.style.width = `${s.wide.value.toFixed(2)}px`;
      s.tint.style.opacity = s.mine.value.toFixed(3);
      s.heart.style.transform = `scale(${s.beat.value.toFixed(4)})`; s.heart.style.opacity = fly && !landed ? '0' : '1';
      for (const v of s.voters) { v.node.style.transform = `translate(${(27 + v.x.value).toFixed(2)}px,4px) scale(${Math.max(0, v.on.value).toFixed(4)})`; v.node.style.visibility = v.on.value < 0.01 ? 'hidden' : ''; }
    });
    for (const f of this.flights) {
      const s = shots[f.shot], g = smooth(f.go.value), x = lerp(f.x, s.x + 8 + 15, g), yy = lerp(f.y, s.y + s.h - 8 - 14, g) - 26 * Math.sin(Math.PI * g), k = f.pop.value * lerp(1, 0.25, g);
      f.node.style.transform = `translate(${(x - 32).toFixed(2)}px,${(yy - 32).toFixed(2)}px) scale(${Math.max(0, k).toFixed(4)}) rotate(${(-14 * (1 - f.pop.value) + 6 * Math.sin(Math.PI * g)).toFixed(2)}deg)`;
    }
  }
}

