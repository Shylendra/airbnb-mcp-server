# airbnb-mcp-server

A **fully featured** [Model Context Protocol (MCP)](https://modelcontextprotocol.io) server that provides **mock Airbnb capabilities** for LLM agents. Search 50+ listings across 8 cities, book stays, message hosts, manage wishlists, write reviews, host properties, and browse experiences — all backed by deterministic, in-memory mock data.

Built in TypeScript with the official [`@modelcontextprotocol/sdk`](https://github.com/modelcontextprotocol/typescript-sdk).

It supports two transports out of the box:

- **stdio** — for desktop clients (Claude Desktop, MCP Inspector launching a subprocess).
- **Streamable HTTP** — for HTTP-based clients, with session management.
- **Vercel Streamable HTTP** — for serverless deployment at `/api/mcp` or `/mcp`.

> **⚠️ No authentication. Mock data only.** This server is intended for testing, learning, and building Airbnb-integrated AI applications. No real bookings are made.

---

## Mock data

On startup, the server seeds a realistic in-memory dataset:

| Entity | Count | Details |
|--------|-------|---------|
| Users | 20 | Names, photos, bios, languages, verification badges |
| Hosts | 12 | Response rates, superhost status, earnings data |
| Listings | 50 | Across 8 cities: NYC, Paris, Tokyo, Bali, Cape Town, Barcelona, Sydney, London |
| Reviews | 200+ | With 6 sub-ratings (cleanliness, communication, check-in, accuracy, location, value) |
| Experiences | 15 | 8 categories: food, nature, arts, music, sports, wellness, history, nightlife |
| Conversations | 10 | Multi-message threads with read receipts |
| Wishlists | 20 | 2 per user, enriched with listing previews |

All data is generated deterministically using [`@faker-js/faker`](https://fakerjs.dev/).

---

## Tools (29)

### Search & Discovery

| Tool | Description |
|------|-------------|
| `search_listings` | Search by location, dates, guests, price range, amenities, property type, superhost, instant book. Paginated, multi-sort. |
| `search_experiences` | Search by city, category, date, price, language. Sorted by rating. |
| `get_listing_details` | Full listing: photos, amenities, pricing, house rules, host info, reviews. |
| `get_listing_availability` | Day-by-day calendar with availability status and price overrides. |
| `get_experience_details` | Complete experience: host, duration, what's included, languages, photos. |

### Booking & Reservations

| Tool | Description |
|------|-------------|
| `get_price_quote` | Detailed breakdown: nightly rate × nights, cleaning fee, service fee, taxes, total. |
| `create_booking` | Create reservation. Validates availability, guest capacity, dates. Returns confirmation code. |
| `get_booking` | Retrieve by confirmation code with full price breakdown. |
| `cancel_booking` | Cancel with refund eligibility based on cancellation policy timing. |
| `modify_booking` | Change dates or guest count. Auto-recalculates total price. |
| `list_my_bookings` | List as guest or host. Filter: upcoming, past, cancelled, all. |

### Profiles & Reviews

| Tool | Description |
|------|-------------|
| `get_user_profile` | Public profile: name, photo, bio, languages, verifications, ratings. |
| `get_host_profile` | Host details: response rate, superhost, listings, reviews, enriched with user profile. |
| `get_reviews_for_user` | Reviews about a user, filterable by role. Paginated. |
| `get_reviews_for_listing` | Reviews with 6 category sub-ratings, min rating filter. Paginated. |

### Messaging

| Tool | Description |
|------|-------------|
| `send_message` | Send a message in an existing conversation. |
| `start_conversation` | Start a new thread with another user. Optionally linked to a booking. |
| `get_conversation` | Full thread with participant profile enrichment. |
| `list_conversations` | All conversations for a user with last-message previews. Paginated. |

### Wishlists

| Tool | Description |
|------|-------------|
| `create_wishlist` | Create public or private with name and description. |
| `get_wishlists` | All wishlists for a user. |
| `get_wishlist` | Single wishlist enriched with listing previews (title, city, price, rating, photo). |
| `add_to_wishlist` | Add a listing. |
| `remove_from_wishlist` | Remove a listing. |

### Host Management

| Tool | Description |
|------|-------------|
| `create_listing` | Create listing with title, description, amenities, pricing, house rules. |
| `update_listing` | Update title, description, base price, instant book, amenities. |
| `set_availability` | Block or unblock dates. Accepts array of YYYY-MM-DD. |
| `set_pricing` | Configure base rate, weekend premium, weekly/monthly discounts, seasonal overrides. |
| `get_earnings_dashboard` | Total earnings, occupancy rate, average nightly rate, monthly comparison. |

---

## Resources (9)

| URI Pattern | Description |
|-------------|-------------|
| `airbnb://listings/{id}` | Full listing details |
| `airbnb://listings/{id}/reviews` | All reviews with sub-ratings |
| `airbnb://listings/{id}/availability` | 3-month day-by-day calendar |
| `airbnb://users/{id}` | User public profile |
| `airbnb://users/{id}/reviews` | All reviews about a user |
| `airbnb://bookings/{confirmationCode}` | Booking with price breakdown |
| `airbnb://conversations/{id}` | Full message thread |
| `airbnb://wishlists/{id}` | Wishlist with listing previews |
| `airbnb://experiences/{id}` | Full experience details |

---

## Prompts (6)

| Prompt | Arguments | Description |
|--------|-----------|-------------|
| `plan-trip` | destination, checkIn, checkOut, guests, budgetPerNight?, preferences? | Search → compare → price quote → book workflow |
| `host-onboarding` | hostName, city, propertyType | Guide new hosts through listing creation and pricing |
| `resolve-booking-issue` | confirmationCode, issue, role | Cancel, modify, or message — guided resolution flow |
| `write-review` | bookingId, reviewerRole, rating, highlights? | Draft detailed review with category sub-ratings |
| `compare-listings` | listingIds, checkIn, checkOut, guests | Side-by-side comparison table with recommendation |
| `trip-budget` | destination, checkIn, checkOut, guests, budgetTarget? | Accommodation + experiences + daily spending estimate |

---

## Quick start

```bash
# 1. Install dependencies
npm install

# 2. Build the TypeScript
npm run build

# 3a. Run over Streamable HTTP (default)
npm start

# 3b. ...or run over stdio for desktop clients
npm run start:stdio
```

> **Requires Node.js >= 18.**

### Development (no build step, auto-reload)

```bash
npm run dev:stdio   # stdio transport with tsx watch
npm run dev:http    # HTTP transport with tsx watch
```

---

## Testing

Run the local smoke test to build the server, start it over stdio, and verify all 29 tools, 9 resource templates, 6 prompts, and a `search_listings` call:

```bash
npm run test:smoke
```

For the Vercel serverless handler:

```bash
npm run build:vercel
npm run test:vercel
```

### Testing with the MCP Inspector

The [MCP Inspector](https://github.com/modelcontextprotocol/inspector) is the easiest way to explore the server:

```bash
# Launches the Inspector and this server (stdio) together
npm run inspect
```

For the **HTTP** transport, start the server (`npm run start:http`) then open the Inspector and connect with:

- **Transport type:** `Streamable HTTP`
- **URL:** `http://127.0.0.1:3000/mcp`

For a Vercel deployment, use:

- **Transport type:** `Streamable HTTP`
- **URL:** `https://<your-project>.vercel.app/api/mcp`

---

## Deploying to Vercel

This repository includes a Vercel serverless MCP handler:

```text
api/
├── health.ts     # Vercel health check
└── mcp.ts        # Stateless Streamable HTTP MCP endpoint
```

Deploy with the Vercel Git integration or CLI — **no build step or framework
preset is required**. Vercel automatically compiles the TypeScript functions in
`api/` and serves them; `vercel.json` only configures the function timeout and
the `/mcp` → `/api/mcp` rewrites. Leave the project's *Framework Preset* as
**Other** and the *Build Command* / *Output Directory* empty.

> Run `npm run build:vercel` locally if you want to type-check the handler
> before pushing — it is not used by the deployment.

After deployment:

- MCP endpoint: `https://<your-project>.vercel.app/api/mcp`
- Short MCP endpoint: `https://<your-project>.vercel.app/mcp`
- Health endpoint: `https://<your-project>.vercel.app/api/health`
- Short health endpoint: `https://<your-project>.vercel.app/health`

The Vercel handler runs in stateless mode. It does not issue or require `Mcp-Session-Id`, which avoids relying on in-memory sessions across serverless invocations.

Set `MCP_CORS_ORIGIN` in Vercel if you want to restrict browser access instead of allowing all origins.

---

## Deploying to Google Cloud Run

Cloud Run sets the `PORT` environment variable, usually `8080`, and requires the container to listen on `0.0.0.0:$PORT`. The default `npm start` script runs the HTTP transport (`node dist/http.js`), and the server automatically binds to `0.0.0.0` when it detects Cloud Run via `K_SERVICE`.

For source-based deployments with Google buildpacks:

```bash
npm run build
npm start
```

The `gcp-build` script runs the TypeScript build during Google buildpack deployments so `dist/http.js` exists before Cloud Run executes `npm start`. A `Dockerfile` is also included for container-based deployments.

After deployment:

- MCP endpoint: `https://<your-cloud-run-url>/mcp`
- Health endpoint: `https://<your-cloud-run-url>/health`

---

## Using it with Claude Desktop

Add this to your `claude_desktop_config.json` (use the **absolute** path to `dist/stdio.js`):

```json
{
  "mcpServers": {
    "airbnb-mcp-server": {
      "command": "node",
      "args": ["C:\\Users\\Shylendra\\git\\airbnb-mcp-server\\dist\\stdio.js"]
    }
  }
}
```

Restart Claude Desktop, and the server's 29 tools, 9 resources, and 6 prompts will appear.

---

## HTTP transport details

| Method | Path | Purpose |
|--------|------|---------|
| `POST` | `/mcp` | JSON-RPC requests (`initialize` + all subsequent calls). |
| `GET` | `/mcp` | Server-Sent Events stream for server-to-client notifications. |
| `DELETE` | `/mcp` | Terminate a session. |
| `GET` | `/health` | Plain health check (not part of MCP). |

On Vercel, the equivalent MCP path is `/api/mcp`, with `/mcp` configured as a rewrite.

Sessions are tracked via the `Mcp-Session-Id` response/request header. The HTTP server binds to `127.0.0.1` by default, and the port defaults to **3000**. Both can be overridden:

```bash
PORT=3100 npm run start:http                 # macOS / Linux
HOST=0.0.0.0 PORT=3100 npm run start:http    # macOS / Linux, public interface
$env:PORT=3100; npm run start:http           # Windows PowerShell
$env:HOST="0.0.0.0"; npm run start:http      # Windows PowerShell, public interface
```

> **No authentication is applied.** Binding to `0.0.0.0` or `::` will print a warning and should only be used behind trusted network controls.

### Example: raw HTTP handshake with `curl`

```bash
curl -i -X POST http://127.0.0.1:3000/mcp \
  -H "Content-Type: application/json" \
  -H "Accept: application/json, text/event-stream" \
  -d '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2024-11-05","capabilities":{},"clientInfo":{"name":"curl","version":"1.0.0"}}}'
```

The response includes an `Mcp-Session-Id` header — pass it back as a request header on subsequent calls.

### Example: searching for listings in Paris

```bash
curl -X POST http://127.0.0.1:3000/mcp \
  -H "Content-Type: application/json" \
  -H "Accept: application/json, text/event-stream" \
  -H "Mcp-Session-Id: <session-id-from-initialize>" \
  -d '{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"search_listings","arguments":{"location":"Paris","maxPrice":200,"limit":5}}}'
```

---

## Project layout

```text
src/
├── server.ts          # Transport-agnostic McpServer factory
├── tools.ts           # Tool registration hub (29 tools)
├── resources.ts       # Resource URI template definitions (9 resources)
├── prompts.ts         # Prompt template definitions (6 prompts)
├── stdio.ts           # stdio transport entry point
├── http.ts            # Streamable HTTP transport entry point
├── logging.ts         # Structured JSON request/response logger
├── banner.ts          # Startup banner (ANSI)
├── schemas/
│   └── index.ts       # All Zod input validation schemas
├── types/
│   ├── common.ts      # Domain enums and literal types
│   ├── models.ts      # Domain model interfaces
│   └── index.ts       # Barrel export
├── tools/
│   ├── search.ts      # Search & discovery handlers
│   ├── booking.ts     # Booking handlers
│   ├── profiles.ts    # Profile & review handlers
│   ├── messaging.ts   # Messaging handlers
│   ├── wishlists.ts   # Wishlist handlers
│   └── host.ts        # Host management handlers
└── mock/
    ├── store.ts       # In-memory MockStore with indexes
    └── generators.ts  # Faker-based data generators
```

To add your own Airbnb capability, edit the matching `register*` function in `tools.ts`, `resources.ts`, or `prompts.ts` — they each receive the `McpServer` instance.

---

## Environment variables

| Variable | Default | Purpose |
|----------|---------|---------|
| `PORT` | `3000` | HTTP server port |
| `HOST` | `127.0.0.1` (or `0.0.0.0` if `K_SERVICE` set) | HTTP bind address |
| `K_SERVICE` | (not set) | Cloud Run detection — if set, defaults HOST to `0.0.0.0` |
| `MCP_CORS_ORIGIN` | `*` | Vercel CORS `Access-Control-Allow-Origin` |
| `MCP_LOG_BODY_LIMIT` | `4000` | Max characters for request/response body logging |

---

## Sample domain

**Property types:** entire_place, private_room, shared_room, hotel_room

**Cancellation policies:** flexible, moderate, strict, firm, long_term

**Amenities (28):** wifi, kitchen, washer, dryer, air_conditioning, heating, dedicated_workspace, tv, hair_dryer, iron, pool, hot_tub, free_parking, ev_charger, crib, gym, bbq_grill, indoor_fireplace, piano, beachfront, ski_in_ski_out, pets_allowed, self_check_in, and more.

**Experience categories:** food_drink, nature_outdoors, arts_culture, music, sports, wellness, history, nightlife

---

## Notes

- **No authentication.** This server is intended for local testing and learning only — do not expose it to untrusted networks.
- **All data is mock.** No real bookings are made, no real users are stored.
- When using stdio, **never** write to `stdout` — it is reserved for the JSON-RPC protocol. Diagnostics go to `stderr` (`console.error`).

## License

MIT
