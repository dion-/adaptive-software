# Profile

The loop (`adaptive-loop` skill) reads this file first in every run. It holds everything specific to this project.
Write rules an agent can follow and commands that run as written. Name secrets by their env var; never paste them.

## Product

- **What it is:** <one sentence>
- **Platforms:** <web | iOS | Android | desktop | API>
- **Who uses it:** <audience, age, where they are, when they use it>
- **Why they come back:** <the habit or need the product serves>
- **Users who need care:** <children, patients, none>

## Analytics

- **Tool:** <PostHog | Mixpanel | Amplitude | GA4 | Plausible | own database>
- **Query command:** `<a command that takes a query and prints rows, e.g. bun scripts/analytics.ts "<sql>">`
- **Leave out:** <test accounts, internal IPs, dev builds, bots>
- **Feedback:** <where users' own words arrive and how to read them>

### Pulse

The charts at the top of the decisions page. One row per day for the last 28 days.

| Tile | Query or event | Good when | Target |
|------|----------------|-----------|--------|
| <lead number> | <query> | up | <n> |
| <active users per day> | <query> | up | <n> |
| <new people per day> | <query> | up | <n> |
| <a finish or conversion rate> | <query> | up | |

### Guardrails

Revert a change at once when one of these gets worse after it ships:

- <errors or crashes per active user>
- <the core flow's finish rate>

## Marketing

| Channel | Tool or account | Approved looks (Safe pattern) | Stats command |
|---------|-----------------|-------------------------------|---------------|
| <short video> | <scheduler> | <template name> | <command> |
| <landing site> | <repo path> | <page template> | <command> |
| <store page> | <console> | | |

## Shipping

- **Land a change:** <branch rules, commit checks, PR or direct to main>
- **Checks:** `<test command>`, `<lint>`, `<typecheck>`
- **Deploy:** <command or pipeline, and how long it takes to reach users>
- **Undo:** <how to revert and how fast it reaches users>

## Proof

- **Drive a journey:** <browser automation command, simulator, device>
- **Capture before and after:** <command; where captures go>
- **Test users:** <accounts or ids the loop may use>

## Ask first

The loop skill lists the defaults (money, personal data, notifications, removals, new screens, new public looks).
Add this project's own:

- <legal text, medical claims, pricing page, brand>

## Quality rules

Rules that outrank every metric for this product:

- <facts must cite a source; a language needs a fluent reviewer; no claims about health>

## Run

- **Cadence:** <e.g. every 3 hours from 7am to 10pm>
- **Slot:** <hours a run may hold the slot; set ADAPTIVE_SLOT_HOURS to match>
- **Models and budget:** <which models, any spend limit>
- **Decisions page:** <URL the owner opens; how the server is kept running>
