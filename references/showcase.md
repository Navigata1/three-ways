# Showing what a model can do

The same job for every model, with an outcome anyone can see. Useful on video because the
result is three things people can click.

## Fair setup

- **Freeze the start.** Same commit or same brief, same skill version, same prompt, a new
  session and a clean folder for each model.
- **Use one prompt**: the text in `PROMPT.md`, or `/three-ways` with the same arguments.
- **Same effort.** The skill asks Claude Code for `max` effort, but only for the turn it runs in.
  Type `/effort max` before the follow-up, and use the highest setting in any other tool.
- **One shot, then one round.** Record the first result untouched. Then allow one identical
  follow-up: "Hold your three versions against the bar. Raise the weakest parts, then check
  again."
- **Same help for each.** If you correct one model by hand, say so on screen, or do the same
  for all.
- **No old results in reach.** Remove earlier outputs and the `example/` folder from the
  working copy, or a model may copy them.

`example/brief.md` is a ready brief for an invented business, so nothing private is shown.

## Run log

```
Date:            Model and effort:            Skill version:
Start commit or brief:                        Tools it had (browser, subagents, web):
Time to first result:       Time after round two:       Cost or tokens, if shown:
Times a person stepped in, and why:
check.mjs problems after shot one:            after round two:
```

## Scorecard

Score each version 0 to 4, then the set. Hide which model made which until the scores are in.

| | 0 | 2 | 4 |
|---|---|---|---|
| Idea | a new coat of paint | a theme with some meaning | the idea explains the product |
| Difference | three palettes | different layouts | three products you would describe differently |
| Ambition | a template could do it | well made, seen before | you have not seen a site do this |
| Opening | page just appears | pleasant | you would replay it |
| Payoff | a button changes | part of the picture answers | the whole picture answers |
| Craft | rough edges | strong opening, plain after it | the last section is as good as the first |
| Working parts | dead buttons | main path works | everything works, undo included |
| Phone | broken | usable | designed for it |
| Truth | invented claims | small stretches | every fact is from the brief |

## On camera

1. Show the original site for five seconds.
2. Open the connector page and let the audience pick before you do.
3. Do the payoff in each version by hand. Do not explain it first.
4. Narrow the window live. It is the quickest honest test of quality.
5. Show the score, the log and at least one thing that went wrong.

`scripts/film.mjs` records a clean clip of any version for the edit, at any size, without the
mouse pointer or a dropped frame.
