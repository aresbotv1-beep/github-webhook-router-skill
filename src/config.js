import fs from 'node:fs';
import path from 'node:path';
import yaml from 'js-yaml';

export function loadConfig(configPath = process.env.ROUTER_CONFIG_PATH || 'config/routing-rules.yml') {
  const absolutePath = path.resolve(configPath);
  const raw = fs.readFileSync(absolutePath, 'utf8');
  return yaml.load(raw);
}
