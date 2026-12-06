<div align="center">
  <img src="assets/prod/deck-black-web-icon-192x192.png" alt="Deck Code Logo" width="96" height="96" />
  <h1>Deck Code</h1>
  <p>
    <strong>A multi-provider AI coding workspace across Desktop, Web, and Mobile.</strong>
  </p>
  <p>
    <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-blue.svg" alt="License: MIT" /></a>
    <a href="CONTRIBUTING.md"><img src="https://img.shields.io/badge/PRs-welcome-brightgreen.svg" alt="PRs Welcome" /></a>
    <a href="https://nodejs.org/"><img src="https://img.shields.io/badge/Node.js-26.13.1-339933.svg" alt="Node.js 26.13.1" /></a>
    <a href="https://pnpm.io/"><img src="https://img.shields.io/badge/pnpm-12.14.0-F69220.svg" alt="pnpm 12.14.0" /></a>
  </p>
</div>

---

## Overview

**Deck Code** (`@deckcode/monorepo`) is an open-source, multi-provider AI development environment and orchestration platform. It brings together local and remote coding agents, git worktree management, source control and issue tracker integrations, and native desktop/mobile/web clients in a single TypeScript monorepo.

## Features

- **Multi-Provider AI Orchestration** — Modular provider packages supporting ACP, Cursor, OpenCode, OpenAI-compatible endpoints, Grok, Kiro, Muse, Pi, and more.
- **Cross-Platform Clients** — Electron desktop app (`apps/desktop`), React web client (`apps/web`), mobile client (`apps/mobile`), and Node.js server (`apps/server`).
- **Source Control Integrations** — Built-in support for GitHub, GitLab, Bitbucket, Azure DevOps, Forgejo, and more.
- **Issue Tracker & Secret Integrations** — Connect Linear and Jira issue trackers, plus 1Password and other secret providers.
- **Remote Environments** — Connect to remote machines over SSH and Tailscale.
- **Native Resource Monitor** — Rust-based system resource monitor (`native/resource-monitor`).

## Repository Structure

```text
deck-code/
├── apps/
│   ├── desktop/          # Electron desktop application (@deckcode/desktop)
│   ├── marketing/        # Marketing & landing site (@deckcode/marketing)
│   ├── mobile/           # Mobile client application
│   ├── server/           # Backend server & orchestration runtime (deck)
│   └── web/              # Web frontend application
├── packages/
│   ├── client-runtime/   # Shared client runtime & operations
│   ├── contracts/        # Shared RPC, IPC, and domain contracts
│   ├── provider-*/       # AI provider integrations (ACP, Cursor, OpenCode, etc.)
│   ├── secret-provider-*/# Secret management integrations (1Password, etc.)
│   ├── source-control-*/ # Git hosting integrations (GitHub, GitLab, Bitbucket, etc.)
│   ├── issue-tracker-*/  # Issue tracker integrations (Jira, Linear)
│   ├── shared/           # Shared utilities
│   ├── ssh/              # SSH launcher & remote helpers
│   └── tailscale/        # Tailscale networking helpers
├── native/
│   └── resource-monitor/ # Rust native resource monitor
├── docs/                 # Architecture & design documentation
├── scripts/              # Dev, build, and release automation scripts
└── assets/               # App icons and brand assets
```

## Prerequisites

- **Node.js**: `26.13.1` (see `engines` in [`package.json`](package.json))
- **pnpm**: `12.14.0` (`corepack enable` or install via `npm i -g pnpm@12.14.0`)
- **Rust / Cargo** _(optional)_: Required only when building `native/resource-monitor`

## Getting Started

1. **Clone the repository**

   ```bash
   git clone https://github.com/ianimatethings12-stack/deck-code.git
   cd deck-code
   ```

2. **Install dependencies**

   ```bash
   pnpm install
   ```

3. **Configure environment variables _(optional)_**

   Copy `.env.example` to `.env` if you want to configure Deck Connect, Clerk, or relay settings:

   ```bash
   cp .env.example .env
   ```

4. **Start development**

   ```bash
   # Run full dev environment
   pnpm dev

   # Or run individual targets
   pnpm dev:server
   pnpm dev:web
   pnpm dev:desktop
   ```

## Common Scripts

| Command                      | Description                                      |
| ---------------------------- | ------------------------------------------------ |
| `pnpm dev`                   | Start the development runner                     |
| `pnpm dev:desktop`           | Start the Electron desktop app in dev mode       |
| `pnpm dev:server`            | Start the backend server in dev mode             |
| `pnpm dev:web`               | Start the web frontend in dev mode               |
| `pnpm build`                 | Build all applications in `apps/*`               |
| `pnpm build:desktop`         | Build the desktop app and server                 |
| `pnpm typecheck`             | Run TypeScript typechecking across the workspace |
| `pnpm lint`                  | Run workspace linter                             |
| `pnpm fmt`                   | Format code                                      |
| `pnpm fmt:check`             | Check formatting without modifying files         |
| `pnpm test:resource-monitor` | Run Rust tests for the native resource monitor   |

## Contributing

Contributions are welcome! Please read our [Contributing Guide](CONTRIBUTING.md) and [Code of Conduct](CODE_OF_CONDUCT.md) before opening an issue or pull request.

## Security

If you discover a security vulnerability, please follow the instructions in [SECURITY.md](SECURITY.md) instead of opening a public issue.

## License

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for details.
