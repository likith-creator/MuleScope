# MuleScope — Cross-Bank Mule Network Detection

MuleScope is a synthetic, interactive cross-bank graph analytics dashboard that separates legitimate high-volume hubs (such as payment aggregators) from coordinated money-mule rings before funds disperse.

> **Simulation Notice:** All accounts, banks, transactions, and metrics in this application are synthetically generated. No real customer or banking data is used.

---

## Features

- **Landing Page & 3D Network Core:** High-contrast dark-mode hero featuring a lightweight 60fps canvas + SVG `HeroOrbitSphere` with glowing, counter-rotating lime, cyan, and crimson orbital rings.
- **Network Posture (Overview):** KPI summary strip, risk score distribution chart, flagged accounts by bank, a side-by-side **Legitimate Hub vs. Mule Collector** contrast panel (`ContrastPanel`), and a **Top 10 Riskiest Accounts** leaderboard (`TopAccountsTable`).
- **Network Explorer:** Interactive graph explorer to inspect accounts, connections, and ring clusters across 6 synthetic banks.
- **Investigations (Case Queue):** Account queue, case summary card, ring vortex chart, and fund-flow tracing.
- **Evaluation Lab:** Detector performance metrics, confusion matrix, threshold slider, and error analysis.
- **Methodology:** Documentation explaining how structure, timing, and flow signals score accounts while dampening legitimate hubs.
- **Upgraded App Sidebar:** Collapsible navigation grouped into **Monitoring** and **Analysis & Lab**, animated active indicator, live **Core Status** telemetry card, and responsive mobile drawer.

---

## Tech Stack

- **Framework:** React + TypeScript + Vite
- **Routing:** React Router DOM
- **Styling:** Tailwind CSS (`Inter` for UI/headings, `IBM Plex Mono` for metrics, IDs, and tabular digits)
- **Motion:** Framer Motion
- **Icons:** Lucide React

---

## Getting Started

1. **Install dependencies:**
   ```bash
   npm install