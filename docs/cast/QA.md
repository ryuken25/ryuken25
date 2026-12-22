# QA of the cast (Tirta and Logi)

Measured on the production export of this branch, served locally with gzip, in headless Chromium. Desktop is 1440x900, phone is the Pixel 7 profile. The machine has no GPU, so WebGL and raster work ran in software. Frame times here are therefore pessimistic, and no real phone was used.

"Before cast" is commit 00c127f, "as delivered" is fc5700f, "now" is this branch.

## Result per item

| Item | Result | Notes |
| --- | --- | --- |
| 1 Free ground, no covered text, no blocked taps | Pass when he stands, partial in flight | See "Overlap" |
| 2 Controller | Pass after fixes | See "Controller" |
| 3 Wave after coming home | Pass after fix | `returnGrab` then the whole of `returnArrive` |
| 4 Weight and critical path | Pass, with a caveat | First Logi chunk under 40 KB, total not smaller |
| 5 Tirta | Pass after fixes | See "Tirta" |
| 6 Reduced motion, persistence, keyboard, no JS, no WebGL, loop | Pass | See "The rest of the site" |
| 7 Fifty lab chains | Pass | All played, no clip had to be repaired |
| 8 CLS on phone | Not caused by the cast, not fixed | See "CLS" |

## Numbers

Lighthouse mobile, 5 runs, medians.

| | Before cast | As delivered | Now |
| --- | --- | --- | --- |
| Performance | 93 | 91 to 92 | 93 |
| Accessibility, best practices, SEO | 100, 100, 100 | not noted | 100, 100, 100 |
| FCP | 903 ms | not noted | 901 ms |
| LCP | 3227 ms | 3227 ms | 3226 ms |
| TBT | 27 ms | 34 ms | 26 ms |
| CLS | 0 | 0 | 0 |
| Speed Index | 2830 ms | 3132 ms | 2830 ms |
| Transfer | 510 KB | 572 KB | 513 KB |

The "as delivered" column comes from an earlier session of runs than the other two. In that session "before cast" had a TBT of 34.5 ms, so the TBT of the delivered build was not measurably worse here. The reported drop to 90 with a TBT of 140 ms was not reproduced as a median. An earlier build of this branch had two noisy runs at 114 and 139 ms.

What did show in the delivered build was one extra long task of 50 to 57 ms from the Logi chunk. Logi now loads after the first input, or 2.6 s after the page is ready, and then only when the browser is idle. Lighthouse stops watching before that, so its score no longer contains Logi at all. The work was moved off the critical path, it did not disappear.

Lighthouse desktop, 3 runs, medians.

| | Before cast | As delivered | Now |
| --- | --- | --- | --- |
| Performance | 99 | 99 | 99 |
| Accessibility | 97 | 100 | 97 |
| LCP | 623 ms | 621 ms | 621 ms |
| TBT | 0 | 0 | 0 |
| CLS | 0 | 0 | 0 |

The 97 is a contrast warning for light text of the night section, judged against a page background the 3D stage normally covers. It is in the build before the cast too.

Logi JavaScript, gzip -9.

| | As delivered | Now |
| --- | --- | --- |
| First chunk | 49,869 B | 39,870 B |
| Second chunk, loaded later | none | about 12 KB |

The total is about 2 KB larger than before. Only the first part is smaller.

Cost while scrolling, 4x CPU throttle. The controller takes about 1 ms a frame (median), 4 to 5 ms at p95 and 8 ms at worst. On desktop the p95 frame went from 16.8 ms without Logi to 50 ms with him, on the phone profile it was 50 ms either way. That is software raster, so real devices still need a look. Tirta's first draw was a long task of 300 to 330 ms, now 160 to 240 ms.

## Share of the time he is on screen

Stops every quarter of a viewport (scroll, rest, sample for 1.2 s).

| | As delivered | Now |
| --- | --- | --- |
| Desktop | 89.5% | 93.8% |
| Phone | 82.1% | 95.6% |

Steady scroll without stopping, in viewport heights a second.

| | As delivered | Now |
| --- | --- | --- |
| Desktop 0.3 / 0.7 / 1.5 | 92 / 91.6 / 75.3% | 95.2 / 96.1 / 77.2% |
| Phone 0.3 / 0.7 / 1.5 | 91 / 87.8 / 86.3% | 93.0 / 93.8 / 86.5% |

These are single runs. Phone at Mellogang is now 90% in the stop test and 70% at 0.3.

## Overlap

- Phone, 78 stops: 0 with his body over text, 0 with a bubble over text.
- Desktop, 76 stops: 2 body flags, both his feet 4 px behind the dock, and 1 bubble flag of 4 px against the line box of "Say hi".
- The steady runs also flag the big section names. Screenshots show him standing on top of the letters. The font's line box is taller than its glyphs.
- In flight he can pass over text for a moment. The phone recording has one such frame at Warkop.
- At a steady 0.3 on the phone one bubble ("I need a break.") was over a paragraph in one sample, as a year changed under it.
- The layer has `pointer-events: none`. Only Logi himself takes a tap.

## Controller

- Foot spikes. No fault found. The spikes came from reading the position before the controller had written it. Read after the frame, his feet stay on the ground. What the script still flags is fast falls and ground that is itself sticky (dock, pinned text).
- Brake and turn. They could not trigger as tuned. Now seen on desktop (code list and edits timeline) and brake on phone (code). Where a change of direction finds him already leaving, he jumps instead.
- Dizzy after a fast drag. Seen on phone after fast scrubbing and after dragging the story timeline. On desktop the edits timeline did not reach the "fast" threshold in the test, because frames took too long in software rendering.
- "Maximum update depth exceeded". Not reproduced in dev. The page was scrolled through, the timeline dragged and the scroll position jumped 40 times, on both sizes, with no React errors or warnings. No code was changed for this.
- He could vanish or panic while the story timeline was dragged. Fixed, he now rides the playhead.

## Tirta

Tested with a real pointer and with taps. Hover smile and wave, five lines in turn, the "Emang Sengaja" card, cooldown on repeated clicks and the night look all work. The tripod does not cover her in the first seconds. Fixed on the way: on a phone the second tap closed her own bubble at once, and bubbles could leave the window.

## The rest of the site

- Sound. No AudioContext before opt-in, and none after a reload until a gesture. The choice persists. Hiding Logi persists too.
- Menu. Works with Enter, Tab, Space and Escape, with a visible 3 px outline.
- Reduced motion. He is placed without travelling, and nothing moved between samples.
- No JS and no WebGL. Content is there, and Logi works on the flat page.
- Loop past Contact, hash links, refresh in the middle of the page and resize all pass.
- Asleep, he draws 0 frames in 4 s.
- `/logi-lab` and `/logi-lab/sfx` have an empty body in a production build without the flag.

## Lab

All 50 chains (a01 to a30, x01 to x20) were played in dev with the flag, and a sheet of each was checked by eye. No detached limbs, props off the hand, feet under the floor or hard pops into idle were seen, and there were no console errors. The sheets sample about every sixth frame. A script compared poses between sampled frames, and its flags were read as intended moves (jumps, impacts, the snap up in `lookDown`).

## CLS

Lighthouse reports 0. Scrolling the whole phone page at a steady 1.2 viewports a second gives 0.486 in all three builds, so the cast adds nothing. No shift had Logi as its source. The cause is the text panel on the phone, which changes height when the year changes in Experience. That was there before the cast and real visitors may be counted for it. Fixing it means reserving the height of the tallest year or moving the panel with a transform, which changes the design, so it was left alone.

One layout fault outside the cast was fixed. On phones the picture frames of Warkop and Mellogang had no size until the image loaded, and the page grew by about 500 px.

## Known limits and not measured

- No real phone, no GPU, no Safari or Firefox.
- INP and battery use were not measured.
- Synthetic touch scrolling did not work in this Chromium, so phone scrolls used wheel gestures on the phone profile.
- He is hidden for a moment around Warkop to Kodemeja on desktop while travelling, and at the very end where the big name fills the screen.
- Above about 1.5 viewports a second on desktop he falls behind, and he is on screen about three quarters of the time.
