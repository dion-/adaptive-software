# Manifesto

Adaptive software is software that an agent keeps improving on a schedule. The agent reads usage data and feedback, picks something to change, builds it, checks it works, ships it, and writes up what it did. The owner reads the write-ups and steps in when they disagree.

We ran this loop on a small consumer app for a few weeks in late 2026. The rules below are the ones we ended up with. Most of them were added after something went wrong, so each one comes with the reason.

## 1. Show every decision and let the owner undo it

The loop ships changes without asking first. Each change gets a card on the decisions page with screenshots, a short reason and a chart if there is a number to watch. The owner can undo any card from their phone.

Asking before every change made the owner the bottleneck. What the owner actually needed was to see what was happening and be able to stop it.

The decisions page enforces short text: titles are capped at 70 characters and reasons at 300.

## 2. Every run ships something

A run can ship a feature, part of a feature, a fix, a new metric, a revert or a marketing post. A run that ships nothing has to say why, and the page marks it in red.

The first scheduled run looked at the numbers and changed nothing. The first version of the instructions encouraged that: it praised careful runs, capped run time and preferred small changes. We removed all of that.

`adapt run` won't close a run with no shipped decision unless `--blocked` gives a reason.

## 3. Ship one visible change at a time

A run makes at most one change that users can see, and a screen gets no second change until the first has a verdict. Each visible change needs evidence that it's needed, a baseline number, and a test of the whole user journey.

Once the loop was told to always ship, it made 65 product changes in three days. Almost none of them were ever measured, a few were low quality, and with a small user base nobody could tell which ones helped.

`--surface` blocks a second visible change on a screen while the first is still being watched.

## 4. The owner decides what looks good

The loop can ship fixes, analytics, ordering changes and content from templates the owner has approved. Anything new on a screen, any redesign, and any new image or style for a public page waits for the owner to say yes.

Agents are good at checking whether something works and bad at judging whether it looks good. A promotional card went live with clip art on a muddy background. The agent that made it and the agent that reviewed it both passed it, because the only check was whether the text was correct.

## 5. Screens don't get busier

If a change adds something to a screen, it has to remove or merge something else on that screen. A second agent compares the before and after screenshots and only lets the change through if the screen is easier to understand.

Each change looked fine on its own. Together they kept adding rows and buttons until the screens were confusing.

## 6. The main agent coordinates and other agents do the work

The main agent reads the data, picks what to work on, reviews results and writes the decisions. Each individual change or investigation goes to a separate agent with a clear brief. If an investigation runs past 15 minutes without an answer, it gets written down and parked.

While the loop was being set up, the main agent spent a long time checking whether a card shuffle was random enough. That held up the loop itself, and the shuffle turned out to be fine.

## 7. Prove changes work with screenshots and numbers

Every change ends with before and after screenshots, a recording, or a measured number. The owner shouldn't have to test anything by hand.

## 8. Product and marketing happen together

Every run works on the product and on getting new users. A visible feature gets its own post, and the app should deliver what a post promises within a new user's first minute.

## 9. Keep questions to the owner short and few

At most three questions are open at a time. Each one is built all the way to the point where a single yes ships it. The loop doesn't wait for an answer; it moves on to other work.

## 10. Write down the owner's corrections

When the owner corrects how the loop works, the correction goes into `.adaptive/LESSONS.md` with the date, and every later run reads it. Every rule above started that way.

## What didn't change

Tests and checks always run. Facts come from a real source. No dark patterns, fake urgency or guilt-tripping. If a number goes up because users are being misled, the change gets reverted.
