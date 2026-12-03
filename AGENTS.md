# APA Coach Rules

- Do NOT use LLMs in application logic
- All APA checks must be deterministic
- Each APA rule must be implemented as a separate function
- Output must be structured JSON before rendering

Adding or changing a Rule: read `docs/agents/adding-a-rule.md`.

`npm test` and `npm run build` must stay green; CI (`.github/workflows/test.yml`) runs both on every `ticket/**`, `integration/**`, `env/**`, `fix/**` and `main` push and on pull requests.

## Agent skills

### Issue tracker

Issues live in GitHub Issues on the fork `christian-hofstetter/APA-Coach` (not upstream). See `docs/agents/issue-tracker.md`.

### Triage labels

Default five-role vocabulary (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`). See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `GLOSSARY.md` + `docs/adr/` at the repo root. See `docs/agents/domain.md`.
