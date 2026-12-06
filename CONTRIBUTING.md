# Contributing to Deck Code

Thank you for your interest in contributing to **Deck Code**! This document outlines how to set up your development environment, propose changes, and submit pull requests.

By participating in this project, you agree to abide by our [Code of Conduct](CODE_OF_CONDUCT.md).

## Ways to Contribute

- **Report bugs** using the [Bug Report](.github/ISSUE_TEMPLATE/bug_report.yml) template.
- **Suggest features or improvements** using the [Feature Request](.github/ISSUE_TEMPLATE/feature_request.yml) template.
- **Submit pull requests** for bug fixes, documentation updates, tests, or new features.

## Development Setup

### Prerequisites

- **Node.js**: `26.13.1`
- **pnpm**: `12.14.0`
- **Rust / Cargo** _(optional)_: Only needed if you modify `native/resource-monitor`

### Installation

```bash
git clone https://github.com/ianimatethings12-stack/deck-code.git
cd deck-code
pnpm install
```

Optionally copy `.env.example` to `.env` if you are testing Deck Connect or cloud-relay integrations:

```bash
cp .env.example .env
```

### Running Locally

```bash
# Start full development environment
pnpm dev

# Start specific targets
pnpm dev:server
pnpm dev:web
pnpm dev:desktop
```

## Code Quality & Checks

Before opening a pull request, please ensure your changes pass typechecking, linting, formatting, and relevant tests:

```bash
# Typecheck all workspace packages
pnpm typecheck

# Run linter
pnpm lint

# Check code formatting (or run `pnpm fmt` to auto-format)
pnpm fmt:check

# Build apps
pnpm build
```

If you modified `native/resource-monitor`:

```bash
pnpm test:resource-monitor
```

## Pull Request Process

1. **Fork the repository** and create a descriptive branch from `main` (e.g., `fix/sidebar-scroll` or `feat/new-provider`).
2. **Keep changes focused** — smaller, single-purpose PRs are easier to review and merge.
3. **Preserve existing behavior and documentation** unless intentionally changing them.
4. **Update or add tests** when fixing bugs or adding new functionality.
5. **Fill out the Pull Request template** with a clear summary, testing notes, and screenshots for UI changes.

## Commit Guidelines

We encourage clear, descriptive commit messages (e.g., following Conventional Commits):

- `feat: ...` for new features
- `fix: ...` for bug fixes
- `docs: ...` for documentation changes
- `chore: ...` for maintenance or tooling updates
- `refactor: ...` for code refactoring without behavior changes
