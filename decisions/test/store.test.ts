import {afterEach, beforeEach, expect, test} from 'bun:test';
import {mkdtempSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {addDecision, addReply, addRun, beginRun, dueDecisions, openReplies, parsePulse, updateDecision} from '../src/store';

let dir = '';
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'adaptive-test-'));
  process.env.ADAPTIVE_DIR = dir;
});
afterEach(() => rmSync(dir, {recursive: true, force: true}));

const base = {kind: 'shipped' as const, track: 'product' as const, title: 'Shuffle cards on a repeat visit', why: 'Users said the questions felt repetitive.'};

test('refuses long text', () => {
  expect(() => addDecision({...base, title: 'x'.repeat(71)})).toThrow('limit is 70');
});

test('a run that shipped nothing fails unless it names a blocker', () => {
  const found = addDecision({...base, kind: 'found'});
  expect(() => addRun('Read the numbers', [found.id])).toThrow('shipped nothing');
  expect(addRun('Read the numbers', [found.id], new Date(), 'Store review pending').blocked).toBe('Store review pending');
  const shipped = addDecision(base);
  expect(addRun('Shipped the shuffle', [shipped.id]).shipped).toBe(1);
});

test('one run holds the slot', () => {
  const now = new Date('2026-12-17T00:00:00Z');
  expect('started' in beginRun(now)).toBe(true);
  expect('blockedBy' in beginRun(new Date(now.getTime() + 60_000))).toBe(true);
  expect('started' in beginRun(new Date(now.getTime() + 4 * 3600_000))).toBe(true);
});

test('a visible change holds its surface until its verdict', () => {
  const first = addDecision({...base, risk: 'medium', surface: 'Home'});
  expect(() => addDecision({...base, title: 'Move the streak row', risk: 'medium', surface: 'Home'})).toThrow('Blocked');
  addDecision({...base, title: 'Fix a crash on Home', risk: 'low', surface: 'Home'});
  updateDecision(first.id, {text: '7 days: 41% → 48%', verdict: 'kept'});
  expect(addDecision({...base, title: 'Move the streak row', risk: 'medium', surface: 'Home'}).surface).toBe('Home');
});

test('an answer closes an ask and waits for the loop', () => {
  const ask = addDecision({...base, kind: 'asks', title: 'Send a streak reminder at 6pm?'});
  const answered = addReply(ask.id, '', 'ok');
  expect(answered.verdict).toBe('answered');
  expect(openReplies()).toHaveLength(1);
});

test('lists verdicts that are due', () => {
  addDecision({...base, watch: {metric: 'Repeat visits', on: '2026-12-10'}});
  addDecision({...base, title: 'Later one', watch: {metric: 'Repeat visits', on: '2027-01-10'}});
  expect(dueDecisions('2026-12-17').map(d => d.title)).toEqual([base.title]);
});

test('checks a pulse', () => {
  expect(() => parsePulse('{"tiles":[{"label":"Users","goodWhen":"sideways","points":[["a",1],["b",2]]}]}')).toThrow('goodWhen');
  expect(parsePulse('{"tiles":[{"label":"Users","goodWhen":"up","points":[["a",1],["b",2]]}]}').tiles[0].unit).toBe('');
});
