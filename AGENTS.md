# Adaptive Software: notes for agents working on this repository

This repository is the adaptive loop itself, not a project that runs it.

- `skills/adaptive-loop/SKILL.md` must stay project-neutral. Anything about one product, analytics tool or channel belongs in `templates/PROFILE.md` as a placeholder, or in `examples/`.
- Every rule in the loop skill should trace back to a principle in `MANIFESTO.md`. Add the principle, with the failure that caused it, before you add the rule.
- Never add caution, caps on effort or "stop early" language to the loop. Quality rules raise the bar for each change; they never slow the pace of runs.
- `decisions/` uses Bun and no runtime dependencies. Check with `bun test decisions/test` and `bunx tsc --noEmit`. Look at the demo at phone width (`bun run demo`) after any change to `decisions/page/index.html`.
- `install.sh` must never overwrite a project's filled-in `.adaptive/*.md` files.
- Keep real user data, ids, keys and private URLs out of the repository. Examples use made-up numbers.
