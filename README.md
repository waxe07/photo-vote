# Photo vote: tap twice on the photo you like, and it grows

Someone sends a few photos and asks which one is better. Tap twice on the one you like.
It gets your heart and more room, and the others move aside. The more votes, the bigger the photo.

[![An album in a group chat, the yellow armchair has the most votes and is the biggest](Media/preview.jpg)](Media/demo.mp4)

* [Media/demo.mp4](Media/demo.mp4): the concept (1080×1080, 60 fps, loops)
* [Media/calm.mp4](Media/calm.mp4): the same story with an almost still camera
* [Media/interface.mp4](Media/interface.mp4): a plain screen recording, without the 3D phone

## Why

"Which one?" is asked in chats every day, and the answers are "the second one", "the left one", "no, the other yellow". Then somebody has to count.
A poll would help, but it has to be made separately, and the photos are usually already sent.

* **Tap twice** on a photo in the album. That is your vote.
* **Look at the album**: the biggest photo is winning. Small pictures under the heart show who chose it.
* **Tap twice on another photo**, and your vote moves there. Twice on the same one takes it back.

The size of the whole album stays the same, so the chat does not jump.

## Try it

Download [prototype.html](prototype.html) and open it in a browser, on a computer or on a phone. One file, works offline.

Build it yourself (Node 18+):

```sh
npm install
node build.mjs      # dist/photo-vote.html
```

## Status

This is a **working standalone prototype** in TypeScript: every gesture and animation in the videos runs from this code.
It is not wired into a Telegram client yet, that would be the next step.

The votes of the other people in the group are played by the prototype. The layout, the gesture and the counting are live.

## How it could plug into Telegram iOS

The prototype follows the metrics and behaviour of the official sources (`4334a025cfdf`, 30 Nov 2026).

| Step | What is already there |
|---|---|
| A vote | An ordinary reaction. Every photo of an album is already a message of its own, so it can have its own reaction |
| The album | `chatMessageBubbleMosaicLayout` places the photos. The votes become weights there |
| Two taps | Already send a reaction, now it goes to the photo under the finger and not to the whole album |

**What is open.** How the album looks when many photos have the same number of votes, and whether an album of ten photos needs a limit for the biggest one.
Older apps would show the reactions of the first photo only.

## Repository

| Path | What |
|---|---|
| `src/vote.ts` | The album: weights, votes, hearts, faces |
| `src/main.ts` | Gestures and the story of the prototype |
| `src/feed.ts`, `src/screen.ts` | Chat history, title bar, input field |
| `src/motion.ts` | Exact springs, finger velocity, scrolling with inertia |
| `src/glass.ts`, `src/liquid.ts` | The glass of the buttons |
| `src/chat.ts` | The conversation in the prototype |

## Good to know

* No libraries. The render loop sleeps when nothing moves.
* The conversation and the people are made up. The authors of the photos are in [PHOTOS.md](PHOTOS.md).
* The bubble shape is ported from Telegram iOS, the icons and the chat pattern come from its resources, so the code is under
  [GPL-2.0](LICENSE).

Concept and design: [@waxe07](https://t.me/waxe07)
