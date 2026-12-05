# Opal: agent guide

## Agent skills

- **Issue tracker:** GitHub Issues on the upstream repo `jewl-labs/opal`, not the fork. See `docs/agents/issue-tracker.md`.
- **Triage labels:** the five defaults, `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human` and `wontfix`. See `docs/agents/triage-labels.md`.
- **Domain docs:** a single context, with one `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.

## Testing

Write only integration and end-to-end tests, never unit tests. Test through the public surface: the program's instructions and the accounts and events they produce, or the workflow running in CRE's simulator. Don't test internal functions on their own.
