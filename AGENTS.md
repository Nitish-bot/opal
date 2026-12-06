# Opal: agent guide

## Agent skills

- **Issue tracker:** GitHub Issues on the upstream repo `jewl-labs/opal`, not the fork. See `docs/agents/issue-tracker.md`.
- **Triage labels:** the five defaults, `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human` and `wontfix`. See `docs/agents/triage-labels.md`.
- **Domain docs:** a single context, with one `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.
- **Solana:** load the `solana-finance:solana` skill for every Solana or Anchor task, including program code, LiteSVM tests, `Anchor.toml` and Solana clients, and follow it unless this file says otherwise.

## Code

Write idiomatic code, following the Solana skill: for example, one file and one handler function per instruction. Remove dead code, but don't compress code at the cost of idiom or clarity. Comment only where the code can't say what it does or why on its own.

## Testing

Write only integration and end-to-end tests, never unit tests. Test through the public surface: the program's instructions and the accounts and events they produce, or the workflow running in CRE's simulator. Don't test internal functions on their own.

Test only what matters: refusals, security checks, and state that Integrators or the workflow rely on. Skip trivial cases, like a setting being changeable. Keep tests and their helpers short.
