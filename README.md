# Opal

A resolution engine for prediction markets on Solana. For every market, Opal's engine reads the market's named sources, applies its rules and proposes an outcome. How confident the engine is decides how long the proposal waits and whether the operator must rule. The operator can overrule it, but only inside limits the program enforces, and every final outcome traces to a public act by a named key.

- [docs/architecture.md](docs/architecture.md): how it works and why
- [docs/roadmap.md](docs/roadmap.md): the build, phase by phase
- [docs/glossary.md](docs/glossary.md): terms
- [AGENTS.md](AGENTS.md): how to work in this repo
