# Opal: agent guide

## Spec

[jewl-labs/opal#33](https://github.com/jewl-labs/opal/issues/33) specifies the devnet prototype: its user stories, then the implementation and testing decisions. Its sub-issues are the tickets, each blocked by the tickets it builds on. Read #33 and the ticket before starting work.

When a change alters a decision, update #33, `README.md` or `GLOSSARY.md` in the same PR, so they stay true. If it changes how Integrators use Opal, also update the website's docs and landing page in `site/` in the same PR, so opalhq.xyz never describes a program that no longer exists.

## Website

The website for opalhq.xyz lives in `site/` and has its own spec, [jewl-labs/opal#60](https://github.com/jewl-labs/opal/issues/60), independent of #33. Its words are in `site/GLOSSARY.md`, and its rules will be in `site/AGENTS.md`. For website work, read those rather than the rest of this file. Program work doesn't touch `site/`, except under the rule above.

## Agent skills

- **Issue tracker:** GitHub Issues on the upstream repo `jewl-labs/opal`, not the fork. See `docs/agents/issue-tracker.md`.
- **Triage labels:** the five defaults, `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human` and `wontfix`. See `docs/agents/triage-labels.md`.
- **Domain docs:** two contexts, listed in `GLOSSARY-MAP.md`: the program, in the root `GLOSSARY.md`, and the website, in `site/GLOSSARY.md`. See `docs/agents/domain.md`.
- **Solana:** load the `solana-finance:solana` skill for every Solana or Anchor task, including program code, LiteSVM tests, `Anchor.toml` and Solana clients, and follow it unless this file says otherwise.

## Code

Write idiomatic code, following the Solana skill: for example, one file and one handler function per instruction. Remove dead code, but don't compress code at the cost of idiom or clarity. Comment only where the code can't say what it does or why on its own.

## Testing

Write only integration and end-to-end tests, never unit tests. Test through the public surface: the program's instructions and the accounts and events they produce, or the workflow running in CRE's simulator. Don't test internal functions on their own.

Test only what matters: refusals, security checks, and state that Integrators or the workflow rely on. Skip trivial cases, like a setting being changeable. Keep tests and their helpers short.
