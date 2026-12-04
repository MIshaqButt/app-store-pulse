# Contributing to App Store Pulse

Contributions, bug reports, and feature ideas are welcome!

## Development Workflow

1. Fork the repository and create a feature branch:
   ```bash
   git checkout -b feat/your-feature
   ```
2. Install dependencies and run locally:
   ```bash
   npm install
   npm run dev
   ```
3. Before opening a Pull Request, ensure all checks pass:
   ```bash
   npm run typecheck
   npm test
   npm run build
   ```

## Ideas for Contributions
- Multi-country storefront rating comparison matrix
- Historical rating trend persistence (SQLite / Postgres / Vercel KV adapter)
- Slack / Discord webhook alerts when a rating drops below a threshold
- Play Store review sentiment integration
