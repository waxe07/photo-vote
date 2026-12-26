import blue from '../assets/blue.webp';
import hannah from '../assets/hannah.webp';
import julia from '../assets/julia.webp';
import leo from '../assets/leo.webp';
import lobby from '../assets/lobby.webp';
import me from '../assets/me.webp';
import peach from '../assets/peach.webp';
import red from '../assets/red.webp';
import tomas from '../assets/tomas.webp';
import yellow from '../assets/yellow.webp';

export const IMAGES: Record<string, string> = { blue, red, yellow, peach, hannah, julia, leo, lobby, me, tomas };
/** Height of a photo in the history, the width is always 300. */
export const HEIGHTS: Record<string, number> = { album: 300 };
/** The part of the photo that has to stay in sight when the photo is cut. */
export const FOCUS: Record<string, string> = { blue: '50% 88%', red: '50% 60%', yellow: '50% 70%', peach: '50% 50%' };

export function avatar(id: string, size: number) {
  const node = document.createElement('div');
  node.className = 'avatar';
  node.style.cssText = `width:${size}px;height:${size}px;background-image:url(${IMAGES[id]})`;
  return node;
}
