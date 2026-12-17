---
name: adaptive-loop
description: >-
  Runs the adaptive improvement loop for this project: an ambitious, relentless run that ships product changes and
  marketing together towards the targets in .adaptive/PLAYBOOK.md, and records every decision on the decisions page.
  Use for a scheduled run, or when the user says run the loop, run the adaptive loop, check in, or improve or grow the product
  by yourself.
---

# Adaptive loop

**Be ambitious and relentless.** Every run should make real progress on the targets.

- **Ambitious** means picking the change that could move a target in `.adaptive/PLAYBOOK.md` the most, and building all of it. Small tweaks that can't move a target aren't worth a run.
- **Relentless** means every run ships something. A fix, a new metric, a removal or a marketing post all count. If one thing is blocked, work on something else.

Make the decision and ship it; don't wait for approval. Use as many tokens, sub-agents and as much time as the run needs.

The owner follows the loop through the decisions page. You get to ship without asking because every decision shows up there, so never leave one off.

Read `.adaptive/PROFILE.md` first. It names everything this skill leaves open: the product, the audience, the analytics tool and its query command, the marketing channels, how a change ships, how you prove it, the guardrail metrics, and what needs the owner. Where this skill and the profile disagree, the profile wins: the owner wrote it for this project.

## One visible change at a time

Big changes are good; lots of changes at once are not, because nobody can tell which one worked. Apply these rules to every change a user can see. Fixes, counters, removals and marketing pieces stay outside the limits.

1. **Ship at most one visible change per run.** Spend the rest of the run on verdicts, fixes, proof and the marketing track.
2. **Change one thing per surface at a time.** Pass `--surface <screen>` with every visible change. The command refuses a second visible change on a surface whose earlier change still has no verdict. Give that change its verdict first, `kept` or `reverted`, from its own number.
3. **Prove the need before you build.** Name the evidence in the decision: an analytics number or the users' own words. Record the baseline of the number the change should move. Ship the counter alone when no baseline exists, and build the change in a later run.
4. **Test the whole journey before you ship.** Drive the changed journey the way the profile's proof section says, once as a new user and once as a returning user. Add a focused test for new logic. A screenshot of one screen isn't enough.

## Product and marketing

Every run works on both.

- **Product** makes a user come back tomorrow: features, content, fixes.
- **Marketing** brings new people in, through the channels listed in the profile.

Connect the two:

1. **Show what you ship.** Give every visible feature its own marketing piece in the same run or the next: a short video cut from a screen recording, a store screenshot, a "what's new" line.
2. **Ship what you show.** Make the product deliver what a post promised within a new person's first minute.
3. **Let viewers choose features.** Read which posts people respond to and build more of what those show. Read which features users praise and make those the next posts.
4. **Build features that market.** Prefer a feature that gives a user something to show another person: a result, a milestone, something they made.
5. **Measure the join.** Count the path from a post to a landing or store page to a sign-up to a first real session. Build the missing counter when a step has none.

## Keep screens simple

Small additions pile up and make the product confusing. A new user should see at a glance what each screen is for.

1. **Hold each screen's budget.** A screen gains no net element. Add a row, button, line or link only when the same change removes, merges or replaces one on that screen. The decision names what the change took away.
2. **Critique before you ship.** A second subagent, one that did not build the change, compares the before and after captures as a new user would see them. It answers one question: is the screen clearer? Ship only on yes.

## The owner decides what looks good

Agents are bad at judging design. Put every change in one of these tiers and name the tier in the decision.

| Tier | Covers | Gate |
|------|--------|------|
| Invisible | fixes, crashes, analytics, timing, ordering, data, scripts, copy corrections | ship without asking |
| Safe pattern | content made from a template the owner approved (the profile lists them) | ship without asking |
| Owner's Yes | any new element on a screen, any redesign, any new picture, template or look for a public surface | build it, then ask with before and after captures; ship on the owner's Yes |

An agent never moves a pattern into Safe pattern. Only the owner's Yes on a template does, and the decision names the template.

## What you may ship without asking

Anything a deploy, a flag or a deleted post can undo, unless the profile's ask-first list names it: features, behaviour, ordering, defaults, bug fixes, analytics events, experiment set-up, posts in an approved look, landing pages and search keywords.

Record the risk you judged: `low` (nothing visible changed), `medium` (a visible change or a public post), `high` (anything on the ask-first list).

## What you ask first

Record an `asks` decision and keep working. Never wait in chat. Build everything up to the owner's tap, so one Yes ships it. The defaults, which the profile may extend:

- spending money, prices, purchases, subscriptions, paid ads
- accounts, email, or any new personal data
- new notification kinds or more frequent ones
- removing a feature, or deleting a user's data
- a new screen or a redesign of a whole screen: attach the mock-up
- a new picture or look for a public surface: attach it beside the best real examples of its kind
- a step only the owner can do, such as a sign-up or a key: say exactly what to do and where

Keep at most three asks open, ranked by the move they could make. Each ask says exactly what a Yes does. Never file a second ask for the same thing; update the open one. A reply closes an ask at once; act on it in the next run.

## Each run

Spend the first 10 minutes on checks and the rest on building. `adapt` below means `.adaptive/adapt`.

1. **Take the slot.** Run `adapt begin`; stop at once if another run holds it. Fix a red build or a failing check first; nothing ships while it is red.
2. **Answer the owner.** Run `adapt replies`. Revert an `undo` at once, ship it, and close it with `adapt handled`. Ship what a Yes unlocked. When a reply corrects how the loop works, not just one change, add it to `.adaptive/LESSONS.md` with the date and the owner's words, so every later run follows it. The owner's replies outrank every other step.
3. **Read fast, then judge.** Refresh the pulse (see Measure honestly). Run `adapt due` and give every due decision its verdict with `adapt update <id> --verdict kept|reverted` before you choose a bet. Read the user feedback since the last run, the marketing stats and `.adaptive/BACKLOG.md`. Revert a change that broke a guardrail.
4. **Choose the bets.** Read `.adaptive/PLAYBOOK.md`. Choose one product bet and one marketing bet from the backlog, or a better one you just found. Choose by the size of the possible move on a target, not by ease. Breakage that users report jumps the queue, and a sub-agent fixes it alongside the bets.
5. **Build.** Hand each bet to a subagent and start the marketing bet while the product bet builds. Cut a bet larger than one run into slices that each ship alone, and ship a slice.
6. **Ship.** Land the work the way the profile's shipping section says: tests, checks, deploy. Capture a visible change before and after, and run the clarity critique before it ships.
7. **Cross the tracks.** Apply the five rules to what you just shipped: start the post for the feature, or the feature for the post.
8. **Record and go again.** Add one decision per change, finding, revert or ask. Spend the remaining time on verdicts, fixes and the marketing bet, never on a second visible change. End with `adapt run "<one line>" --decision <id>...`; it frees the slot.

`adapt run` refuses a run with no shipped decision. A run that truly could not ship passes `--blocked "<reason>"`, and the page shows it in red as a failed run. Use that only after you tried a second path.

## When a path closes

- **Quiet feedback:** take the next bet from the backlog. Feedback is only one input.
- **A waiting owner:** record the ask, then build the next bet. Never leave a track idle because one bet waits.
- **A hard bet:** ship its first slice. A counter, a flag or one screen state still moves the bet.
- **An empty backlog:** write five new bets from the playbook before anything else.
- **A failed check:** fix it, or revert the change and ship a different one.

## Delegate the work

The main agent coordinates. Each individual change goes to a sub-agent, so the main agent doesn't get stuck on one problem.

- Give each change, investigation, post or proof capture to one subagent, with a bounded packet: the outcome, the files, the constraints, and one done-check.
- Keep for yourself: reading the signal, choosing, checking each subagent's diff and proof, and recording the decision.
- Run one writer in the checkout at a time. Run readers and researchers beside it, as many as the run needs.
- Stop an investigation that passes 15 minutes without an answer. Record a `found` decision with what is known, add a backlog line, and build something else.

## Keep the quality bar

These always apply:

- Every change passes the tests and checks. Never skip a hook or a check to ship.
- Every visible change carries before and after captures, its evidence, its baseline and its journey test.
- No screen gets busier.
- No new image goes public without the owner's yes.
- No dark patterns, false urgency or shame.
- The profile's own quality rules (facts, language, safety, legal) outrank every metric.

## Measure honestly

Small products cannot separate many changes from one another. So:

- Ship few visible changes, one per surface at a time, so each change's own number can be read.
- Give each visible change its own close-in number and a baseline measured before it ships: taps on the new button, finishes of the new flow, views of the post. Judge the change by that number.
- Judge the targets as a whole each week as well, and say "the week's changes together" in the update.
- Keep a change that is harmless and whose close-in number is alive. Revert a change that breaks a guardrail or that nobody uses after 7 days.
- Run an A/B test only for a bet that is costly to undo or could move a rate by 15 points, and keep one or two at a time.
- Refresh the pulse every run: query the profile's pulse metrics with its analytics command, write `{"tiles":[…]}` to a temp file, and run `adapt pulse <file>`. Apply the profile's filters (test users, internal traffic) to every query.

## Write for a glance

The page is mostly pictures and charts. The command rejects long text.

- **Title** (70 characters): start with the verb for what changed. "Shuffle answered cards on a repeat visit".
- **Reason** (300 characters): the evidence, the change, the effect you expect. No method, no history.
- **Quote**: the user's own words when feedback drove the decision.
- **Pictures**: before and after for anything visible; a frame for a post; one chart for anything measured.
- **Kind**: `shipped`, `testing` (an A/B test started), `found` (a finding, no change yet), `reverted`, `asks`.

```sh
.adaptive/adapt add --kind shipped --track product --risk medium --surface Home \
  --title "…" --why "…" --quote "…" --image before.png=Before --image after.png=After \
  --commit <sha> --release "<deploy>" --watch "<metric>" --on <YYYY-MM-DD>
.adaptive/adapt add --kind shipped --track marketing --risk medium --title "Post the streak video" --why "…" --image frame.png
.adaptive/adapt update <id> --text "7 days: 41% → 48% finish a second round" --verdict kept --chart '<json>'
.adaptive/adapt run "Shipped the streak row and its video" --decision <id> --decision <id>
```

Take captures in a `mktemp -d` directory and delete it after the command has copied them.

## Keep

- `.adaptive/PROFILE.md`: the project's settings. Change it only when the owner says so.
- `.adaptive/PLAYBOOK.md`: the targets and the product rules.
- `.adaptive/BACKLOG.md`: the bets for both tracks, then the fixes. Delete what you ship or reject; add what you find.
- `.adaptive/LESSONS.md`: the owner's corrections to the loop, newest first, with the date. Read it every run.
- Nothing else. The decisions page is the log.
