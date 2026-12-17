# Adaptive Software

A set of agent skills and a small tool for running a coding agent on your product on a schedule. Each run, the agent looks at your analytics and user feedback, picks a product change and a marketing task, builds and tests them, ships them, and records what it did on a decisions page. You read the page on your phone and can approve, undo or comment on anything.

It works with Claude Code, Codex, Cursor and OpenCode. The decisions tool needs [Bun](https://bun.sh).

<img src="docs/decisions-page.png" width="320" alt="The decisions page at phone width, with charts at the top, a question waiting for the owner, and a list of shipped and reverted changes">

## Contents

- `skills/adaptive-loop` is the run itself. It is the same for every project.
- `skills/adaptive-setup` asks you about your project and fills in the config files.
- `templates/` holds the config files: `PROFILE.md` (your product, analytics, marketing channels, how you deploy), `PLAYBOOK.md` (targets), `BACKLOG.md` and `LESSONS.md`.
- `decisions/` is the decisions page and the `adapt` command the agent uses to write to it. Data is stored as JSON files.
- [MANIFESTO.md](MANIFESTO.md) explains the rules the loop follows and why.

## Install

```sh
git clone https://github.com/dion-/adaptive-software
sh adaptive-software/install.sh /path/to/your/project
```

This copies the skills into `.claude/skills` and `.agents/skills`, and the config templates and decisions tool into `.adaptive/`. Running it again updates the skills and tool without touching your config.

Then open the project in your agent and say "set up adaptive software". It will look through your repo, ask about anything it can't find out itself, fill in `.adaptive/`, start the decisions page and do a first run.

To see the page with sample data:

```sh
cd adaptive-software && bun install && bun run demo
# open http://localhost:4400
```

## A run

1. Take the run lock (`adapt begin`), so two runs never overlap.
2. Act on the owner's replies first: undo what they asked to undo, ship what they approved.
3. Check the numbers for earlier changes that are due a verdict, and keep or revert them.
4. Pick one product change and one marketing task from the backlog.
5. Hand each one to a sub-agent to build, test and screenshot.
6. Ship, record each decision, and close the run (`adapt run`).

A run that ships nothing is recorded as failed unless it gives a reason.

## Decisions page

```sh
PORT=4400 ADAPTIVE_NAME="My app" ADAPTIVE_TOKEN=<random string> bun .adaptive/decisions/src/server.ts
```

Open `http://<host>:4400/?key=<token>` once on your phone and it will remember you. The page accepts replies, so keep it on a private network or behind HTTPS.

Voice replies are saved as audio files. If you set `ADAPTIVE_TRANSCRIBE` to a command that prints a transcript of an audio file, they are saved as text too.

## The `adapt` command

```sh
.adaptive/adapt begin
.adaptive/adapt replies
.adaptive/adapt due
.adaptive/adapt add --kind shipped --track product --risk medium --surface Home \
  --title "Show the streak on Home" --why "..." --image before.png=Before --image after.png=After \
  --watch "Users back the next day" --on 2027-01-07
.adaptive/adapt update <id> --text "7 days: 24% to 29%" --verdict kept
.adaptive/adapt pulse tiles.json
.adaptive/adapt run "Shipped the streak line and a video about it" --decision <id>
```

Run `.adaptive/adapt` with no arguments to see all options. Data is stored in `.adaptive/data/`, which the installer adds to `.gitignore`.

## Scheduling

See [schedule/README.md](schedule/README.md). Every three hours during the day works well.

## License

MIT
