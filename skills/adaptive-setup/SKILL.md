---
name: adaptive-setup
description: >-
  Sets up the adaptive improvement loop in a project: interviews the owner about the product, audience, analytics,
  marketing channels, shipping and limits, then writes .adaptive/PROFILE.md, PLAYBOOK.md and BACKLOG.md, starts the
  decisions page, and hands back a scheduler prompt. Use when the user says set up adaptive software, install the loop, or
  adapt the loop to this project.
---

# Adaptive setup

You turn the generic loop into this project's loop. The loop skill (`adaptive-loop`) stays the same everywhere. Everything specific to this project goes into three files under `.adaptive/`. Finish with one real run, not a plan.

## 1. Read before you ask

Learn what the repository can already tell you, so the owner answers only what it cannot:

- the product: README, app name, platforms (web, iOS, Android, desktop, API)
- how it ships: CI files, deploy scripts, release scripts, OTA or store builds
- the tests and checks: `package.json` scripts, test folders, lint and typecheck commands
- analytics: SDK imports (`posthog`, `mixpanel`, `amplitude`, `@vercel/analytics`, `plausible`, Google Analytics, Firebase, Segment) and any query scripts or MCP servers that are connected
- feedback: an in-app feedback form, a support inbox, store reviews, a Discord
- marketing: social scheduler config, a landing site, a blog, store listing assets

## 2. Interview the owner

Ask in small batches, at most four questions at a time, and offer your guess from step 1 as the first option. Cover:

1. **Product and audience.** What is it, who uses it, and what makes one of them come back tomorrow? Any users who need care, such as children or patients?
2. **Targets.** The one lead number and two or three targets with a date. Suggest numbers from current analytics if the owner has none; say they are your numbers and the owner may change them.
3. **Analytics.** Which tool, how an agent queries it (a CLI, an API key in an env var, an MCP server), and which traffic to leave out (test accounts, internal IPs, dev builds). Which four to six numbers belong on the pulse at the top of the page.
4. **Guardrails.** The numbers that force a revert when they get worse: errors, crashes, a finish rate, unsubscribes.
5. **Marketing channels.** Which channels exist today (social video, newsletter, SEO, store pages, communities), which tools post to them, and which looks the owner already approved.
6. **Shipping and proof.** How a change reaches users, how fast it can be undone, and how an agent proves a change works (a browser, a simulator, a phone, a screen recording).
7. **Ask-first additions.** Anything beyond the defaults in the loop skill that must wait for a Yes: legal text, medical claims, brand, pricing pages.
8. **Cadence and budget.** How often the loop runs, how long a run may take, and which models or providers it may use.
9. **Where the owner reads.** Where the decisions page will run and how the owner reaches it from a phone.

## 3. Write the files

The install script put the templates in `.adaptive/`. Fill them in:

- `.adaptive/PROFILE.md`: every answer above, as rules an agent can follow. Write commands that run as written.
- `.adaptive/PLAYBOOK.md`: the targets, the lead number, and the product rules for this audience.
- `.adaptive/BACKLOG.md`: at least five product bets and five marketing bets, each with the evidence behind it and the number it should move.
- `.adaptive/LESSONS.md`: starts empty. The loop adds the owner's corrections here.

Check that `.gitignore` holds `.adaptive/data/`; the install script adds it.

## 4. Prove the pieces work

Each check is one real action, not a dry run:

1. Run the analytics query for every pulse tile, write the tiles JSON, and run `.adaptive/adapt pulse <file>`.
2. Start the page (`bun .adaptive/decisions/src/server.ts` with `PORT`, `ADAPTIVE_NAME` and `ADAPTIVE_TOKEN`) and open it at phone width. Give the owner the link with `?key=`.
3. Record one `found` decision about the current state of the lead number, with its chart.
4. Run one proof capture the way the profile says, so the first real run will not discover that the proof path is broken.

## 5. Schedule it

Fill `.adaptive/PROMPT.md` with the project's name and path, and give the owner the scheduler entry for their tool (the Adaptive Software repository's `schedule/README.md` lists Claude Code, cron and other CLIs). Then run the loop once now, while the owner watches the page fill.

## Rules

- Never copy secrets into `.adaptive/`. Name the env var or the file that holds them.
- Keep each file short. The loop reads all of them every run.
- Write the owner's own words into the profile where they set a rule, with the date.
