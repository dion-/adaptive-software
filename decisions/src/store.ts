// The decisions store: every decision the loop made, its pictures, one small chart, the owner's replies, and the runs.
// Everything is plain JSON files under ADAPTIVE_DIR (default .adaptive/data in the project), so any agent can read it
// and git never sees it.
import {execFile} from 'node:child_process';
import {copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {basename, extname, join, resolve} from 'node:path';

export const dataRoot = () => resolve(process.env.ADAPTIVE_DIR || join(process.cwd(), '.adaptive', 'data'));
const entriesDir = () => join(dataRoot(), 'entries');
export const mediaDir = (id: string) => join(dataRoot(), 'media', id);
const runsFile = () => join(dataRoot(), 'runs.jsonl');
const pulseFile = () => join(dataRoot(), 'pulse.json');
const runningFile = () => join(dataRoot(), 'running.json');

// The first word the owner reads on a card.
export const KINDS = ['shipped', 'testing', 'found', 'reverted', 'asks'] as const;
export type Kind = (typeof KINDS)[number];
// What became of the decision after its measurement.
export const VERDICTS = ['watching', 'kept', 'reverted', 'answered'] as const;
export type Verdict = (typeof VERDICTS)[number];
export const RISKS = ['low', 'medium', 'high'] as const;
export type Risk = (typeof RISKS)[number];
// Every run works two tracks: the product, and the marketing that brings people to it.
export const TRACKS = ['product', 'marketing'] as const;
export type Track = (typeof TRACKS)[number];

// The page stays readable only when every text stays short, so the store refuses long text.
export const LIMITS = {title: 70, why: 300, quote: 160, caption: 60, update: 220, run: 140, images: 6, quotes: 3};

export type Chart = {
  title: string;
  unit?: string;
  // [day or label, value], oldest first.
  points: [string, number][];
  // The point label where the change went live; the chart draws a rule there.
  shippedAt?: string;
};

export type Reply = {
  at: string;
  text: string;
  action: 'note' | 'undo' | 'ok';
  // What the loop did about it. Unset means the next run still has to act.
  handled?: string;
  // A voice note keeps its recording here (a file in the decision's media folder).
  audio?: string;
  transcript?: 'pending' | 'done' | 'failed';
};

export type Decision = {
  id: string;
  at: string;
  kind: Kind;
  track: Track;
  title: string;
  why: string;
  risk: Risk;
  verdict: Verdict;
  // The screen or channel the change touched. Used to hold one visible change per surface at a time.
  surface?: string;
  quotes: string[];
  images: {file: string; caption: string}[];
  chart?: Chart;
  numbers: {label: string; value: string; was?: string}[];
  commit?: string;
  release?: string;
  // The number the loop reads next and the day it reads it.
  watch?: {metric: string; on: string};
  updates: {at: string; text: string}[];
  replies: Reply[];
};

// `shipped` counts the run's decisions that changed something. A run with none carries `blocked`, and the page shows
// it as a failed run.
export type Run = {at: string; text: string; decisions: string[]; shipped: number; blocked?: string};

export type Pulse = {
  updatedAt: string;
  tiles: {label: string; unit: string; goodWhen: 'up' | 'down'; points: [string, number][]; target?: number}[];
};

function ensure() {
  mkdirSync(entriesDir(), {recursive: true});
}

export function check(text: string, limit: number, name: string) {
  const clean = (text ?? '').trim();
  if (!clean) {throw new Error(`The ${name} is empty.`);}
  if (clean.length > limit) {throw new Error(`The ${name} has ${clean.length} characters; the limit is ${limit}. Cut it.`);}
  return clean;
}

const slug = (text: string) =>
  text.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
const stamp = (date: Date) => date.toISOString().replace(/[-:]/g, '').replace('T', '-').slice(0, 13);
const ID = /^[a-z0-9-]+$/;

export function readDecision(id: string): Decision | null {
  if (!ID.test(id)) {return null;}
  const file = join(entriesDir(), `${id}.json`);
  return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null;
}

export function writeDecision(decision: Decision) {
  ensure();
  writeFileSync(join(entriesDir(), `${decision.id}.json`), JSON.stringify(decision, null, 2));
}

export function listDecisions(): Decision[] {
  ensure();
  return readdirSync(entriesDir())
    .filter(name => name.endsWith('.json'))
    .map(name => JSON.parse(readFileSync(join(entriesDir(), name), 'utf8')) as Decision)
    .sort((a, b) => b.at.localeCompare(a.at));
}

export function parseChart(text: string): Chart {
  const chart = JSON.parse(text) as Chart;
  check(chart.title ?? '', LIMITS.caption, 'chart title');
  if (!Array.isArray(chart.points) || chart.points.length < 2) {throw new Error('A chart needs two points or more.');}
  for (const point of chart.points) {
    if (!Array.isArray(point) || typeof point[0] !== 'string' || typeof point[1] !== 'number') {
      throw new Error('Chart points are [label, number] pairs.');
    }
  }
  if (chart.shippedAt && !chart.points.some(point => point[0] === chart.shippedAt)) {
    throw new Error(`shippedAt "${chart.shippedAt}" matches no point label.`);
  }
  return chart;
}

export function addImages(id: string, images: string[]) {
  mkdirSync(mediaDir(id), {recursive: true});
  const taken = new Set(readdirSync(mediaDir(id)));
  return images.map(entry => {
    const cut = entry.indexOf('=');
    const source = cut < 0 ? entry : entry.slice(0, cut);
    const caption = cut < 0 ? '' : entry.slice(cut + 1).trim();
    if (!existsSync(source)) {throw new Error(`Picture not found: ${source}`);}
    if (caption.length > LIMITS.caption) {throw new Error(`The caption "${caption}" is over ${LIMITS.caption} characters.`);}
    const clean = (name: string) => name.replace(/[^a-zA-Z0-9_.-]/g, '-');
    let file = clean(basename(source));
    for (let n = 2; taken.has(file); n += 1) {file = `${clean(basename(source, extname(source)))}-${n}${extname(source)}`;}
    taken.add(file);
    copyFileSync(source, join(mediaDir(id), file));
    return {file, caption};
  });
}

export type NewDecision = {
  kind: Kind;
  track: Track;
  title: string;
  why: string;
  risk?: Risk;
  surface?: string;
  quotes?: string[];
  // "path" or "path=caption".
  images?: string[];
  chart?: Chart;
  numbers?: {label: string; value: string; was?: string}[];
  commit?: string;
  release?: string;
  watch?: {metric: string; on: string};
  at?: Date;
};

// A visible change (risk above low) that has no verdict yet holds its surface. A second visible change on the same
// surface would make both numbers unreadable, so the store refuses it until the first one is kept or reverted.
export function surfaceHolder(surface: string): Decision | undefined {
  return listDecisions().find(d => d.surface === surface && d.kind === 'shipped' && d.risk !== 'low' && d.verdict === 'watching');
}

export function addDecision(input: NewDecision): Decision {
  if (!KINDS.includes(input.kind)) {throw new Error(`Kind must be one of: ${KINDS.join(', ')}.`);}
  if (!TRACKS.includes(input.track)) {throw new Error(`Track must be one of: ${TRACKS.join(', ')}.`);}
  if (input.risk && !RISKS.includes(input.risk)) {throw new Error(`Risk must be one of: ${RISKS.join(', ')}.`);}
  const title = check(input.title, LIMITS.title, 'title');
  const why = check(input.why, LIMITS.why, 'reason');
  const quotes = (input.quotes ?? []).map(quote => check(quote, LIMITS.quote, 'quote'));
  if (quotes.length > LIMITS.quotes) {throw new Error(`A decision takes ${LIMITS.quotes} quotes at most.`);}
  if ((input.images ?? []).length > LIMITS.images) {throw new Error(`A decision takes ${LIMITS.images} pictures at most.`);}
  if (input.watch && !/^\d{4}-\d{2}-\d{2}$/.test(input.watch.on)) {throw new Error(`The reading day is YYYY-MM-DD; got "${input.watch.on}".`);}
  const risk = input.risk ?? 'low';
  const surface = input.surface?.trim() || undefined;
  if (surface && input.kind === 'shipped' && risk !== 'low') {
    const holder = surfaceHolder(surface);
    if (holder) {
      throw new Error(`Blocked: "${surface}" still waits for the verdict on ${holder.id}. Give it kept or reverted first.`);
    }
  }
  const at = input.at ?? new Date();
  let id = `${stamp(at)}-${slug(title)}`;
  for (let n = 2; readDecision(id); n += 1) {id = `${stamp(at)}-${slug(title)}-${n}`;}
  const decision: Decision = {
    id,
    at: at.toISOString(),
    kind: input.kind,
    track: input.track,
    title,
    why,
    risk,
    // A finding needs no follow-up. Everything else stays open ("watching") until a verdict or an answer.
    verdict: input.kind === 'found' ? 'answered' : input.kind === 'reverted' ? 'reverted' : 'watching',
    surface,
    quotes,
    images: addImages(id, input.images ?? []),
    chart: input.chart,
    numbers: input.numbers ?? [],
    commit: input.commit,
    release: input.release,
    watch: input.watch,
    updates: [],
    replies: [],
  };
  writeDecision(decision);
  return decision;
}

export type Update = {text: string; verdict?: Verdict; images?: string[]; chart?: Chart; at?: Date};

export function updateDecision(id: string, update: Update): Decision {
  const decision = readDecision(id);
  if (!decision) {throw new Error(`No decision ${id}.`);}
  if (update.verdict && !VERDICTS.includes(update.verdict)) {throw new Error(`Verdict must be one of: ${VERDICTS.join(', ')}.`);}
  decision.updates.push({at: (update.at ?? new Date()).toISOString(), text: check(update.text, LIMITS.update, 'update')});
  if (update.verdict) {decision.verdict = update.verdict;}
  if (update.chart) {decision.chart = update.chart;}
  if (update.images?.length) {
    if (decision.images.length + update.images.length > LIMITS.images) {throw new Error(`A decision takes ${LIMITS.images} pictures at most.`);}
    decision.images.push(...addImages(id, update.images));
  }
  writeDecision(decision);
  return decision;
}

// Watched decisions whose reading day has come. The loop gives each a verdict before it starts new work.
export function dueDecisions(today = new Date().toISOString().slice(0, 10)) {
  return listDecisions().filter(d => d.verdict === 'watching' && d.kind !== 'asks' && d.watch && d.watch.on <= today);
}

// The owner answered a question: it leaves "Needs you" at once. The loop acts on the answer through `replies`.
function answerAsk(decision: Decision) {
  if (decision.kind === 'asks' && decision.verdict === 'watching') {decision.verdict = 'answered';}
}

export function addReply(id: string, text: string, action: Reply['action'], at = new Date()): Decision {
  const decision = readDecision(id);
  if (!decision) {throw new Error(`No decision ${id}.`);}
  decision.replies.push({at: at.toISOString(), text: text.trim().slice(0, 1000), action});
  answerAsk(decision);
  writeDecision(decision);
  return decision;
}

// Voice notes. The page records the owner; the server saves the recording. When ADAPTIVE_TRANSCRIBE names a command,
// the server runs it with the recording's path as its last argument and stores its stdout as the reply's text.
// Without one, the loop gets the recording's path and listens to it (or asks the owner to type).
export const AUDIO_TYPES: Record<string, string> = {'.webm': 'audio/webm', '.m4a': 'audio/mp4', '.ogg': 'audio/ogg', '.wav': 'audio/wav'};
const VOICE_LIMIT = 25 * 1024 * 1024;

export function addVoiceReply(id: string, audio: Uint8Array, type: string, action: Reply['action'], at = new Date()): Decision {
  const decision = readDecision(id);
  if (!decision) {throw new Error(`No decision ${id}.`);}
  if (!audio.byteLength) {throw new Error('The recording is empty.');}
  if (audio.byteLength > VOICE_LIMIT) {throw new Error('The recording is too long.');}
  const ext = /mp4|m4a|aac/.test(type) ? '.m4a' : type.includes('ogg') ? '.ogg' : type.includes('wav') ? '.wav' : '.webm';
  const file = `voice-${stamp(at)}${String(at.getSeconds()).padStart(2, '0')}${ext}`;
  mkdirSync(mediaDir(id), {recursive: true});
  writeFileSync(join(mediaDir(id), file), audio);
  const transcribe = Boolean(process.env.ADAPTIVE_TRANSCRIBE);
  decision.replies.push({at: at.toISOString(), text: '', action, audio: file, transcript: transcribe ? 'pending' : 'failed'});
  answerAsk(decision);
  writeDecision(decision);
  return decision;
}

let transcribing: Promise<unknown> = Promise.resolve();

export function transcribeReply(id: string, at: string) {
  const command = process.env.ADAPTIVE_TRANSCRIBE;
  if (!command) {return transcribing;}
  transcribing = transcribing.then(async () => {
    const decision = readDecision(id);
    const reply = decision?.replies.find(item => item.at === at);
    if (!decision || !reply?.audio) {return;}
    const text = await new Promise<string>(done =>
      execFile('sh', ['-c', `${command} "$1"`, 'transcribe', join(mediaDir(id), reply.audio!)], {timeout: 10 * 60 * 1000}, (error, out) =>
        done(error ? '' : String(out).trim()),
      ),
    );
    // Read again: the owner may have answered another card while this ran.
    const fresh = readDecision(id);
    const target = fresh?.replies.find(item => item.at === at);
    if (!fresh || !target) {return;}
    target.text = text.slice(0, 4000);
    target.transcript = text ? 'done' : 'failed';
    writeDecision(fresh);
  });
  return transcribing;
}

// The owner's answers the loop has not acted on yet.
export function openReplies() {
  return listDecisions().flatMap(decision =>
    decision.replies.map((reply, index) => ({decision, reply, index})).filter(item => !item.reply.handled),
  );
}

export function handleReply(id: string, index: number, text: string): Decision {
  const decision = readDecision(id);
  if (!decision?.replies[index]) {throw new Error(`No reply ${index} on ${id}.`);}
  decision.replies[index].handled = check(text, LIMITS.update, 'answer');
  writeDecision(decision);
  return decision;
}

// One run at a time: two runs would edit the same branch together. A run that died frees the slot after the slot time.
export const RUN_SLOT_MS = Number(process.env.ADAPTIVE_SLOT_HOURS || 3) * 60 * 60 * 1000;

export function beginRun(at = new Date()): {started: string} | {blockedBy: string} {
  ensure();
  if (existsSync(runningFile())) {
    const {started} = JSON.parse(readFileSync(runningFile(), 'utf8')) as {started: string};
    if (at.getTime() - new Date(started).getTime() < RUN_SLOT_MS) {return {blockedBy: started};}
  }
  writeFileSync(runningFile(), JSON.stringify({started: at.toISOString()}));
  return {started: at.toISOString()};
}

// The kinds that count as shipping: a change that went live, a test that started, or a revert.
const SHIPPING: Kind[] = ['shipped', 'testing', 'reverted'];

// Every run ships. A run ends without a shipped decision only when it names its blocker.
export function addRun(text: string, decisions: string[] = [], at = new Date(), blocked?: string): Run {
  ensure();
  const line = check(text, LIMITS.run, 'run line');
  const missing = decisions.filter(id => !readDecision(id));
  if (missing.length) {throw new Error(`No decision ${missing.join(', ')}.`);}
  const shipped = decisions.filter(id => SHIPPING.includes(readDecision(id)!.kind)).length;
  if (!shipped && !blocked?.trim()) {
    throw new Error('Failed: this run shipped nothing. Ship a change and pass its --decision, or name the blocker with --blocked "<reason>".');
  }
  const run: Run = {at: at.toISOString(), text: line, decisions, shipped};
  if (!shipped) {run.blocked = check(blocked!, LIMITS.run, 'blocker');}
  rmSync(runningFile(), {force: true});
  writeFileSync(runsFile(), `${existsSync(runsFile()) ? readFileSync(runsFile(), 'utf8') : ''}${JSON.stringify(run)}\n`);
  return run;
}

export function listRuns(limit = 200): Run[] {
  if (!existsSync(runsFile())) {return [];}
  return readFileSync(runsFile(), 'utf8').split('\n').filter(Boolean).map(line => JSON.parse(line) as Run).slice(-limit).reverse();
}

// The pulse is the row of charts at the top of the page. The loop builds it from whatever analytics the project uses
// and hands it over as JSON, so the store never needs to know the analytics tool.
export function parsePulse(text: string): Pulse {
  const input = JSON.parse(text) as Partial<Pulse>;
  if (!Array.isArray(input.tiles) || !input.tiles.length) {throw new Error('A pulse needs a "tiles" list.');}
  for (const tile of input.tiles) {
    check(tile.label, LIMITS.caption, 'tile label');
    if (tile.goodWhen !== 'up' && tile.goodWhen !== 'down') {throw new Error(`Tile "${tile.label}": goodWhen is "up" or "down".`);}
    if (!Array.isArray(tile.points) || tile.points.length < 2) {throw new Error(`Tile "${tile.label}" needs two points or more.`);}
    tile.unit ??= '';
  }
  return {updatedAt: new Date().toISOString(), tiles: input.tiles};
}

export function writePulse(pulse: Pulse) {
  ensure();
  writeFileSync(pulseFile(), JSON.stringify(pulse));
}

export function readPulse(): Pulse | null {
  return existsSync(pulseFile()) ? JSON.parse(readFileSync(pulseFile(), 'utf8')) : null;
}
