import type { Dataset } from '../../types/data';

export interface Edge {
  from: string;
  to: string;
  count: number;
  totalAmount: number;
  firstTs: string;
  lastTs: string;
}

export interface Adjacency {
  outgoing: Map<string, Edge[]>;
  incoming: Map<string, Edge[]>;
  edges: Edge[];
}

/** Aggregates transactions per directed (from, to) pair. */
export function buildAdjacency(dataset: Dataset): Adjacency {
  const byPair = new Map<string, Edge>();

  for (const tx of dataset.transactions) {
    const key = `${tx.from}\u0000${tx.to}`;
    const existing = byPair.get(key);
    if (existing === undefined) {
      byPair.set(key, {
        from: tx.from,
        to: tx.to,
        count: 1,
        totalAmount: tx.amount,
        firstTs: tx.timestamp,
        lastTs: tx.timestamp,
      });
    } else {
      existing.count += 1;
      existing.totalAmount += tx.amount;
      if (tx.timestamp < existing.firstTs) existing.firstTs = tx.timestamp;
      if (tx.timestamp > existing.lastTs) existing.lastTs = tx.timestamp;
    }
  }

  const edges = Array.from(byPair.values());
  const outgoing = new Map<string, Edge[]>();
  const incoming = new Map<string, Edge[]>();

  for (const edge of edges) {
    const out = outgoing.get(edge.from);
    if (out === undefined) {
      outgoing.set(edge.from, [edge]);
    } else {
      out.push(edge);
    }
    const inc = incoming.get(edge.to);
    if (inc === undefined) {
      incoming.set(edge.to, [edge]);
    } else {
      inc.push(edge);
    }
  }

  return { outgoing, incoming, edges };
}
