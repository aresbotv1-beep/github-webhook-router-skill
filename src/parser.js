const SUPPORTED_EVENTS = new Set(['pull_request', 'issue_comment', 'pull_request_review', 'push']);

export function parseWebhook(eventType, payload) {
  if (!SUPPORTED_EVENTS.has(eventType)) {
    return null;
  }

  const repo = payload.repository?.full_name || payload.repository?.name || 'unknown/repo';
  const author = extractAuthor(payload);
  const number = extractNumber(eventType, payload);
  const commentBody = extractBody(eventType, payload);
  const title = extractTitle(eventType, payload);
  const labels = extractLabels(eventType, payload);
  const changedFiles = extractChangedFiles(eventType, payload);
  const text = [title, commentBody, labels.join(' '), changedFiles.join(' ')].filter(Boolean).join('\n');

  return {
    repo,
    eventType,
    action: payload.action || null,
    number,
    title,
    commentBody,
    author,
    labels,
    changedFiles,
    mentions: extractMentions(text),
    keywords: extractKeywords(text),
    url: extractUrl(eventType, payload),
    rawText: text
  };
}

function extractAuthor(payload) {
  return payload.sender?.login || payload.comment?.user?.login || payload.review?.user?.login || payload.pull_request?.user?.login || 'unknown';
}

function extractNumber(eventType, payload) {
  if (eventType === 'push') return null;
  return payload.pull_request?.number || payload.issue?.number || payload.number || null;
}

function extractTitle(eventType, payload) {
  if (eventType === 'pull_request') return payload.pull_request?.title || '';
  if (eventType === 'issue_comment') return payload.issue?.title || '';
  if (eventType === 'pull_request_review') return payload.pull_request?.title || '';
  if (eventType === 'push') return payload.head_commit?.message || '';
  return '';
}

function extractBody(eventType, payload) {
  if (eventType === 'pull_request') return payload.pull_request?.body || '';
  if (eventType === 'issue_comment') return payload.comment?.body || '';
  if (eventType === 'pull_request_review') return payload.review?.body || '';
  if (eventType === 'push') return payload.commits?.map((commit) => commit.message).join('\n') || '';
  return '';
}

function extractLabels(eventType, payload) {
  const source = eventType === 'issue_comment' ? payload.issue : payload.pull_request;
  return source?.labels?.map((label) => label.name || label).filter(Boolean) || [];
}

function extractChangedFiles(eventType, payload) {
  if (eventType !== 'push') return [];
  return payload.commits?.flatMap((commit) => [
    ...(commit.added || []),
    ...(commit.modified || []),
    ...(commit.removed || [])
  ]) || [];
}

function extractUrl(eventType, payload) {
  if (eventType === 'pull_request') return payload.pull_request?.html_url || '';
  if (eventType === 'issue_comment') return payload.comment?.html_url || payload.issue?.html_url || '';
  if (eventType === 'pull_request_review') return payload.review?.html_url || payload.pull_request?.html_url || '';
  if (eventType === 'push') return payload.compare || payload.repository?.html_url || '';
  return '';
}

function extractMentions(text) {
  const lower = text.toLowerCase();
  return ['codex', 'cursor', 'claude', 'clicky']
    .filter((agent) => lower.includes(agent));
}

function extractKeywords(text) {
  const matches = text.toLowerCase().match(/[a-z][a-z0-9_-]{2,}/g) || [];
  return [...new Set(matches)];
}
