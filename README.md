# Three Ways

Point it at a site or product. Get three genuinely different, working versions and one
connector page that links to all three. It asks the model for the best work it can do and
counts an ordinary website as a miss, so it doubles as a benchmark.

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="example/connector-page.jpg">
  <img src="example/three-versions.webp" alt="Three versions of one bike-shop product, playing side by side: a rider sews itself together from loose threads, paper tickets fold into planes and draw a bicycle in the sky, and name tags flip on a bent wheel until it runs true">
</picture>

One invented product, three answers, all plain HTML, CSS and JavaScript. No stock pictures, no
templates: every stitch, fold and spoke is drawn by the code. [See how to run it](#see-the-example).

## Install in Claude Code

```bash
git clone https://github.com/Navigata1/three-ways ~/.claude/skills/three-ways
```

If Claude Code is already open, restart it. To update later, run
`git -C ~/.claude/skills/three-ways pull`.

## Use it

```text
/three-ways ~/Projects/my-site site local
/three-ways https://example.com both staging
```

Or say it plainly: "Reimagine this landing page three ways."

- `site`, `workspace` or `both` sets what gets redesigned.
- `local` builds it on this machine. `staging` also pushes one branch per version for preview
  links. The live site is not touched either way.

**It spends freely.** The skill runs at maximum effort and makes several passes, so a run is long
and uses a lot of your plan. To spend less, change `effort: max` in `SKILL.md` to `high`.

**With any other assistant** that can write and run code, paste [`PROMPT.md`](PROMPT.md).

**To compare models**, follow [`references/showcase.md`](references/showcase.md): the setup,
the run log and the scorecard.

## See the example

Fettle is an invented product: it tells the owners of bikes in repair what is happening before
they have to ask. From this folder:

```bash
npx http-server example/site -p 4173
```

Then open http://localhost:4173. In each version, press the owners' names until nobody is left
wondering, then scroll.

![The connector page: three panels named Loose Ends, Paper Trail and True](example/connector-page.jpg)

- **Loose Ends** is embroidery. An owner left wondering is a loose thread; telling them sews that
  part of the picture.
- **Paper Trail** is folded paper. The page itself arrives as a plane, and every ticket you send
  folds up, flies off and draws in the sky.
- **True** is a steel wheel. Loose spokes bend the rim and the headline with it; telling the owners
  pulls both straight. Turn the sound on.

## What is inside

| | |
|---|---|
| [`SKILL.md`](SKILL.md) | the whole process, from brief to delivery |
| [`references/`](references) | finding three ideas, building, critique, model showcase |
| `scripts/chooser.mjs` | turns `three.json` into the connector page |
| `scripts/film.mjs` | records a version as an MP4 or a picture, frame by frame (needs Playwright and ffmpeg) |
| `scripts/check.mjs` | films each opening, tries four window sizes and a phone's notch, lists measurable problems (needs Playwright) |
| [`example/`](example) | the invented product, its brief and its three versions |

## Tests

```bash
node --test tests/chooser.test.mjs example/site/shared/desk.test.mjs
```

The example uses three.js (MIT) and six fonts (SIL Open Font License); see
`example/site/shared/LICENSES.txt`.
