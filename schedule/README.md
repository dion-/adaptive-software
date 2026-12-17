# Schedule the loop

Each run is one fresh agent session with the prompt in `PROMPT.md`. A run takes the slot with `adapt begin`, so an
overlapping start stops by itself. Pick a cadence that leaves room for a full run: every 3 hours is a good start.

## Claude Code

Cloud scheduled task (runs without your machine):

```text
/schedule every 3 hours from 7am to 10pm: <paste PROMPT.md>
```

Or on your own machine with cron and headless mode:

```cron
0 7-22/3 * * * cd /path/to/project && claude -p "$(cat .adaptive/PROMPT.md)" --permission-mode bypassPermissions >> .adaptive/data/runs.log 2>&1
```

## Codex, Cursor, OpenCode

The same cron line works with each CLI's headless mode (`codex exec`, `agent -p`, `opencode run`). Install the skills
where that tool looks for them (see the install script).

## GitHub Actions

Possible, but the loop needs your analytics keys, a way to deploy, and a place for the decisions page that outlives
the runner. A machine you control (a small VPS or a home server) is simpler.
