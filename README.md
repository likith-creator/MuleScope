# MuleScope

MuleScope detects mule-account networks across banks using graph analysis on synthetic data. It is a hackathon demo built for the fintech-for-social-good track: the goal is to show how money-mule rings that span several institutions can be surfaced from transfer graphs that no single bank can see on its own.

## Stack

- Vite
- React 18
- TypeScript
- Tailwind CSS
- react-router-dom
- framer-motion
- lucide-react
- zustand
- recharts

Fonts: Space Grotesk (headings), Inter (body), JetBrains Mono (numbers and IDs).

## Getting started

```bash
npm install
npm run dev
npm run build
npm run typecheck
```

## Project structure

```
src/
  components/
    ui/        Reusable design-system primitives (GlassCard, Button, StatTile, ...)
    layout/    App shell: Sidebar, TopBar, PageTransition, AppLayout
  pages/       Route-level pages
  lib/         Pure helpers and static configuration (navigation, formatting, class names)
  store/       Zustand stores for UI state
  types/       Shared TypeScript types
  styles/      Global styles, theme tokens and Tailwind layers
```

## Status

This is the app shell and design system only. Routing, layout, theme and reusable UI components are in place. Data generation, graph analysis and detection logic are not built yet and will follow in later steps.

## Synthetic data

All data used by MuleScope is synthetic. No real customer data, account numbers or bank records are used anywhere in this project.
