# Deployment runbook

Deploying the stack to a single cloud VM (AWS EC2 or Azure), running the same
`docker-compose.yml` that runs locally.

**Why a single VM rather than ECS, Fargate or Container Apps.** The point of the
Docker work was that the stack starts anywhere with one command. Deploying it
that way demonstrates that claim; rewriting it for a container orchestrator
would replace a working, explainable design with new risk for no marks.

---

## 0. Before touching the cloud

Everything below assumes the proxied stack already works locally. Confirm it,
because a problem found here is far cheaper than the same problem found on a
server:

```powershell
docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build
npx playwright test -c playwright.proxy.config.ts     # expect 12 passed
```

Then check the built bundle contains no absolute API address:

```powershell
docker exec rss-frontend sh -c "grep -ro 'localhost:4080' /app/.next/static | wc -l"
# expect 0
```

If that returns anything other than 0, the frontend was not built with
`NEXT_PUBLIC_API_URL=same-origin` and every browser-side page will fail once
deployed.

---

## 1. Build and push the images

`next build` needs more memory than a small instance comfortably has, and a
build that dies half-way turns a two-minute deploy into a long afternoon. Build
locally, push, and let the server pull.

```powershell
$env:REGISTRY = "<your-docker-hub-username>"

docker login
docker compose -f docker-compose.yml -f docker-compose.prod.yml build
docker compose -f docker-compose.yml -f docker-compose.prod.yml push api frontend
```

Only `api` and `frontend` are pushed — `postgres` and `nginx` are stock public
images the server pulls directly.

---

## 2. Provision the instance

| Setting | Value | Why |
|---|---|---|
| Type | 2 GB RAM minimum (`t3.small` / `B1ms`), 4 GB comfortable | Three containers plus Postgres |
| Storage | 20 GB | Images, database volume, request logs |
| Port 80 | open to `0.0.0.0/0` | The application |
| Port 22 | **your IP only** | Administration |
| Ports 3000 / 4080 | closed | Published on the host for debugging; the firewall is what closes them to the world |
| Static IP | Elastic IP / static public IP | Otherwise the address changes on every stop-start |

Attach the static IP **before** the demo, not after — a changed address is the
classic morning-of failure.

---

## 3. Install Docker on the instance

Amazon Linux 2023:

```bash
sudo dnf install -y docker
sudo systemctl enable --now docker
sudo usermod -aG docker ec2-user
# log out and back in for the group to apply

sudo mkdir -p /usr/local/lib/docker/cli-plugins
sudo curl -SL https://github.com/docker/compose/releases/latest/download/docker-compose-linux-x86_64 \
  -o /usr/local/lib/docker/cli-plugins/docker-compose
sudo chmod +x /usr/local/lib/docker/cli-plugins/docker-compose
docker compose version
```

Ubuntu:

```bash
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker ubuntu
```

---

## 4. Deploy

Only four files are needed on the server — no source code, because the images
are prebuilt:

```
docker-compose.yml
docker-compose.prod.yml
nginx/nginx.conf
.env
```

```bash
mkdir -p ~/rss/nginx && cd ~/rss
# copy the four files up (scp, or paste them)

cat > .env <<'EOF'
POSTGRES_PASSWORD=<a real password, not the development one>
REGISTRY=<your-docker-hub-username>
EOF
```

> **The password only applies on the very first start.** Postgres reads
> `POSTGRES_PASSWORD` when it initialises an empty data directory and ignores it
> afterwards. Setting it on a volume that already exists changes nothing, and
> the API will then fail to authenticate. If you need to change it later,
> either `ALTER USER` inside Postgres or destroy the volume with
> `docker compose down -v` — which also destroys the data.

```bash

docker compose -f docker-compose.yml -f docker-compose.prod.yml pull
docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d
```

The one-shot `migrate` container applies migrations and seeds before the API
starts — the same ordering that runs locally, so nothing special happens here.

Then give the dashboard something to show:

```bash
docker compose exec api npm run simulate
```

---

## 5. Verify against the public address

Not "the home page loaded". Walk the path a marker will:

```bash
curl -s -o /dev/null -w "%{http_code}\n" http://<public-ip>/health   # 200
curl -s http://<public-ip>/api/rss | head -20                        # RSS XML
```

Then in a browser, from a machine that is **not** the server:

- [ ] Home, Feeds, RSS Client, Dashboard, Reports, Admin, About, Status all load
- [ ] **Dashboard tiles populate** — this is the real test that the proxy works,
      because it proves the browser reached the API
- [ ] Create a post in Admin → it appears in Feeds → it appears in `/api/rss`
- [ ] Create an empty feed → the warning alert fires → delete it → it clears
- [ ] Download the report CSV
- [ ] Stop the API container → the dashboard shows its stale-data warning rather
      than zeroes → start it again

If the pages load but every number is empty, the frontend image was built
without `same-origin`. Rebuild and push it.

---

## 5b. Observability stack

Add the third overlay to run Jaeger, Zipkin, Prometheus and the OpenTelemetry
Collector alongside the application:

```bash
docker compose -f docker-compose.yml -f docker-compose.prod.yml -f docker-compose.otel.yml up -d --build
```

| UI | Port | Answers |
|---|---:|---|
| Jaeger | 16686 | where did the time go inside this request |
| Zipkin | 9411 | span-by-span breakdown of one call |
| Prometheus | 9090 | metrics, including the collector's own health |

Those three ports must be opened in the security group **individually** — a
missing one is the usual cause of "everything works except that one screen".

**This does not replace the request log.** The two answer different questions:
`RequestLog` feeds the dashboard (how much traffic, which feeds, which
clients), while traces show where time went inside a single request. The
instance needs roughly 8 GB of memory to run both comfortably — a t3.large.

Verify the whole pipeline in one command:

```powershell
.\preflight.ps1 -BaseUrl http://<public-ip>
```

Add `-NoOtel` when running without the observability overlay.

---

## 6. Restarting after the lab session expires

AWS Academy Lab sessions stop the instance. The **database survives** because
Postgres uses a named volume, so this is a restart rather than a redeploy:

```bash
cd ~/rss
docker compose -f docker-compose.yml -f docker-compose.prod.yml -f docker-compose.otel.yml up -d
docker compose ps                # everything Up, postgres and nginx healthy
curl -s -o /dev/null -w "%{http_code}\n" http://localhost/health
```

**Start the lab at least an hour before a demo.** If the instance has a new
public address, nothing in the application needs changing — the browser uses
relative paths — but any bookmark does.

---

## 7. Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| Pages load, all figures empty | Frontend built without `same-origin` | Rebuild with the prod overlay, push, pull |
| 502 from nginx | An upstream container is not up | `docker compose ps`, then `logs api` |
| API restarting | Cannot reach Postgres | Check `DATABASE_URL` and that postgres is healthy |
| `unique clients` stuck at 1 | `X-Forwarded-For` not reaching the API | Confirm the `proxy_set_header` block in `nginx/nginx.conf` |
| Out of memory during build | Building on the instance | Build locally and push instead |
| Address changed after restart | No static IP | Attach an Elastic IP / static IP |

---

## Known limitations

Worth stating plainly rather than being asked:

- **Single instance, no redundancy.** The JMeter results show saturation around
  300 requests/second; the fix is more instances behind a load balancer.
- **No HTTPS.** That needs a domain name and a certificate. Everything is
  served over plain HTTP.
- **No authentication on the admin page.** Anyone reaching the address can
  publish. Acceptable for an assessment demonstration, not for anything real.
- **The request log grows without bound.** At scale it would be sampled, and
  old rows pruned once the metric snapshots have captured the trend.
- **Academy Lab sessions expire**, so the deployment is not continuously
  available.
