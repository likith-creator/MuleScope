<img width="408" height="41" alt="image" src="https://github.com/user-attachments/assets/c748087a-2748-43b6-b802-2caca9895bcf" />MuleScope

Cross-bank money-mule network detection.

MuleScope builds one transaction graph across banks, scores every account from 0 to 100, and groups linked suspicious accounts into ring cases. It separates coordinated mule rings from legitimate high-volume merchants, and every alert comes with the reason codes behind it.

Simulation notice: All accounts, banks, transactions and metrics in this project are synthetically generated. No real customer or banking data is used.

Live demo: [https://mulescope-1.onrender.com]


The problem

Money mules move fraud proceeds through several accounts across several banks within minutes. Each bank sees only one leg of the chain, so its alert usually fires after the money has moved on.

Legitimate payment aggregators have the same fan-in and fan-out shape, so simple volume rules flag the wrong accounts. On our test data, a plain "busy account" rule flags 41 of 47 genuine hubs and catches 0 of 100 planted mules.

How it works
risk score = signals − protections + neighbours
Build the graph. 2,400 accounts, 30,000 transactions, 6 banks, 14 planted mule rings.
Read 11 behavioural signals. Rapid pass-through, fan-in/fan-out, circular flow, structuring, cross-bank hopping, dormant bursts, shared devices, new-account volume, low retention, cash-out proximity and risky neighbourhood.
Apply hub protections. 6 protections for genuine merchants (regular settlement, diverse stable counterparties and others) remove up to 45 points.
Add neighbour risk. 2 passes of risk from connected accounts add up to 15 points.
Score with reasons. A 0 to 100 score with reason codes. Alert thresholds: medium at 30, high at 65.
Group into rings. Linked suspicious accounts become one case.

All weights, thresholds and protections live in one config object (src/lib/detection/config.ts), so the detector can be tuned without code changes.

Results

Measured on the shipped code with the seeded synthetic data (seed 2026, default thresholds):

Metric	Value
Precision	95.3%
Recall	82.0%
F1 score	0.882
False-positive rate	0.17%
Legitimate hubs kept under the alert threshold	47 of 47
	Flagged	Not flagged
Planted mules (100)	82	18
Legitimate accounts (2,300)	4	2,296

Recall by planted pattern: circular ring 100%, dormant burst 100%, cross-bank chain 93%, rapid pass-through 88%, fan-in/fan-out 57%, structuring 57%.

Known limits: fan-in/fan-out and structuring are the weakest patterns, and four group-buy organisers are still false positives. These are the first things we would improve.

Reproduce the numbers with npm run check:detect.

Features
Landing page with an animated network core.
Overview. KPI strip, risk score distribution, flagged accounts by bank, a legitimate-hub versus mule-collector contrast panel, and a Top 10 riskiest accounts table.
Network Explorer. Interactive graph of accounts, connections and ring clusters across 6 banks.
Investigations. Account queue, case summary, fund-flow trace and ring view, ending in a decision (freeze, escalate or clear).
Evaluation Lab. Precision, recall, confusion matrix, live threshold slider and error analysis.
Methodology. How the signals, protections and neighbour passes produce a score.
Tech stack
React 18, TypeScript, Vite
React Router, Zustand
Tailwind CSS, Framer Motion, Lucide React
Recharts
Detection engine written in TypeScript and run in the browser
Getting started

Requires Node.js 18 or newer.

bash
npm install
npm run dev

The app opens at http://localhost:5173.

Scripts
Command	What it does
npm run dev	Start the dev server
npm run build	Type-check and build to dist/
npm run preview	Preview the production build
npm run typecheck	Run the TypeScript check only
npm run check:data	Validate the synthetic data generator
npm run check:detect	Run the detector and print precision, recall and per-pattern recall
npm run diagnose	Print feature distributions used for calibration
Project structure
src/
  components/     UI by page: overview, network, investigations, evaluation, layout
  lib/data/       Seeded synthetic data generator
  lib/detection/  Features, scoring, clustering, config, evaluation
  pages/          Landing, Overview, Network, Investigations, Evaluation, Methodology
  store/          Zustand stores for data, detection and UI state
  types/          Shared TypeScript types
scripts/          Data and detection check scripts
Deployment

MuleScope is a static site. On Render, create a Static Site with:

Setting	Value
Build command	npm install && npm run build
Publish directory	dist
Rewrite rule	/* to /index.html (needed for client-side routing)
Roadmap
Graph neural network scoring. Learn weights from labelled rings and keep reason codes.
Federated cross-bank sharing. Hashed IDs and secure aggregation, so banks share signal and not customers.
Live streaming and alert API. Sub-second scoring with webhooks into case management.
Analyst feedback loop. Confirm and clear decisions tune the weights and fix the weakest patterns.
Auto-drafted STR report. One click turns a ring into an evidence pack.
Red-team mode. A generator invents new evasion tactics to stress-test the detector.

The same engine could also apply to card chargeback rings, refund abuse, crypto off-ramp layering and insurance claim rings.

Context

India's UPI network handled 2,264 crore transactions in March 2026 across 691 live banks (PIB, 13 May 2026), and RBI reported its MuleHunter.AI tool running in 26 banks (Lok Sabha reply, 16 Mar 2026). Per-bank tools see one ledger. MuleScope adds the cross-bank ring view and is designed to work alongside them.
