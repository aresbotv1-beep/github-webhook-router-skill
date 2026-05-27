import path from 'node:path';

export function routeEvent(parsedEvent, config) {
  const scores = Object.fromEntries(Object.keys(config.agents).map((agent) => [agent, 0]));
  const reasons = [];
  const text = parsedEvent.rawText.toLowerCase();

  for (const [agent, rule] of Object.entries(config.agents)) {
    for (const keyword of rule.keywords || []) {
      if (text.includes(keyword.toLowerCase())) {
        scores[agent] += 2;
        reasons.push(`${rule.display_name}: keyword "${keyword}"`);
      }
    }

    for (const label of parsedEvent.labels || []) {
      if ((rule.labels || []).some((ruleLabel) => ruleLabel.toLowerCase() === label.toLowerCase())) {
        scores[agent] += 3;
        reasons.push(`${rule.display_name}: label "${label}"`);
      }
    }
  }

  if (mentions(parsedEvent, 'codex') || isImplementationTask(parsedEvent, config)) {
    scores.codex = (scores.codex || 0) + 4;
    reasons.push('Codex: implementation signal');
  }

  if (mentions(parsedEvent, 'cursor') || isFrontendTask(parsedEvent, config)) {
    scores.cursor = (scores.cursor || 0) + 4;
    reasons.push('Cursor: frontend/UI signal');
  }

  const defaultAgent = config.default_agent || 'clicky_claude';
  const sorted = Object.entries(scores).sort((a, b) => b[1] - a[1]);
  const [agent, score] = sorted[0];

  return {
    agent: score > 0 ? agent : defaultAgent,
    score,
    reasons: reasons.length ? reasons : [`Default: ${defaultAgent}`]
  };
}

function mentions(parsedEvent, agent) {
  return parsedEvent.mentions.includes(agent);
}

function isImplementationTask(parsedEvent, config) {
  return (config.implementation_events || []).includes(parsedEvent.eventType)
    && /implement|fix|bug|test|api|backend|refactor|contract/i.test(parsedEvent.rawText);
}

function isFrontendTask(parsedEvent, config) {
  if (/frontend|ui|ux|css|layout|component|responsive|design/i.test(parsedEvent.rawText)) {
    return true;
  }

  return (parsedEvent.changedFiles || []).some((file) =>
    (config.frontend_file_patterns || []).some((pattern) => matchesPattern(file, pattern))
  );
}

function matchesPattern(file, pattern) {
  if (pattern.startsWith('*.')) return file.endsWith(pattern.slice(1));
  if (pattern.endsWith('/**')) return file.startsWith(pattern.slice(0, -3));
  return path.normalize(file) === path.normalize(pattern);
}
