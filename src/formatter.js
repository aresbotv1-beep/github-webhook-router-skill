export function formatContextBlock(parsedEvent, route) {
  const target = route.agent;
  const issueRef = parsedEvent.number ? `#${parsedEvent.number}` : 'n/a';

  return [
    '--- GITHUB WEBHOOK CONTEXT ---',
    `Target Agent: ${target}`,
    `Repository: ${parsedEvent.repo}`,
    `Event: ${parsedEvent.eventType}${parsedEvent.action ? `.${parsedEvent.action}` : ''}`,
    `PR/Issue: ${issueRef}`,
    `Author: ${parsedEvent.author}`,
    `URL: ${parsedEvent.url || 'n/a'}`,
    `Labels: ${(parsedEvent.labels || []).join(', ') || 'none'}`,
    `Mentions: ${(parsedEvent.mentions || []).join(', ') || 'none'}`,
    `Routing Reasons: ${route.reasons.join('; ')}`,
    '',
    'Title:',
    parsedEvent.title || 'n/a',
    '',
    'Body:',
    parsedEvent.commentBody || 'n/a',
    '',
    'Instruction:',
    'Use this repository context to continue, review, or unblock the relevant work. Preserve the original GitHub source of truth.',
    '--- END GITHUB WEBHOOK CONTEXT ---'
  ].join('\n');
}
