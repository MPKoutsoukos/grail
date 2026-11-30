# Contributing to grail

Issues and pull requests are welcome.

## Licence

grail is free software under the [GNU GPL v3](LICENSE) (GPL-3.0-only). By sending a pull request you agree that
your contribution is published under the same licence. You keep the copyright on what you wrote.

## How

- Open pull requests against `dev`. Changes move up through `qa` and `staging` to `main`.
- Keep pull requests small and focused, and say what you changed and why.
- Run the checks first: `npm test` at the top of the repo (core tests) and `npx tsc --noEmit` in `apps/mobile`.
- The grail name and icon are covered by [TRADEMARKS.md](TRADEMARKS.md).
