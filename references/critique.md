# Critique and check

## Motion critique

Look at the recorded frames of each version and answer in writing:

1. **Opening.** Is there a frame in the first second you would print? Does it end on a
   readable headline? If the page simply appears, there is no opening yet.
2. **Payoff.** Cover the text. Can you see that the core event happened? Does the *whole*
   picture respond, or only a button?
3. **Between.** Does each section or screen grow out of the last one?
4. **Rest.** Is anything moving that means nothing? Stop it. Constant drift tires people and
   hides the movement that matters.
5. **Weight.** Do things have mass: a little anticipation, a settle, a sound shape in time?
   Even speeds from start to end look mechanical.
6. **The ten-second test.** What would a stranger say this product does?

Fix the weakest answer first, in every version, before polishing any strong one.

## Raise it

Once nothing is broken, the version is competent, which the bar counts as a miss. For each one:

1. Lay its frames beside the best work you know of that tried something similar. Write the three
   differences a stranger would notice.
2. Build the biggest one. Record again and compare the two recordings.
3. Repeat. Stop when a stranger could not tell them apart, and not before.

Where a strong first build is usually still ordinary: every section after the first; light and
shadow that do not agree; one plastic-looking surface for everything; type at default sizes and
spacing; numbers and lists that ignore the idea; a phone layout that is the desktop, cropped; an
ending that just stops.

## Independent check

Give the reviewer this, with the brief and the address, and nothing about what you think:

> Use every control on every page as a customer would, at 1440x900, 820x1180, 390x844 and
> 844x390, then again with the keyboard only, then with reduced motion. List what is broken,
> confusing, covered, cut off or untrue against the brief's facts. For each: page, size,
> steps, what you saw, how serious. Do not suggest new features.

## What these checks have caught before

Look for these yourself first.

- **Tablet and sideways phone.** Versions are built at desktop and phone width; the sizes
  between them break most often.
- **Focus lost.** The thing that had the keyboard disappears after an action, and focus falls
  to the top of the page. Send it to what took its place.
- **Undo during motion.** Undo pressed halfway leaves a ghost, or the picture and the numbers
  disagree. Drag, then press Escape or let go outside the window.
- **Pictures over controls.** A canvas or a hanging, swinging or oversized box lies over a
  button. Sometimes it only hides the words; sometimes it also takes the tap. Look at every
  control in every state of the picture, not only the first.
- **A payoff that leaves.** The thing the visitor changed moves out of view and the picture is
  simply emptier. Follow it, or show where it went.
- **A picture that contradicts the state.** A dial reads "good" while something is still open.
  Step through every state and compare what the picture says with what the numbers say.
- **Links that hide the payoff.** "Open the desk" scrolls the buttons to the top edge and the
  picture they change out of sight. Follow every such link, at every size, and stop where both
  are in view.
- **Fixed positions in a longer page.** Movement tied to window heights drifts when a section
  grows on a small screen. Tie it to the section's real position.
- **Buttons that move.** A label changes length and the button shifts under the finger. Lay
  out every state in the same space so the longest sets the size.
- **Messages covering controls.** Find one place where a confirmation never hides anything.
- **Phone address bar.** It hides on scroll and fires a resize; the picture jumps. Ignore small
  height changes.
- **Things in the way.** A tree, post or label between the camera and its subject.
- **Words for a picture that is not there.** "Drag the red one" on the version without
  graphics.
- **Openings that replay** on every return to the home page, or trap the first scroll.
- **Borrowed facts.** A number, quote or customer the original site never claimed.

## Automated part

`node scripts/check.mjs <base-url> --pages /,/one,/two,/three --out three-ways/shots`

It needs Playwright (`npm i -D playwright`, then `npx playwright install chromium`). It exits
with 1 when it finds a problem. It does not judge looks, it cannot see a drawing that hides
words, and Chromium passing says nothing about Safari or a real phone: say so when you deliver.
