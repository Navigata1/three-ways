# Building a version

## Reach

- Choose the technique the idea deserves, not the one you know best: a shader, a real 3D place,
  simulated string, cloth or water, drawn animation, type that moves, sound. One done fully
  beats four done halfway.
- Build a rough version of the hardest part first. If it works, the rest is safe. If it does
  not, there is still time for another way to the same idea.
- You remember an older web. Look up what browsers and libraries can do today before settling
  for less.
- Make it hold up close. Light comes from one place and everything obeys it; paper, metal and
  skin do not share a surface; type is set by eye, not left at its defaults.

## Structure

- Real text in real HTML over the picture. Search, selection, translation, zoom and screen
  readers then work, and the page still says something if the picture fails.
- Keep the picture's engine apart from the page. The engine takes state in (`set`, `shoot`)
  and sends events out (`onPick`, `onDrop`). It never decides what is true; the shared
  `reduce` does.
- Run animation on seconds, not frames, so 60 Hz and 120 Hz screens match. Any movement can
  be interrupted halfway and continues from where it is.
- One main curve and two or three durations per version, reused everywhere, make it feel like
  one hand made it.

## Opening

- Stage it in two or three beats that end on the readable headline, within about three seconds.
- The first scroll, tap or key finishes it at once. Nobody waits for an intro.
- Do not replay it on returning from another screen; use a shorter one.

## Composition

- Frame the picture for the space the text leaves. Measure the panels and move the camera or
  crop. Guessing with fixed offsets breaks at the next window size.
- Give an upright phone its own framing. Shrinking the desktop one leaves a stripe.
- Check that headline text keeps its contrast at every moment of the motion, not only at rest.
- Labels attached to moving things must avoid the panels and each other.

## Weight

- Cap the drawing resolution (device pixel ratio of 2, less on small screens). Stop drawing
  when nothing moves, when the tab is hidden and when the picture is off screen.
- Load the picture's engine after the text is visible.
- Serve fonts from the site itself. Two families is usually enough.

## Always

- Every action works by keyboard, with a visible focus ring. Dragging always has a button or
  menu that does the same thing.
- Tap targets at least 44 px, no text under 12 px, no sideways scrolling at 320 px.
- With `viewport-fit=cover`, pad the sides and the top by `env(safe-area-inset-*)`, or a phone's
  notch covers the words.
- `prefers-reduced-motion`: the finished picture, no travel, same information.
- No WebGL: a still background, and any wording that mentions dragging or colors changes too.
- Color never carries a meaning alone; the words say it as well.
- Undo for anything the visitor changes, and a way to start over.

## Fencing it off in a framework project

Next.js, as one example:

- Layout for `/reimagined`: `robots: { index: false }`, and `notFound()` unless the app is in
  sample mode.
- On a staging branch only, a redirect from `/` to that version, wrapped in
  `process.env.VERCEL_ENV === "preview"` so a merge can never change the live home page.
