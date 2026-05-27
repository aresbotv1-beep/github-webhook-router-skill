# GitHub Webhook Router Skill

A generic GitHub webhook router skill that receives repository events, extracts agent-relevant context, and formats a relay block for Codex, Cursor, or Clicky/Claude.

This repository is not tied to Kestrel. It can be pointed at any GitHub organization or repository through environment variables and webhook configuration.

## What it handles

Supported GitHub events:

- `pull_request`
- `issue_comment`
- `pull_request_review`
- `push`

For each event, the server extracts:

- Repository name
- Event type and action
- Pull request or issue number
- Comment/review/body/commit text
- Author
- Mentions of known agents
- Routing keywords, labels, and changed-file hints

## Routing behavior

Routing rules live in `config/routing-rules.yml`.

- Codex: events that mention Codex or look like implementation, backend, API, bugfix, refactor, or test work.
- Cursor: events that mention Cursor or look like frontend, UI, CSS, layout, component, responsive, or design work.
- Clicky/Claude: review, planning, triage, product/copy work, or the default fallback when no stronger route matches.

## Relay output

The webhook response includes a structured context block that can be pasted into a target agent or relayed by Clicky automation:

```text
--- GITHUB WEBHOOK CONTEXT ---
Target Agent: codex
Repository: owner/repo
Event: issue_comment.created
PR/Issue: #123
Author: aresbotv1-beep
URL: https://github.com/owner/repo/issues/123#issuecomment-...
Labels: implementation, api
Mentions: codex
Routing Reasons: Codex: keyword "implementation"; Codex: implementation signal

Title:
Fix API contract drift

Body:
Codex, please implement the accepted contract and run focused tests.

Instruction:
Use this repository context to continue, review, or unblock the relevant work. Preserve the original GitHub source of truth.
--- END GITHUB WEBHOOK CONTEXT ---
```

## Quick start

```bash
npm install
cp config/routing-rules.yml config/routing-rules.local.yml
ROUTER_CONFIG_PATH=config/routing-rules.local.yml \
GITHUB_WEBHOOK_SECRET=change-me \
ALLOWED_REPOS=owner/repo \
npm start
```

The server listens on `PORT` or `3000` by default.

## GitHub setup

1. Deploy this server somewhere reachable by GitHub.
2. In the GitHub repository or organization, add a webhook pointing to `https://your-host.example/webhook`.
3. Set content type to `application/json`.
4. Set the secret to match `GITHUB_WEBHOOK_SECRET`.
5. Subscribe to `pull_request`, `issue_comment`, `pull_request_review`, and `push`.

## Environment variables

| Variable | Required | Description |
| --- | --- | --- |
| `PORT` | No | HTTP port. Defaults to `3000`. |
| `GITHUB_WEBHOOK_SECRET` | Recommended | Verifies `x-hub-signature-256`. If omitted, signatures are not checked. |
| `ALLOWED_REPOS` | No | Comma-separated allowlist of `owner/repo` names. Empty allows all repos. |
| `ROUTER_CONFIG_PATH` | No | Path to the YAML routing config. Defaults to `config/routing-rules.yml`. |

## How Clicky uses it

Clicky can receive the webhook response, inspect `targetAgent`, and send `contextBlock` to the chosen runtime. The context block is intentionally plain text so it works as a direct paste into Codex, Cursor, Claude, or any other agent interface.
