// Seeds a demo decisions page with made-up decisions, so you can see the page before your loop writes to it.
//   bun run demo        then open http://localhost:4400
import {rmSync} from 'node:fs';
import {join} from 'node:path';
import {addDecision, addReply, addRun, dataRoot, handleReply, updateDecision, writePulse} from './src/store';

rmSync(dataRoot(), {recursive: true, force: true});
const asset = (name: string) => join(import.meta.dir, 'demo-assets', name);
const day = (offset: number, hour = 9) => {
  const date = new Date();
  date.setDate(date.getDate() - offset);
  date.setHours(hour, 0, 0, 0);
  return date;
};
const label = (offset: number) => day(offset).toISOString().slice(5, 10);
const iso = (offset: number) => day(offset).toISOString().slice(0, 10);
const series = (start: number, step: number, noise: number) =>
  Array.from({length: 28}, (_, i) => [label(27 - i), Math.round((start + step * i + Math.sin(i * 1.7) * noise) * 10) / 10] as [string, number]);

writePulse({
  updatedAt: new Date().toISOString(),
  tiles: [
    {label: 'Users back the next day', unit: '%', goodWhen: 'up', target: 40, points: series(24, 0.3, 2)},
    {label: 'Active users per day', unit: 'people', goodWhen: 'up', target: 500, points: series(48, 1.1, 5)},
    {label: 'New people per day', unit: 'people', goodWhen: 'up', target: 150, points: series(16, 0.4, 3)},
    {label: 'Sessions finished per day', unit: 'sessions', goodWhen: 'up', points: series(140, 2, 12)},
  ],
});

const streak = addDecision({
  kind: 'shipped', track: 'product', risk: 'medium', surface: 'Home', at: day(8, 10),
  title: 'Show tomorrow\'s streak on Home and drop two rows',
  why: 'Only 24% of users came back the next day. Home now says what they keep by coming back tomorrow, and News and Tips left the screen.',
  quotes: ['I forget to open it the next day'],
  images: [`${asset('home-before.png')}=Before`, `${asset('home-after.png')}=After`],
  commit: '3f9c2a1', release: 'Web deploy 3f9c2a1',
  watch: {metric: 'Users back the next day', on: iso(1)},
});
updateDecision(streak.id, {
  at: day(1, 9), verdict: 'kept', text: '7 days: next-day return 24% → 29%. Kept.',
  chart: {title: 'Users back the next day', unit: '%', points: series(24, 0.3, 2).slice(-16), shippedAt: label(8)},
});

const video = addDecision({
  kind: 'shipped', track: 'marketing', risk: 'medium', at: day(1, 11),
  title: 'Post a 12-second video of the new streak line',
  why: 'Show what you ship: the streak change got its own short video on the two connected channels.',
  images: [`${asset('video-frame.png')}=First frame`],
  numbers: [{label: 'Views after 24 h', value: '1,240', was: '380'}],
  watch: {metric: 'Video views', on: iso(-2)},
});

addDecision({
  kind: 'found', track: 'product', at: day(1, 12),
  title: 'Find that half of new people quit on the sign-up screen',
  why: 'Funnel: 212 opened the app, 104 passed sign-up. Next bet: let people try one session before the sign-up screen.',
  numbers: [{label: 'Passed sign-up', value: '49%'}],
});

const ask = addDecision({
  kind: 'asks', track: 'product', risk: 'high', at: day(0, 8),
  title: 'Send one streak reminder at 6pm to users who learned yesterday?',
  why: 'A new notification kind needs your Yes. The text would be: "Your 3-day streak ends tonight. One round keeps it." Yes ships it behind a flag at 10%.',
});

const reverted = addDecision({
  kind: 'shipped', track: 'product', risk: 'medium', surface: 'Results', at: day(5, 14),
  title: 'Add a share button to the results screen',
  why: 'Build features that market: a result card people can send to a friend.',
  watch: {metric: 'Share taps', on: iso(0)},
});
addReply(reverted.id, 'This makes the results screen too busy. Take it off.', 'undo', day(4, 20));
handleReply(reverted.id, 0, 'Reverted in 8b21e0d and published.');
updateDecision(reverted.id, {at: day(3, 9), text: 'Reverted on the owner\'s undo.', verdict: 'reverted'});

addRun('Shipped the streak line on Home and its video', [streak.id, video.id], day(1, 13));
addRun('Gave the share button its verdict; found the sign-up drop', [reverted.id], day(3, 12));
addRun('Asked for the streak reminder; started the try-first bet', [ask.id], day(0, 9), 'Waiting on the store review for the try-first build');
console.log(`Seeded the demo in ${dataRoot()}`);
