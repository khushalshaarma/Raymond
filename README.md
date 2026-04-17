# Raymond’s Tree-Based Mutual Exclusion Simulator

An interactive simulator visualizing Raymond’s tree-based mutual exclusion algorithm. Built with React + Vite, TailwindCSS, D3 for layout, Framer Motion for animations and Lucide icons.

Features
- Tree visualization with nodes showing ID, token status and request queue
- Token movement animations
- User can click nodes to request the critical section
- Control panel: Start, Pause, Reset, Generate Random Requests, Speed slider
- Live algorithm log

Getting started

1. Install dependencies

   npm install

2. Run the dev server

   npm run dev

How it works

This is a simplified simulation of Raymond’s algorithm tailored for visualization. Nodes have local queues and the token is passed along the tree to honor requests. Only one node may enter the critical section at a time — this is enforced by the token ownership.

Files
- `src/algorithm/raymondAlgorithm.js` — simulation core
- `src/components` — React components for the nodes, graph, controls and logs
- `src/App.jsx` — application glue and UI

Notes
- The simulator is designed for clarity and education; it simplifies parts of the protocol (timing and message delays) to make the token flow and queues visible.
