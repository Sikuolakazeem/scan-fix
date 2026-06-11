# ScanFix

A modern TypeScript + React application for scanning QR codes, previewing results, and reporting issues. This repository contains the frontend built with Vite and React, plus integrations (e.g. Supabase) used by the app.

## Features

- Scan QR codes and preview results
- Report issues via an in-app dialog
- Authentication routes and protected areas
- Dashboard, labels, maintenance, scanning and settings pages
- Integrates with Supabase for backend services

## Tech stack

- React (TypeScript)
- Vite
- TanStack Router & React Query
- Supabase (client present under src/integrations/supabase)
- TailwindCSS + utility components
- ESLint + Prettier for linting/formatting

## Prerequisites

- Node.js 18+ (or your preferred Node 18+ runtime)
- npm, yarn, or pnpm

## Quick start

1. Install dependencies

```bash
npm install
# or: pnpm install
# or: yarn
```

2. Run development server

```bash
npm run dev
```

3. Build for production

```bash
npm run build
```

4. Preview a production build locally

```bash
npm run preview
```

5. Lint and format

```bash
npm run lint
npm run format
```

Script mapping is taken from package.json and includes: dev, build, build:dev, preview, lint, and format.

## Project structure (high level)

- src/ — application source
  - main.tsx, client.tsx — app entry points
  - routes/ — route components and route tree
  - components/ — UI components and shared UI primitives
  - lib/ — helpers, API clients, and utility code
  - integrations/ — third-party integrations (e.g. Supabase)

## Environment variables

If the app uses Supabase or other services, create a .env or provide environment variables as required by your deployment. Look for references to SUPABASE\_ or similar keys in src/integrations/supabase.

## Contributing

- Open an issue for bugs or feature requests
- Follow the existing code style and run npm run lint and npm run format before submitting a PR

## License

This repository does not include a license file. Add a LICENSE at the project root or consult the project owner.

---

If you want, I can also:

- Add a CONTRIBUTING.md and CODE_OF_CONDUCT file
- Add example .env.example with required environment variables
- Update README with deployment instructions for a chosen hosting provider
