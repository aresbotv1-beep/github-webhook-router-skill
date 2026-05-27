# GitHub Webhook Router Skill

Use this skill when Clicky needs to turn GitHub activity into an agent-ready context relay for Codex, Cursor, or Clicky/Claude.

## Trigger

Run the router for GitHub webhook events from any configured repository or organization:

- `pull_request`
- `issue_comment`
- `pull_request_review`
- `push`

## Inputs extracted

For every supported event, extract:

- Repository name
- Event type and action
- Pull request or issue number
- Comment, review, PR body, or commit message text
- Author
- Labels and changed files when available
- Mentions of Codex, Cursor, Claude, or Clicky
- Routing keywords from the configured rules

## Routing rules

- Route to Codex when the event mentions Codex or looks like an implementation, backend, API, test, bugfix, or refactor task.
- Route to Cursor when the event mentions Cursor or looks like a frontend, UI, CSS, component, layout, or design task.
- Route to Clicky/Claude when the event mentions Claude or Clicky, looks like review/planning/triage work, or no stronger route matches.

Rules live in `config/routing-rules.yml` so each deployment can adjust keywords and labels without changing code.

## Relay format

The router emits a structured context block with target agent, repository, event, PR/issue number, author, URL, labels, mentions, routing reasons, title, body, and instruction text. Clicky can copy-paste this block or send it directly to the selected target agent.

## Deployment

1. Set `GITHUB_WEBHOOK_SECRET` to the shared secret configured in GitHub.
2. Optionally set `ALLOWED_REPOS` to a comma-separated allowlist such as `owner/repo,org/another-repo`.
3. Optionally set `ROUTER_CONFIG_PATH` if your routing config is not `config/routing-rules.yml`.
4. Start the server with `npm start`.
5. Point GitHub webhooks at `POST /webhook` and enable the supported event types.
