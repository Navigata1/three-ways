---
name: three-ways
description: >-
  Reimagine a landing page, a product workspace, or both as three genuinely different
  versions, each pushed as far as the model can take it, plus one connector page that links
  to all three so the owner can pick. Use for "three versions", "three ways", "three options
  for my site", "reimagine this landing page", "redesign it from the ground up and show me
  options", or a model showcase built on a redesign. Not for small restyles, bug fixes, or a
  single-direction redesign.
when_to_use: >-
  Use when someone points at an existing site, repository, URL or product description and
  wants to see different directions before choosing one. Also use to continue such a run:
  polishing the three, publishing staging links, or merging the winner.
argument-hint: "[site folder, repo or URL] [site | workspace | both] [local | staging]"
effort: max
metadata:
  version: "1.2.0"
---

# Three Ways

Take one product and answer "what could this be?" three times. Each answer is a complete,
clickable version built on its own idea. A connector page shows the three side by side.

## The bar

**This is a benchmark of the best work you can do. A clean, competent, ordinary website is a
failing result.**

Use everything: full effort, every tool you have, as many passes as it takes, without stopping
to ask whether to continue. Make each version the most ambitious thing you can truly finish,
the kind of site people replay and send to a friend. Build it for this product alone, with the
same craft in every section, every screen and on a phone as in the opening.

Your first working build is the draft. Look at it, name what the best studio in the world would
still change, build that, and repeat until a pass makes no difference anyone would see.

Ambition never costs truth, readability, speed or access. If you cut something, say so.

The test: someone who sees one version for ten seconds can say what the product does, and
describe the version to a friend without mentioning its colors.

## 0. Settle the job

This file is enough to do the work. When the files beside it are available, read them at the
step that names them. `references/`, `scripts/` and `example/` are inside this skill's own
folder, so run the scripts by their full path from the project you are working on.

Take these from the request, and choose the default instead of asking when one is missing:

| Input | Default |
|---|---|
| Source: folder, repository, URL or description | the current project |
| Scope: `site`, `workspace` or `both` | `both` if a signed-in product exists, else `site` |
| Delivery: `local` or `staging` | `local`; `staging` only if they asked for links or a push |

State your reading in one line and start. Ask only if you cannot tell which product is meant.

Check the machine before promising anything: free disk, runtime version, whether the project
builds and runs. If something would block the work or lower its quality, say what it is and
what would fix it.

Work in a new branch or a new folder. The live site, its deploy settings and the person's
uncommitted files stay as they are.

## 1. Learn the product

Run it and look at it, on desktop and phone. Read its copy and its code. Then write a brief
of at most one page, in `three-ways/brief.md`:

- **What it does**, in one sentence a customer would say.
- **Who it is for**, and the moment they need it.
- **The core event**: the one thing that happens over and over that the product exists for
  (a lead gets answered, a bike gets fixed, a class fills up).
- **The live state**: what is good, what is bad, and what changes one into the other.
- **Facts**: every claim, number, price, legal line and link on the current site. This list
  is closed. No version may state a fact that is not on it.
- **Keep**: logo, name, required legal text, working routes, sign-in.

If the product has regulated or legal wording ("ready", "certified", "compliant"), carry it
over exactly. Rewording it can turn a true sentence into a false one.

## 2. Find three ideas

Read `references/directions.md`.

An idea is a sentence of this shape: **"The product is a ___. When ___ happens, ___."**
For a bakery's pre-order page, where the core event is somebody claiming a loaf:

- *Proof*: the product is rising dough. When a loaf is claimed the dough swells, and at the
  brim the oven opens.
- *Flour*: the product is a floured bench. When a loaf is claimed a finger writes the name, and
  collecting it sweeps the name away.
- *First Tray*: the product is the first tray of the morning. When a loaf is claimed it is
  wrapped, tied and set on the sill.

Write down at least eight candidates, then keep three that pass all of these:

1. **It carries the core event.** The good state and the bad state look different, and the
   person's own action moves the picture between them. A backdrop fails this test.
2. **It survives losing its colors.** Described in black and white, it is still itself.
3. **It is not one of the other two.** The three differ in *all* of: the world shown, how it
   is made (for example a shader surface, a 3D scene, paper and type, a drawn map), the
   mood, the typeface, and how a person moves through it.
4. **It reaches the working screens.** You can say what the list, the detail and the numbers
   look like inside it.
5. **It is not the first thing any model would draw.** Dark page with a purple glow, floating
   glass cards, particles, a globe, a gradient blob, cream paper with a serif and terracotta:
   drop these unless the product itself calls for them.
6. **It is a stretch.** It has one moment people would record and send to a friend, and no
   template could give you that moment.

Name each with one or two real words. Tell the person the three ideas in one sentence each,
and carry on building. They can redirect you while you work.

## 3. Build the shared part once

- **One sample dataset and one set of rules.** Write a pure `reduce(state, action)` with the
  product's real actions, undo and reset, and use it in all three versions. The versions then
  differ only in design, and the numbers agree everywhere. Give it a few unit tests.
- **Sample data only.** Say so on screen ("Sample workspace, kept in this browser. Nothing is
  sent."). No version calls a live service or holds a live key.
- **Fence it off.** Everything lives under one path such as `/reimagined`, is marked
  `noindex`, and returns 404 in production.

## 4. Build each version, one at a time

Read `references/build.md`. Finish one before starting the next, so each gets full attention,
and start each with its hardest part. Use the project's own stack when there is one; otherwise
use plain HTML, CSS and JavaScript.

Every version has:

- **An opening.** The first three seconds are staged: something arrives, settles and leaves
  the headline readable. It is the most common thing missing from a first build.
- **A payoff.** The core event, done by the visitor's own hand, changes the whole picture.
- **Movement between places.** Screens and sections travel into each other in the version's
  own way. A plain cut or fade is a missed chance.
- **Its own words.** Rewrite the copy in the idea's voice, using only facts from the brief.
  Read it aloud. If a sentence needs the picture to make sense, rewrite it.
- **Working screens**, if the scope includes the workspace. Every control does something.
- **A calm version.** With reduced motion on, or with no WebGL, all content and every action
  still work.

## 5. Build the connector page

One page, three equal panels: a real picture of each version, a few silent seconds of its payoff
that play when someone points at it, its name in its own typeface, its one-sentence idea, and
links to its site and workspace. Nothing on it ranks the three.

`node scripts/chooser.mjs three.json <outdir>` makes a static one; `example/three.json` shows
the format. `node scripts/film.mjs <address> <file.mp4|file.jpg>` records the films and pictures
from the finished versions, smooth even on a slow machine. In a framework project, build the same
page as a route. Link back to it from each version's footer, and put
`@view-transition{navigation:auto}` in each version's CSS, so that its panel opens into the page.

## 6. Critique it, raise it, have it checked

Read `references/critique.md`. In this order:

1. **Record and look.** `node scripts/check.mjs <base-url> --pages /,/a,/b,/c` films each
   opening frame by frame, takes four window sizes, and reports errors, sideways scrolling,
   small text and small tap targets. Open the pictures. A clean report on an ugly page is
   still an ugly page.
2. **Fix what falls short.** Write it down for each version first, weakest point on top.
3. **Raise it.** For each version, build the biggest change the best studio in the world would
   still make. Record again and compare. Repeat until a stranger could not tell the two
   recordings apart.
4. **Independent check.** Give a fresh reviewer (a subagent if you have one, otherwise a new
   pass from the brief alone) the brief and the running pages, without your opinion of them.
   Ask it to use every control, on every size, and to list what breaks.
5. **Fix and recheck** until a round finds nothing serious. Then run the project's own tests
   and production build once.

## 7. Deliver

**Local:** give the address of the connector page and the one command that starts it again.

**Staging:** only when asked. First confirm that preview builds use sample data and carry no
live keys. Push one branch per version (`staging/<name>`) whose preview opens on that version,
with that redirect limited to preview builds. Click through the deployed links, and say
whether they are open to anyone who has them.

In the message: the links, one sentence for each version, what you checked, what you cut or did
not check (a real phone and Safari are the usual gaps), and which one you would pick and why.

## 8. After they choose

People rarely want one version whole. Ask which one wins **and what to keep from the other
two**: a sentence, a screen, a moment. Then make the winner the real page, bring those pieces
over in the winner's voice, connect live data, and leave the other two on their branches.

## Using it to compare models

Read `references/showcase.md` for a fair setup: a fixed brief, one prompt, a run log and a
scorecard that viewers can follow.
