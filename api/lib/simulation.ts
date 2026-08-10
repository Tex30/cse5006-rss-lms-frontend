// Marker for generated traffic. Michael Teixeira.
//
// Its own module, with no framework imports, so both the metrics aggregation
// (which runs inside Next) and scripts/simulate-traffic.ts (which runs as a
// plain script) can agree on the prefix without either pulling in the other's
// dependencies.

/** Client id prefix identifying a row written by the traffic generator. */
export const SIMULATED_CLIENT_PREFIX = "sim_";

/** Value stored in MetricSnapshot.source for backfilled snapshots. */
export const SIMULATED_SOURCE = "simulated";
