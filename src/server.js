import http from 'node:http';
import { verify } from '@octokit/webhooks-methods';
import { loadConfig } from './config.js';
import { parseWebhook } from './parser.js';
import { routeEvent } from './router.js';
import { formatContextBlock } from './formatter.js';

const port = Number(process.env.PORT || 3000);
const webhookSecret = process.env.GITHUB_WEBHOOK_SECRET || '';
const allowedRepos = parseCsv(process.env.ALLOWED_REPOS || '');
const config = loadConfig();

const server = http.createServer(async (request, response) => {
  if (request.method === 'GET' && request.url === '/health') {
    return sendJson(response, 200, { ok: true });
  }

  if (request.method !== 'POST' || request.url !== '/webhook') {
    return sendJson(response, 404, { error: 'not_found' });
  }

  const eventType = request.headers['x-github-event'];
  const signature = request.headers['x-hub-signature-256'];
  const body = await readBody(request);

  if (webhookSecret) {
    const valid = await verify(webhookSecret, body, signature || '');
    if (!valid) return sendJson(response, 401, { error: 'invalid_signature' });
  }

  let payload;
  try {
    payload = JSON.parse(body);
  } catch {
    return sendJson(response, 400, { error: 'invalid_json' });
  }

  if (allowedRepos.length && !allowedRepos.includes(payload.repository?.full_name)) {
    return sendJson(response, 403, { error: 'repo_not_allowed' });
  }

  const parsed = parseWebhook(eventType, payload);
  if (!parsed) return sendJson(response, 202, { ignored: true, eventType });

  const route = routeEvent(parsed, config);
  const contextBlock = formatContextBlock(parsed, route);

  console.log(contextBlock);

  return sendJson(response, 200, {
    targetAgent: route.agent,
    reasons: route.reasons,
    contextBlock
  });
});

server.listen(port, () => {
  console.log(`GitHub webhook router listening on :${port}`);
});

function parseCsv(value) {
  return value.split(',').map((item) => item.trim()).filter(Boolean);
}

function readBody(request) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    request.on('data', (chunk) => chunks.push(chunk));
    request.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    request.on('error', reject);
  });
}

function sendJson(response, statusCode, payload) {
  response.writeHead(statusCode, { 'content-type': 'application/json' });
  response.end(JSON.stringify(payload, null, 2));
}
