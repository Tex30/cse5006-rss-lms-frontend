# Load test results

Apache JMeter 5.6.3 · OpenJDK 21 · Windows 11, 5 stages
Test plan: [`rss-server-load.jmx`](rss-server-load.jmx)
Generated from the raw `.jtl` files by [`summarise.mjs`](summarise.mjs)

**Target: `localhost:4080` only.** The host and port are JMeter properties
defaulting to localhost, so the plan cannot be pointed at someone else's
machine by accident. Load testing infrastructure you do not own is a
denial-of-service attack.

Each virtual user makes three requests — `/health`, `/api/rss`, `/api/posts` —
which is what a real consumer of this API does. Every stage sends an
`X-Client-Id` of `jmeter-stage-<n>`, so the load appears in the dashboard as a
named client rather than as anonymous noise.

## Results

| Virtual users | Samples | Errors | Error % | Avg ms | p50 | p95 | p99 | Max ms | Req/s |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 1 | 3 | 0 | 0.00% | 37 | 21 | 76 | 76 | 76 | 25.9 |
| 10 | 30 | 0 | 0.00% | 29 | 12 | 116 | 116 | 116 | 18.9 |
| 100 | 300 | 0 | 0.00% | 14 | 8 | 42 | 103 | 177 | 31.2 |
| 1,000 | 3,000 | 0 | 0.00% | 71 | 6 | 287 | 1,129 | 1,359 | 97.3 |
| 10,000 | 30,000 | 475 | 1.58% | 2,591 | 42 | 9,445 | 30,002 | 30,015 | 301.6 |

### Response codes per stage

- **1 user:** 200 × 3
- **10 users:** 200 × 30
- **100 users:** 200 × 300
- **1,000 users:** 200 × 3,000
- **10,000 users:** 200 × 29,525, timeout × 475

## What the numbers say

### 1 to 100 users — no meaningful load

Response times stay under 20 ms on average with no failures. The average at 100
users (14 ms) is *lower* than at 1 user (37 ms), which looks wrong until you
account for warm-up: the single-user run pays for JIT compilation, the first
database connection and an unprimed query plan across only three samples. By
100 users those costs are amortised. **The first few requests to any server are
not representative, and a load test with three samples measures start-up, not
throughput.**

### 1,000 users — queueing begins

Still zero errors, but the shape changes: the median is 6 ms while the 99th
percentile is 1,129 ms. Most requests are served immediately and a minority
wait behind them. **This is the point worth watching in production** — the
average (71 ms) looks healthy and hides the fact that one request in a hundred
is taking over a second.

### 10,000 users — saturation

Throughput plateaus at ~300 requests/second while latency rises 36×. That
combination is the definition of a saturated system: extra load no longer buys
extra work done, it only buys queue depth.

The failures are **client-side timeouts at exactly 30 seconds**, which is the
`response_timeout` configured in the test plan — not server errors. The API
never returned a 5xx. It got slower until JMeter gave up waiting.

### The finding I did not expect

The dashboard recorded **29,951 requests** from `client_jmeter-stage-10000`,
but JMeter only counted 29,525 successes. The server completed roughly 426
requests that the client had already abandoned.

That gap is the whole lesson of the exercise. From the server's point of view
it succeeded; from the user's point of view it failed. **A dashboard measuring
only server-side success would have reported a perfect run.** It is also why
the error rate here is worth reading alongside response time rather than on its
own.

## Why it saturates where it does

The API is a single Node.js process in a single container, sharing one Postgres
connection pool, with no clustering or caching. Node executes JavaScript on one
thread, so concurrent requests are interleaved rather than run in parallel — a
plateau around a few hundred requests per second is the expected shape, not a
defect.

The realistic improvements, in the order I would actually do them:

1. **Cache `/api/rss`.** The feed changes only when a post is published, but it
   is regenerated from the database on every request. This is the single
   biggest win and the easiest.
2. **Run more than one instance.** `docker compose up --scale api=4` behind a
   load balancer would use the other CPU cores.
3. **Raise the Postgres connection pool**, which is currently at the Prisma
   default and becomes the bottleneck once the app can issue more concurrent
   queries.
4. **Sample the request log.** At 300 requests/second, logging every request is
   an insert per request — the instrumentation itself becomes load.

## Reproducing

The stack must be running (`docker compose up -d`), then:

```powershell
# from the repo root
.\load-tests\run-stages.ps1
node load-tests\summarise.mjs
```

Or one stage at a time:

```powershell
jmeter -n -t load-tests\rss-server-load.jmx `
  -Jthreads=100 -Jrampup=10 -Jloops=1 `
  -l load-tests\results\stage-00100.jtl
```

The 10,000-user stage needs a larger JVM heap than the default; `run-stages.ps1`
sets it.
