// Turns raw JMeter .jtl output into the results table. Michael Teixeira.
//
// JMeter's own Summary Report is a GUI panel; this produces the same figures as
// a committed file so the results are reviewable without opening JMeter, and so
// each stage can be compared with the ones either side of it.
//
//   node load-tests/summarise.mjs > load-tests/results.md
import { readdirSync, readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const RESULTS_DIR = join(dirname(fileURLToPath(import.meta.url)), "results");

/** Nearest-rank percentile over a sorted array. */
function percentile(sorted, p) {
  if (sorted.length === 0) return 0;
  const rank = Math.ceil((p / 100) * sorted.length);
  return sorted[Math.min(rank, sorted.length) - 1];
}

/**
 * A real CSV reader, because splitting on newlines is wrong here.
 *
 * A failed sample's failureMessage is quoted and contains line breaks, so one
 * record spans several physical lines. Splitting by line dropped every failed
 * row — which meant the summary reported a clean 0% error rate for a stage
 * that actually failed 475 requests. Losing precisely the rows that matter is
 * the worst possible parsing bug, so this walks the file character by
 * character and respects quoting.
 */
function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];

    if (inQuotes) {
      if (char === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += char;
      }
      continue;
    }

    if (char === '"') inQuotes = true;
    else if (char === ",") {
      row.push(field);
      field = "";
    } else if (char === "\n") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else if (char !== "\r") {
      field += char;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

function parseStage(file) {
  const rows = parseCsv(readFileSync(join(RESULTS_DIR, file), "utf8"));
  const header = rows[0];
  const idx = {
    timeStamp: header.indexOf("timeStamp"),
    elapsed: header.indexOf("elapsed"),
    success: header.indexOf("success"),
    responseCode: header.indexOf("responseCode"),
  };

  const elapsed = [];
  const codes = new Map();
  let failures = 0;
  let first = Infinity;
  let last = 0;

  for (const cells of rows.slice(1)) {
    if (cells.length < header.length) continue;

    const ms = Number(cells[idx.elapsed]);
    const started = Number(cells[idx.timeStamp]);
    elapsed.push(ms);
    first = Math.min(first, started);
    last = Math.max(last, started + ms);
    if (cells[idx.success] !== "true") failures += 1;

    // Timeouts arrive as a long Java exception string rather than a status.
    const raw = cells[idx.responseCode];
    const code = raw.startsWith("Non HTTP response code")
      ? `timeout (${raw.split(":").pop()?.trim() ?? "unknown"})`
      : raw;
    codes.set(code, (codes.get(code) ?? 0) + 1);
  }

  elapsed.sort((a, b) => a - b);
  const durationSec = (last - first) / 1000;

  return {
    threads: Number(file.match(/stage-(\d+)\.jtl/)[1]),
    samples: elapsed.length,
    failures,
    errorRate: elapsed.length > 0 ? (failures / elapsed.length) * 100 : 0,
    avg: Math.round(elapsed.reduce((a, b) => a + b, 0) / (elapsed.length || 1)),
    min: elapsed[0] ?? 0,
    max: elapsed[elapsed.length - 1] ?? 0,
    p50: percentile(elapsed, 50),
    p90: percentile(elapsed, 90),
    p95: percentile(elapsed, 95),
    p99: percentile(elapsed, 99),
    throughput: durationSec > 0 ? elapsed.length / durationSec : 0,
    codes: [...codes.entries()].sort((a, b) => b[1] - a[1]),
  };
}

const stages = readdirSync(RESULTS_DIR)
  .filter((file) => file.endsWith(".jtl"))
  .map(parseStage)
  .sort((a, b) => a.threads - b.threads);

console.log("| Virtual users | Samples | Errors | Error % | Avg ms | p50 | p95 | p99 | Max ms | Req/s |");
console.log("|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|");
for (const s of stages) {
  console.log(
    `| ${s.threads.toLocaleString("en-AU")} | ${s.samples.toLocaleString("en-AU")} | ${s.failures} | ${s.errorRate.toFixed(2)}% | ` +
      `${s.avg} | ${s.p50} | ${s.p95} | ${s.p99} | ${s.max.toLocaleString("en-AU")} | ${s.throughput.toFixed(1)} |`
  );
}

console.log("\n### Response codes per stage\n");
for (const s of stages) {
  const codes = s.codes.map(([code, count]) => `${code} × ${count.toLocaleString("en-AU")}`).join(", ");
  console.log(`- **${s.threads.toLocaleString("en-AU")} users:** ${codes}`);
}
