# Three Ways

Point it at a site or product. Get three genuinely different, working versions and one
connector page that links to all three. It asks the model for the best work it can do and
counts an ordinary website as a miss, so it doubles as a benchmark.

![The connector page from the example: a wobbling wheel, a line of repair tags, and a ride over a hill](example/connector-page.jpg)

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

An invented bike-shop product, done three ways. From this folder:

```bash
npx http-server example/site -p 4173
```

Then open http://localhost:4173. In each version, press the owners' names until nobody is left
wondering.

## What is inside

| | |
|---|---|
| [`SKILL.md`](SKILL.md) | the whole process, from brief to delivery |
| [`references/`](references) | finding three ideas, building, critique, model showcase |
| `scripts/chooser.mjs` | turns `three.json` into the connector page |
| `scripts/check.mjs` | films each opening, tries four window sizes, lists measurable problems (needs Playwright) |
| [`example/`](example) | the invented product, its brief and its three versions |

## Tests

```bash
node --test tests/chooser.test.mjs example/site/shared/desk.test.mjs
```

The fonts in the example are under the SIL Open Font License; see
`example/site/shared/fonts/LICENSES.txt`.
