#!/usr/bin/env bun
// The decisions page. The owner reads it on a phone and answers each card with Yes, No, Undo, a typed note or a
// voice note. Run it from the project root:
//
//   PORT=4400 ADAPTIVE_TOKEN=<secret> bun .adaptive/decisions/src/server.ts
//
// GET  /                                  the page
// GET  /health                            ok
// GET  /api/decisions                     {name, decisions, runs, pulse}
// GET  /api/decisions/media/<id>/<file>   one picture or recording
// POST /api/decisions/<id>/reply          {text, action: note | undo | ok}
// POST /api/decisions/<id>/voice?action=  the owner's recording (raw audio body)
//
// ADAPTIVE_TOKEN keeps the page private: the first visit needs ?key=<token>, which sets a cookie. Without a token the
// page is open to anyone who can reach the port, so keep it on a private network.
import {existsSync, readFileSync} from 'node:fs';
import {extname, join} from 'node:path';
import {AUDIO_TYPES, addReply, addVoiceReply, listDecisions, listRuns, mediaDir, readPulse, transcribeReply} from './store';

const PAGE = join(import.meta.dir, '..', 'page', 'index.html');
const NAME = process.env.ADAPTIVE_NAME || 'Decisions';
const TOKEN = process.env.ADAPTIVE_TOKEN || '';
const IMAGE_TYPES: Record<string, string> = {'.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif'};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {status, headers: {'content-type': 'application/json', 'cache-control': 'no-store'}});

function allowed(request: Request, url: URL) {
  if (!TOKEN) {return true;}
  if (url.searchParams.get('key') === TOKEN) {return true;}
  return (request.headers.get('cookie') ?? '').split(/;\s*/).includes(`adaptive=${TOKEN}`);
}

function media(request: Request, id: string, name: string) {
  const file = join(mediaDir(id), name);
  if (!existsSync(file)) {return json({error: 'Not found'}, 404);}
  const bytes = readFileSync(file);
  const audioType = AUDIO_TYPES[extname(file).toLowerCase()];
  if (!audioType) {
    return new Response(bytes, {headers: {'content-type': IMAGE_TYPES[extname(file).toLowerCase()] ?? 'application/octet-stream', 'cache-control': 'max-age=86400'}});
  }
  // Safari plays a recording only when the server answers byte ranges.
  const range = request.headers.get('range')?.match(/^bytes=(\d*)-(\d*)$/);
  if (!range) {return new Response(bytes, {headers: {'content-type': audioType, 'accept-ranges': 'bytes'}});}
  const start = range[1] ? Number(range[1]) : Math.max(0, bytes.length - Number(range[2]));
  const end = range[1] && range[2] ? Math.min(Number(range[2]), bytes.length - 1) : bytes.length - 1;
  return new Response(bytes.subarray(start, end + 1), {
    status: 206,
    headers: {'content-type': audioType, 'accept-ranges': 'bytes', 'content-range': `bytes ${start}-${end}/${bytes.length}`},
  });
}

async function route(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const path = url.pathname;
  if (path === '/health') {return new Response('ok');}
  if (!allowed(request, url)) {return new Response('This page is private. Open the link with ?key=<token>.', {status: 401});}
  if (path === '/' || path === '/decisions') {
    const headers: Record<string, string> = {'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store'};
    if (TOKEN && url.searchParams.get('key') === TOKEN) {
      headers['set-cookie'] = `adaptive=${TOKEN}; Path=/; HttpOnly; SameSite=Lax; Max-Age=31536000${url.protocol === 'https:' ? '; Secure' : ''}`;
    }
    return new Response(readFileSync(PAGE), {headers});
  }
  if (path === '/api/decisions' && request.method === 'GET') {
    return json({name: NAME, decisions: listDecisions(), runs: listRuns(), pulse: readPulse()});
  }
  const file = path.match(/^\/api\/decisions\/media\/([a-z0-9-]+)\/([a-zA-Z0-9_.-]+)$/);
  if (file && request.method === 'GET') {return media(request, file[1], file[2]);}
  const voice = path.match(/^\/api\/decisions\/([a-z0-9-]+)\/voice$/);
  if (voice && request.method === 'POST') {
    const asked = url.searchParams.get('action');
    const action = asked === 'undo' || asked === 'ok' ? asked : 'note';
    try {
      const decision = addVoiceReply(voice[1], new Uint8Array(await request.arrayBuffer()), request.headers.get('content-type') ?? '', action);
      transcribeReply(decision.id, decision.replies[decision.replies.length - 1].at);
      return json(decision);
    } catch (error) {
      return json({error: String((error as Error).message)}, 400);
    }
  }
  const reply = path.match(/^\/api\/decisions\/([a-z0-9-]+)\/reply$/);
  if (reply && request.method === 'POST') {
    const body = (await request.json().catch(() => ({}))) as {text?: string; action?: string};
    const action = body.action === 'undo' || body.action === 'ok' ? body.action : 'note';
    if (action === 'note' && !body.text?.trim()) {return json({error: 'Write a note first.'}, 400);}
    try {
      return json(addReply(reply[1], body.text ?? '', action));
    } catch (error) {
      return json({error: String((error as Error).message)}, 404);
    }
  }
  return json({error: 'Not found'}, 404);
}

const server = Bun.serve({port: Number(process.env.PORT || 4400), hostname: process.env.HOST || '0.0.0.0', fetch: route});
console.log(`Decisions page: http://localhost:${server.port}${TOKEN ? '/?key=<ADAPTIVE_TOKEN>' : ''}`);
