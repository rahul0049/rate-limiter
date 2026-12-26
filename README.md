# RateShield

> **A production-inspired rate limiting middleware built with Express.js
> and Redis.**

RateShield is a backend infrastructure project that implements and
compares multiple rate limiting algorithms using Express.js and Redis.
Instead of focusing on a single implementation, the project explores how
different algorithms solve different traffic patterns, why they require
different Redis data structures, and what engineering trade-offs they
introduce.

<p align="center">
  <img src="https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white" alt="Node.js" />
  <img src="https://img.shields.io/badge/Express.js-000000?style=for-the-badge&logo=express&logoColor=white" alt="Express.js" />
  <img src="https://img.shields.io/badge/Redis-DC382D?style=for-the-badge&logo=redis&logoColor=white" alt="Redis" />
  <img src="https://img.shields.io/badge/Docker-2496ED?style=for-the-badge&logo=docker&logoColor=white" alt="Docker" />
  <img src="https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black" alt="JavaScript" />
</p>

------------------------------------------------------------------------

## Overview

Rate limiting is one of the most widely used techniques for protecting
APIs against abuse, excessive traffic and denial-of-service attacks.
RateShield demonstrates this concept by progressively implementing
multiple algorithms instead of relying on a third-party library.

The project starts with a simple in-memory implementation and evolves
into Redis-backed middleware, highlighting why production systems prefer
centralized storage, atomic operations and automatic expiration.

The emphasis throughout the project is understanding engineering
decisions rather than simply writing code.

------------------------------------------------------------------------

## Repository Highlights

-   Four rate limiting implementations (including the learning-oriented
    naive version)
-   Fixed Window, Sliding Window Log and Token Bucket algorithms
-   Three Redis data structures (String, Sorted Set and Hash)
-   Express middleware architecture
-   Dockerized Redis environment
-   Postman collection and testing screenshots
-   Engineering decision documentation

------------------------------------------------------------------------

## Features

-   Modular Express middleware
-   Redis-backed request tracking
-   Docker support
-   Clean project structure
-   Independent algorithm implementations
-   Easily switch between algorithms
-   Postman testing collection
-   Engineering-focused documentation

------------------------------------------------------------------------

## Architecture

``` text
              Client
                 │
                 ▼
          Express Server
                 │
                 ▼
     Rate Limiter Middleware
                 │
      ┌──────────┼──────────┐
      │          │          │
      ▼          ▼          ▼
 Fixed Window  Sliding Log  Token Bucket
      │          │          │
      └──────────┼──────────┘
                 │
                 ▼
               Redis
                 │
                 ▼
           Route Handler
                 │
                 ▼
             HTTP Response
```

Each algorithm is implemented as a standalone middleware. Switching
algorithms only requires changing a single middleware import.

------------------------------------------------------------------------

## Algorithms

  ------------------------------------------------------------------------
  Algorithm     Redis Structure       Main Strength       Typical Use
  ------------- --------------------- ------------------- ----------------
  Naive         JavaScript Object     Learning            Understand
  In-Memory                                               request counting

  Fixed Window  String                Fast and memory     Public APIs
                                      efficient           

  Sliding       Sorted Set            Accurate and fair   Authentication
  Window Log                                              APIs

  Token Bucket  Hash                  Allows controlled   Downloads &
                                      bursts              streaming
  ------------------------------------------------------------------------

------------------------------------------------------------------------

## Redis Data Structures

  -------------------------------------------------------------------------
  Structure                      Used By                     Why
  ------------------------------ --------------------------- --------------
  String                         Fixed Window                Atomic request
                                                             counter using
                                                             `INCR`

  Sorted Set                     Sliding Window Log          Stores
                                                             timestamps for
                                                             rolling window
                                                             calculations

  Hash                           Token Bucket                Stores
                                                             `tokens` and
                                                             `lastRefill`
                                                             together
  -------------------------------------------------------------------------

Each algorithm uses the Redis structure that naturally matches its
storage requirements.

------------------------------------------------------------------------

## Project Structure

``` text
RateShield/
├── assets/
├── docs/
├── postman/
├── src/
│   ├── config/
│   ├── middleware/
│   ├── routes/
│   ├── app.js
│   └── server.js
├── package.json
└── README.md
```

------------------------------------------------------------------------

## Technology Stack

-   Node.js
-   Express.js
-   Redis
-   ioredis
-   Docker
-   Postman
-   Git & GitHub

------------------------------------------------------------------------

## Getting Started

### Prerequisites

-   Node.js
-   Docker Desktop
-   Git

### Installation

``` bash
git clone https://github.com/rahul0049/rate-limiter.git
cd rate-limiter
npm install
```

### Configuration

Run from the repository root. To override defaults, copy `.env.example` to
`.env` and edit the copy. Existing shell variables take precedence. Keep
`.env` private. All settings are optional for local development.

| Variable | Default | Purpose |
| --- | --- | --- |
| PORT | 3000 | HTTP port |
| REDIS_HOST | 127.0.0.1 | Redis host |
| REDIS_PORT | 6379 | Redis port |
| MAX_REQUESTS | 5 | Naive, fixed and sliding window request cap |
| WINDOW_SECONDS | 60 | Fixed and sliding window length in seconds |
| BUCKET_CAPACITY | 5 | Maximum tokens in the active token bucket |
| REFILL_RATE | 1 | Tokens added per refill |
| REFILL_INTERVAL_MS | 12000 | Milliseconds between refills |

Numeric settings must be positive safe integers. Ports must be at most
65535 and WINDOW_SECONDS at most 2147483647. Blank settings stop startup.
For example, PORT=70000 fails before Redis or HTTP initialization.
Run `npm test` with Node.js 18+ to check validation and middleware behavior.
The naive counter never expires, so it returns a null retryAfter and omits
the Retry-After header.

Start Redis:

``` bash
docker run -d --name redis-server -p 6379:6379 redis
# later
docker start redis-server
```

Run the application:

``` bash
npm start
```

Server:

``` text
http://localhost:3000
```

------------------------------------------------------------------------

## Switching Algorithms

Select the middleware you want inside `src/app.js`.

``` javascript
const rateLimiter = require("./middleware/fixedWindowRateLimiter");
// or
const rateLimiter = require("./middleware/slidingWindowRateLimiter");
// or
const rateLimiter = require("./middleware/tokenBucketRateLimiter");
```

------------------------------------------------------------------------

## API

  Method   Endpoint   Description
  -------- ---------- ---------------------------------------------------
  GET      `/test`    Sends a request through the configured middleware

------------------------------------------------------------------------

## Testing

The project was manually tested using Postman.

The repository includes:

-   Fixed Window success & limit tests
-   Sliding Window success & limit tests
-   Token Bucket success
-   Token refill demonstration

Import:

``` text
postman/RateShield.postman_collection.json
```

### Fixed Window

![Fixed Window Success](assets/fixed-window-success.png)

![Fixed Window Limit](assets/fixed-window-limit.png)

### Sliding Window Log

![Sliding Window Success](assets/sliding-window-success.png)

![Sliding Window Limit](assets/sliding-window-limit.png)

### Token Bucket

![Token Bucket Success](assets/token-bucket-success.png)

![Token Bucket Refill](assets/token-bucket-refill.png)

------------------------------------------------------------------------

## Engineering Decisions

### Why Redis?

The initial implementation stored request counts in memory. While
suitable for learning, this approach loses data on restart and cannot
share state across multiple application instances.

Redis provides centralized storage, automatic key expiration through TTL
and atomic operations such as `INCR`, making it a better fit for
production-style rate limiting.

### Why different Redis data structures?

Each algorithm has different storage requirements.

-   Fixed Window only needs one counter.
-   Sliding Window Log stores request timestamps.
-   Token Bucket stores both token count and refill time.

Choosing the right Redis structure simplifies the implementation and
improves efficiency.

### Fixed Window Boundary Problem

Fixed Window can allow requests at the end of one window and the
beginning of the next, allowing nearly double the configured limit over
a short period.

Sliding Window Log removes this limitation by counting requests over a
continuously moving window.

### Redis Failure

The middleware catches Redis-related errors and returns an HTTP 500
response.

In a production system, the design decision would be whether to
fail-open (prioritize availability) or fail-closed (prioritize
security), depending on the application's requirements.

------------------------------------------------------------------------

## Future Improvements

-   Add automated tests using Jest and Supertest
-   Read configuration from environment variables
-   Support user ID and API key based limiting
-   Support Redis Cluster deployments
-   Publish RateShield as an npm package

------------------------------------------------------------------------


## Customizable Rate Limit Error Responses

RateShield supports customizable error responses
when a request exceeds the configured rate limit.

### Example Response

```json
{
  "success": false,
  "statusCode": 429,
  "message": "Too many requests",
  "retryAfter": 60
}
```

The Retry-After header indicates how many seconds
the client should wait before retrying.


## Author

**Rahul**

GitHub: https://github.com/rahul0049

Repository: https://github.com/rahul0049/rate-limiter

## License

This project is licensed under the MIT License.
See the [LICENSE](LICENSE) file for details.

## Health check

Run `npm start` and request `GET /health` on the configured HTTP port.
With the default port, use `curl -i http://localhost:3000/health`.

This readiness check runs before rate limiting. It returns HTTP 200 when
Redis responds to PING with PONG.

```json
{"status":"healthy","redis":"connected","uptime":125,"timestamp":"2026-12-26T10:00:00.000Z"}
```

If Redis is unavailable, returns an unexpected reply, or takes longer than
one second, the endpoint returns HTTP 503.

```json
{"status":"unhealthy","redis":"disconnected","uptime":126,"timestamp":"2026-12-26T10:00:01.000Z"}
```

Uptime is in whole seconds since Node started. Concurrent requests share
an outstanding PING. After a timeout the endpoint stays unhealthy until
that command settles. A later request then probes again. Responses are
uncached and omit connection details. Run `npm test` to check the route.
