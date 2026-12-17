#!/usr/bin/env bun
// The loop writes the decisions page with this command. Run it from the project root (or set ADAPTIVE_DIR).
//
//   adapt begin                         take the run slot; fails while another run holds it
//   adapt replies                       the owner's answers the loop has not handled
//   adapt handled <id> <n> "<what you did>"
//   adapt due                           watched decisions whose reading day has come
//   adapt add --kind shipped --track product --title "…" --why "…" [options]
//   adapt update <id> --text "…" [--verdict kept|reverted]
//   adapt pulse <file.json | ->         replace the charts at the top of the page
//   adapt run "<one line>" --decision <id>... [--blocked "<reason>"]
//   adapt list
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {
  KINDS,
  LIMITS,
  RISKS,
  TRACKS,
  VERDICTS,
  addDecision,
  addRun,
  beginRun,
  dueDecisions,
  handleReply,
  listDecisions,
  mediaDir,
  openReplies,
  parseChart,
  parsePulse,
  updateDecision,
  writePulse,
  type Kind,
  type Risk,
  type Track,
  type Verdict,
} from './store';

const PAGE = process.env.ADAPTIVE_PAGE_URL || `http://localhost:${process.env.PORT || 4400}`;
const [command, ...rest] = process.argv.slice(2);

const usage = `usage: adapt <begin|replies|handled|due|add|update|pulse|run|list>
  begin    take the run slot; fails while another run holds it (a dead run frees it after ADAPTIVE_SLOT_HOURS, default 3)
  replies  the owner's answers that still need handling
  handled  <id> <reply number> "<what you did, ≤${LIMITS.update}>"
  due      watched decisions whose reading day has come; give each a verdict first
  add      --kind <${KINDS.join('|')}> --track <${TRACKS.join('|')}> --title <≤${LIMITS.title}> --why <≤${LIMITS.why}>
           [--risk <${RISKS.join('|')}>] [--surface <screen or channel>] [--quote <≤${LIMITS.quote}>]...
           [--image <path[=caption]>]... [--chart '<json>'] [--number "label=value[=was]"]...
           [--commit <sha>] [--release <text>] [--watch <metric> --on <YYYY-MM-DD>]
  update   <id> --text <≤${LIMITS.update}> [--verdict <${VERDICTS.join('|')}>] [--image <path[=caption]>]... [--chart '<json>']
  pulse    <file.json | -> {"tiles":[{"label","unit","goodWhen":"up|down","target"?,"points":[["12-01",180],…]}]}
  run      end the run: "<one line, ≤${LIMITS.run}>" --decision <id>... [--blocked "<why nothing shipped>"]
           refuses a run with no shipped, testing or reverted decision unless --blocked names the reason
  list     every decision, newest first
A chart is {"title":"Sessions per day","unit":"sessions","points":[["12-01",180],…],"shippedAt":"12-08"}.`;

function fail(message: string): never {
  console.error(message);
  process.exit(2);
}

// "--name value" pairs, repeatable, plus the bare words.
function parse(args: string[], names: string[]) {
  const values: Record<string, string[]> = {};
  const positionals: string[] = [];
  for (let i = 0; i < args.length; i += 1) {
    if (!args[i].startsWith('--')) {
      positionals.push(args[i]);
      continue;
    }
    const name = args[i].slice(2);
    if (!names.includes(name)) {fail(`Unknown option --${name}.\n${usage}`);}
    if (args[i + 1] === undefined) {fail(`--${name} needs a value.`);}
    (values[name] ??= []).push(args[(i += 1)]);
  }
  const one = (name: string): string | undefined => values[name]?.[values[name].length - 1];
  const many = (name: string): string[] => values[name] ?? [];
  return {one, many, positionals};
}

function main() {
  if (command === 'add') {
    const {one, many} = parse(rest, ['kind', 'track', 'title', 'why', 'risk', 'surface', 'quote', 'image', 'chart', 'number', 'commit', 'release', 'watch', 'on']);
    const [kind, track, title, why, risk, chart, watch, on] = ['kind', 'track', 'title', 'why', 'risk', 'chart', 'watch', 'on'].map(one);
    if (!kind || !title || !why) {fail(usage);}
    if (!track || !TRACKS.includes(track as Track)) {fail(`Give --track: ${TRACKS.join(' or ')}.`);}
    if ((watch === undefined) !== (on === undefined)) {fail('Give --watch and --on together.');}
    const decision = addDecision({
      kind: kind as Kind,
      track: track as Track,
      title,
      why,
      risk: risk as Risk | undefined,
      surface: one('surface'),
      quotes: many('quote'),
      images: many('image'),
      chart: chart ? parseChart(chart) : undefined,
      numbers: many('number').map(entry => {
        const [label, value, was] = entry.split('=');
        if (!label || !value) {fail(`A number is "label=value" or "label=value=was"; got "${entry}".`);}
        return {label, value, was};
      }),
      commit: one('commit'),
      release: one('release'),
      watch: watch && on ? {metric: watch, on} : undefined,
    });
    console.log(`Added: ${decision.id}\n${PAGE}/#${decision.id}`);
  } else if (command === 'update') {
    const {one, many, positionals} = parse(rest, ['text', 'verdict', 'image', 'chart']);
    const [text, chart] = [one('text'), one('chart')];
    if (!positionals[0] || !text) {fail(usage);}
    const decision = updateDecision(positionals[0], {
      text,
      verdict: one('verdict') as Verdict | undefined,
      images: many('image'),
      chart: chart ? parseChart(chart) : undefined,
    });
    console.log(`Updated: ${decision.id} (${decision.verdict})\n${PAGE}/#${decision.id}`);
  } else if (command === 'replies') {
    const open = openReplies();
    if (!open.length) {console.log('No open replies.');}
    for (const {decision, reply, index} of open) {
      const voice = reply.audio ? `\n  voice note: ${join(mediaDir(decision.id), reply.audio)}${reply.transcript === 'done' ? '' : ` (no transcript; listen to it)`}` : '';
      console.log(`${decision.id}\treply ${index}\t${reply.action}\t${reply.at}\n  on: ${decision.kind}: ${decision.title}\n  owner: ${reply.text || `(${reply.action})`}${voice}`);
    }
  } else if (command === 'handled') {
    const [id, index, text] = rest;
    if (!id || index === undefined || !text) {fail(usage);}
    handleReply(id, Number(index), text);
    console.log(`Handled: reply ${index} on ${id}`);
  } else if (command === 'due') {
    const due = dueDecisions();
    if (!due.length) {console.log('No verdicts due.');}
    for (const d of due) {console.log(`Due: ${d.id}\n  read "${d.watch!.metric}" (due ${d.watch!.on}): ${d.title}`);}
  } else if (command === 'begin') {
    const slot = beginRun();
    if ('blockedBy' in slot) {fail(`Blocked: another run started at ${slot.blockedBy} and has not finished. Stop this run.`);}
    console.log('Started: this run holds the slot until "adapt run".');
  } else if (command === 'run') {
    const {one, many, positionals} = parse(rest, ['decision', 'blocked']);
    if (!positionals[0]) {fail(usage);}
    const run = addRun(positionals[0], many('decision'), new Date(), one('blocked'));
    console.log(`${run.shipped ? `Recorded the run: ${run.shipped} shipped.` : 'Failed: recorded a run that shipped nothing.'}\n${PAGE}`);
  } else if (command === 'pulse') {
    const source = rest[0];
    if (!source) {fail(usage);}
    const pulse = parsePulse(readFileSync(source === '-' ? 0 : source, 'utf8'));
    writePulse(pulse);
    for (const tile of pulse.tiles) {
      const mean = (list: [string, number][]) => list.reduce((sum, p) => sum + p[1], 0) / (list.length || 1);
      console.log(`${tile.label}: ${mean(tile.points.slice(-7)).toFixed(1)} over the last 7 points; ${mean(tile.points.slice(-14, -7)).toFixed(1)} the 7 before`);
    }
  } else if (command === 'list') {
    for (const d of listDecisions()) {
      const open = d.replies.filter(reply => !reply.handled).length;
      console.log(`${d.id}\t${d.track}\t${d.kind}\t${d.verdict}${d.surface ? `\t${d.surface}` : ''}${d.watch ? `\twatch ${d.watch.metric} on ${d.watch.on}` : ''}${open ? `\t${open} open replies` : ''}\n  ${d.title}`);
    }
  } else {
    fail(usage);
  }
}

try {
  main();
} catch (error) {
  fail(String((error as Error).message).startsWith('Failed') || String((error as Error).message).startsWith('Blocked') ? (error as Error).message : `Failed: ${(error as Error).message}`);
}
