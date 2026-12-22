# atar's brief, condensed by the lead (22 Dec 2026)

Goal: two original characters join the portfolio. Tirta replaces the clickable Clay figure on the island. Logi
becomes an animated tour guide for the whole page. Interactive, funny, carefully directed, extremely light.
Performance comes first. Implement, test in a browser, look, refine.

## Tirta (island)
- Use the supplied `tirta.glb` (clips Idle, Talk, Walk, Wave, PointRight, PointLeft, Happy, Surprised; faces
  neutral, happy, shock, worried, angry; blink; mouth). Helper `tirta.js` is a reference, not a requirement.
- Replace Clay in the island. Keep click, hover, discovery and the info card (Emang Sengaja). Remove Clay code.
- Same renderer and scene. Load only runtime assets. Not the zip, not the demo, no iframe.
- Behaviour: stands with breathing and blinks. Notices the cursor nearby and turns a little. Hover: smiles and
  waves. Click: reacts, says a short line, shows the project card.
  Lines: "Hey! I'm Tirta." / "I usually live inside animations." / "Apparently, I work here now."
  Repeated clicks: 1 greeting, 2 happy, 3 slightly confused, 5 surprised with
  "You know I can see you doing that, right?" Cooldowns so animations never restart wildly. Touch must work.
- Visual QA: ground contact, scale, lighting, shadow direction, materials, faces, blending, orientation, no
  intersection with island objects, hitbox, day and night, camera framing.
- The helper turns off frustum culling and turns on shadows for every mesh: review, keep skinned mesh visible,
  prefer a cheap contact shadow over real time shadows.
- Also check: cases where the hero shows but the island or characters do not render. WebGL init, asset loading,
  fallback, runtime errors.

## Logi (whole page)
- Use the original character, do not redesign. He is aware he is in a website.
- Headings are platforms, section edges are ledges, screenshots are surfaces, timeline markers are stepping
  stones, the footer is his last stop. Continuous presence. Not a mascot parked in a corner.
- Scroll reactions: slow = walks, looks around, points, explains. Normal = runs and jumps between sections.
  Fast = cannot keep up, loses balance, falls to the next platform. Extreme = exaggerated freefall, panic, safe
  landing near the visible section. Up = looks up, climbs, jumps up. Stop = finishes naturally, recovers, idles.
  Fast direction change = brakes, turns, follows. Dock jump = fast travel, appears at the right place.
  Never wait for Logi, never lock or slow scroll.
- 30 animations, listed in PLAN.md, each with real acting. Suggested timing to tune by eye: anticipation
  100 to 180 ms, small jump 300 to 450, normal 450 to 650, large 600 to 850, landing squash 70 to 120, recovery
  150 to 260, comic pause 300 to 700. No elastic easing everywhere.
- State machine with states IDLE, INTRO, WALK, RUN, ANTICIPATE, JUMP, FALL, PANIC, LAND, RECOVER, CLIMB, EXPLAIN,
  INTERACT, REST, FAST_TRAVEL, HIDDEN. Track section, target, direction, smoothed velocity, clip, ground, landing
  target, position, facing, history, dialogue history, cooldowns. Time based, clamped dt, no 60 fps assumption.
  If scroll skips sections, drop the queue and resolve the newest destination with a believable recovery.
- Anchors from the real DOM: `data-logi-ground`, `data-logi-edge`, `data-logi-landing`, `data-logi-target`,
  `data-logi-safe-zone`. Places: hero type, hero baseline, island intro, each band heading and preview (Menaut,
  Kaigo, Warkop, Kodemeja, Mellogang), More things I built, edit timeline, experience timeline, contact, footer.
  Measure, cache, re measure on resize, font load, image load, breakpoint, rotation (ResizeObserver, visibility).
  Do not read every section's rect every frame. Feet on the surface. No clipping, no landing inside text, no
  vanishing behind sections. Mind the fixed dock at the bottom.
- Dialogue: short English lines in small hand drawn bubbles (Sketsa Logika style), not a chat window. Context,
  cooldowns, reading time, dismissible, never over titles, links, screenshots, nav. Do not repeat a line when the
  visitor scrolls back a little. Lines:
  Hero: "Hey, I'm Logi." "I'll show you around." "Try not to scroll too fast." Intro pointing at the name:
  "That's Wyna. I work here too. Apparently."
  Menaut: "Wedding invitations, but everyone gets their own link." "And yes, it knows Balinese auspicious dates."
  Kaigo: "Learning Japanese for caregiving?" "This one's for Indonesian learners." "Don't ask me to read that
  kanji yet." After the accidental landing: "Yep. Totally planned."
  Warkop: "A real family warung in Bedugul." "Can we stop here? I'm hungry."
  Kodemeja: "Scan. Order. Pay." "Then the kitchen gets your order."
  Mellogang: "Web development meets video production." "Okay, everybody. Action!"
  More projects: "He builds a lot of things." "I've lost count."
  Sketsa Logika: "Hold on." "THAT'S ME." "WAIT. That's me." "That's literally my origin story."
  Experience: "He's been busy." "I need a break."
  Contact: "Want to work with Wyna?" "He's pretty good at replying." "I'll leave you two alone."
  Fast scroll: "WAIT." "TOO FAST." "I WAS STILL EXPLAINING." After landing: "I'm fine." "That was intentional."
  Scrolling up: "Forgot something?" "We're going back?"
  Meeting Tirta: "She has one more dimension than me." Sign after repeated fast scrolls: "PLEASE."
- Sound, playful and original, short: footsteps, running steps, jump prep, jump whoosh, falling whistle, comic
  panic, soft landing, heavy cartoon landing, glasses adjust, paper rustle, envelope open, notebook open, pencil,
  realization chime, stomach growl, camera shutter, clapperboard, QR scan, order confirmed, celebration, confused,
  tired sigh, sleeping, waking, return flight. Short vocal reactions: "Hup!" "Eh?" "Wah!" "Whoa!" "Oof!" "Hmm."
  "Aha!" "Yosh!" Toggle by the user, respects autoplay rules, starts only from an explicit interaction, saved
  preference, cooldowns, few voices at once, shared buffers, lazy loading, smooth gain, cleanup, one AudioContext.
  No spam on aggressive scroll. Portfolio video sound has priority: duck Logi while a video plays.
- Sizes to start from: desktop 100 to 145 px tall, tablet 80 to 110, phone 60 to 90. Never cover descriptions,
  buttons, important screenshots, navigation, contact info, timeline controls, safe areas. Touch scroll stays
  natural. Tap Logi for a reaction. Nothing decorative captures pointer events.
- Controls: a small unobtrusive control with Show Logi, Hide Logi, Sound on/off, reduced motion, tied into the
  existing Motion control where it fits. `prefers-reduced-motion` gets a calm version with static or minimal
  poses. Site fully usable without WebGL or animation. No information only in mascot dialogue. No screen reader
  chatter on scroll. Keyboard navigation intact.
- Easter eggs, rare: fast scroller sign "PLEASE."; night mode = looks around, tiny flashlight; day mode = covers
  eyes; scrubbing the video playhead = balances on it, dizzy if dragged fast; Logi waves at Tirta, she waves
  back, "She has one more dimension than me."; inactivity = sits and dozes, wakes and catches up (no CPU burned
  while idle); at Sketsa Logika he points at his own video.
- QA list: cold and warm load, slow, normal, very fast and reverse scroll, rapid direction changes, dock
  navigation, timeline dragging, hash navigation, back and forward, refresh mid page, tab return, resize,
  rotation, day and night, clicking Tirta, clicking Logi, repeated interactions, sound toggle, reduced motion,
  WebGL failure, slow assets, missing assets. Look for floating feet, wrong landings, clipping, broken poses,
  late queues, duplicate listeners, leaks, stacked sound, layout shift, scroll jitter, long tasks, console
  errors. Measure before and after: LCP, CLS, interaction latency, JS size, main thread, frame times, dropped
  frames, memory, initial transfer, long tasks, desktop and mobile.
- Deliverables: Tirta integrated, Logi integrated, 30+ animations, source files, state machine, anchors,
  dialogue, sound library, mobile, reduced motion, a development only lab page to play every animation and
  expression (off in production), desktop and mobile recordings, before and after numbers, QA report, limits.
- Reversible workflow. No breaking change to production without atar's OK.
