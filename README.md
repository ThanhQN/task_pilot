## Task Pilot

Task Pilot is a local-first productivity workspace built with Next.js 16 and React 19. It combines:

- task management
- learning cards
- daily goal reflection
- a hierarchical knowledge tree
- JSON import/export tools

## Development

Run the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Scripts

- `npm run dev` starts the local dev server
- `npm run lint` runs ESLint
- `npm run build` creates a production build
- `npm run start` serves the production build

## Architecture

- `app/` contains the App Router entrypoints
- `components/` contains shared layout and UI building blocks
- `features/` contains view-specific UI for tasks, reflections, knowledge, and tools
- `state/` contains the client state provider and reducer
- `lib/` contains domain types, normalization, seed data, and utility functions

## Data Model

App data is stored in `localStorage` and can be exported/imported as JSON from the Tools view.

## Notes

- This project uses the App Router, so server components remain the default unless a file explicitly opts into `"use client"`.
- The repository intentionally uses CSS modules instead of Tailwind utilities.
