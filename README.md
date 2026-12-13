# Tweetopia Backend — GraphQL API & Elasticsearch Search Engine

A scalable social-media backend built with **Node.js**, **TypeScript**, **Apollo GraphQL Server**, **Neon Serverless PostgreSQL (Prisma)**, **Elasticsearch 8**, **Redis 7**, and **Neon Object Storage (S3)**.

![Node.js](https://img.shields.io/badge/Node.js-20+-339933?style=flat-square&logo=node.js&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Apollo GraphQL](https://img.shields.io/badge/Apollo_Server-4.11-311C87?style=flat-square&logo=apollographql&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/Neon_PostgreSQL-Prisma_6-4169E1?style=flat-square&logo=postgresql&logoColor=white)
![Elasticsearch](https://img.shields.io/badge/Elasticsearch-8.17-005571?style=flat-square&logo=elasticsearch&logoColor=white)
![Redis](https://img.shields.io/badge/Redis-7_Alpine-DC382D?style=flat-square&logo=redis&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?style=flat-square&logo=docker&logoColor=white)

> **Companion Repository:** [Tweetopia Frontend (Next.js 15, TypeScript, React Query, Tailwind CSS)](https://github.com/piyanka/Tweetopia-A-Twitter-Clone)

---

## System Architecture

```mermaid
flowchart LR
    Client["Next.js 15 Client"] -->|GraphQL Queries & Mutations| API["Express + Apollo Server 4 (JWT Context)"]
    Client -->|Direct Presigned PUT| S3["Neon Object Storage (S3-Compatible)"]

    API -->|Pooled Runtime SQL| PG["Neon PostgreSQL (Source of Truth)"]
    API -->|Async Index Sync & _msearch| ES["Elasticsearch 8 (users, tweets, comments)"]
    API -->|Rate Limit & Feed/Graph Cache| Redis["Redis 7"]
    API -->|Sign PutObjectCommand| S3
```

---

## Search Engine Architecture (Elasticsearch 8)

PostgreSQL serves as the **primary relational source of truth**, while Elasticsearch stores **denormalized, search-optimized documents** across 3 dedicated indices so search queries resolve in single-digit milliseconds with **zero N+1 SQL joins**:

1. **Three Specialized Indices (`src/clients/elasticsearch/indices.ts`)**
   - **`users` index:** Custom `edge_ngram` token filter (`min_gram: 2`, `max_gram: 20`) paired with `autocomplete_index` at write time and `autocomplete_search` (`lowercase`) at query time for instant `@username` and name prefix typeahead, plus a `.keyword` subfield for exact handle boosts.
   - **`tweets` index:** Standard full-text analyzer on `content`, denormalized author metadata (`authorUsername`, `authorName`, `authorAvatar`), and `date` mapping on `createdAt` for recency tie-breaking.
   - **`comments` index:** Full-text indexed replies linked via `tweetId` and author metadata.

2. **Relevance Ranking, Typo Tolerance & Multi-Search (`src/services/search.ts`)**
   - **Exact + Fuzzy Boosting:** Combines exact `term` boost (`username.keyword^10`) with `multi_match` field weights (`username^3`, `firstName^2`, `content^3`) and `fuzziness: "AUTO"` so misspellings (e.g., `"elasticsrch"`) still surface relevant results.
   - **Single Round-Trip `_msearch`:** Queries `users`, `tweets`, and `comments` simultaneously in a single HTTP call when viewing the **Top (`ALL`)** tab.
   - **Match Highlighting:** Wraps matched terms in `<mark>` tags for frontend highlight rendering.

3. **Fault-Tolerant Dual Writes & Reindexing**
   - Service-layer hooks in `UserService`, `TweetService`, and `CommentService` asynchronously index new records inside `try/catch` blocks so temporary search cluster issues never block core database transactions.
   - Includes `npm run reindex` (`src/scripts/reindex.ts`) to rebuild all indices from PostgreSQL at any time, and `npm run seed` (`src/scripts/seed.ts`) to populate an idempotent test dataset.

---

## Core Backend Features

- **Authentication & Security:** Google OAuth 2.0 ID token verification -> signed JWT bearer authentication enforcing protected mutations and authenticated search queries.
- **Caching & Rate Limiting (Redis):**
  - `10s` per-user tweet creation rate limiter (`RATE_LIMIT:TWEET:<userId>`).
  - Home feed caching (`ALL_TWEETS`) with automatic invalidation on new posts.
  - Cached 2-hop social graph recommendations (`RECOMMENDED_USERS:<userId>`) invalidated on follow/unfollow.
- **Database Pooling:** Configured with Neon's PgBouncer pooled `DATABASE_URL` for application traffic and unpooled `DATABASE_URL_UNPOOLED` (`directUrl`) for Prisma schema migrations.
- **S3-Compatible Media Storage:** Generates time-limited presigned `PUT` URLs (`@aws-sdk/s3-request-presigner`) against Neon Object Storage (`forcePathStyle: true`).

---

## GraphQL API Overview

| Type | Operation | Auth Required | Description |
| :--- | :--- | :---: | :--- |
| **Query** | `verifyGoogleToken(token)` | No | Verifies Google OAuth token, creates/indexes new user, returns JWT |
| **Query** | `getCurrentUser` | Yes | Returns authenticated user profile & 2-hop `recommendedUsers` |
| **Query** | `getUserById(id)` | No | Fetches user profile, followers, following, tweets, and comments |
| **Query** | `getAllTweets` | No | Returns chronological feed (Redis-cached) |
| **Query** | `getCommentsByTweet(tweetId)` | No | Lists threaded comments on a tweet |
| **Query** | `getSignedURLForTweet(...)` | Yes | Generates S3 presigned `PUT` URL for media attachment |
| **Query** | `search(query, tab, limit, offset)` | Yes | Queries Elasticsearch (`ALL`, `USERS`, `TWEETS`, `COMMENTS`) |
| **Mutation** | `createTweet(payload)` | Yes | Rate-limits, persists tweet in Postgres, indexes in ES, invalidates cache |
| **Mutation** | `createComment(payload)` | Yes | Persists reply in Postgres and indexes in Elasticsearch |
| **Mutation** | `followUser(to)` / `unfollowUser(to)` | Yes | Idempotent social graph updates + recommendation cache invalidation |

---

## Project Structure

```text
Tweetopia-A-Twitter-Clone-Backend/
├── prisma/
│   ├── schema.prisma                 # User, Follows, Tweet, and Comment models
│   └── migrations/                   # Versioned SQL schema migrations
├── src/
│   ├── app/
│   │   ├── user/                     # User GraphQL types, queries, mutations, resolvers
│   │   ├── tweet/                    # Tweet GraphQL module + S3 presigned URL resolver
│   │   ├── comment/                  # Comment GraphQL module
│   │   ├── search/                   # Search GraphQL types, enum (SearchTab), resolver
│   │   └── index.ts                  # Express + Apollo Server initialization & JWT context
│   ├── clients/
│   │   ├── db/                       # PrismaClient singleton
│   │   ├── elasticsearch/            # ES client + custom analyzers & index mappings
│   │   └── redis/                    # ioredis client
│   ├── services/                     # Business logic (UserService, TweetService, CommentService, SearchService, JWT)
│   ├── scripts/
│   │   ├── reindex.ts                # Backfills existing Postgres records into Elasticsearch
│   │   └── seed.ts                   # Idempotent sample dataset generator (Postgres + Redis + ES)
│   └── index.ts                      # Entrypoint (initializes ES indices & starts server on :8000)
└── docker-compose.yml                # Local Elasticsearch 8.17, Kibana 8.17, and Redis 7
```

---

## Local Setup & Quick Start

### Prerequisites
- **Node.js** `v20+`
- **Docker** (Docker Desktop or OrbStack)
- **PostgreSQL Database** (e.g., [Neon](https://neon.tech))

### 1. Clone & Install
```bash
git clone https://github.com/piyanka/Tweetopia-A-Twitter-Clone-Backend.git
cd Tweetopia-A-Twitter-Clone-Backend
npm install
```

### 2. Configure Environment Variables (`.env`)
Create a `.env` file in the project root:
```env
# PostgreSQL (Neon pooled + direct unpooled URLs)
DATABASE_URL="postgresql://<user>:<password>@<pooler-host>/neondb?sslmode=require"
DATABASE_URL_UNPOOLED="postgresql://<user>:<password>@<direct-host>/neondb?sslmode=require"

# Local Docker Infrastructure
ELASTICSEARCH_URL="http://localhost:9200"
REDIS_URL="redis://localhost:6379"

# S3-Compatible Object Storage (Neon Object Storage or AWS S3)
AWS_ENDPOINT_URL_S3="https://<branch-storage-endpoint>.neon.tech"
AWS_ACCESS_KEY_ID="your_access_key"
AWS_SECRET_ACCESS_KEY="your_secret_key"
AWS_REGION="ap-southeast-1"
AWS_S3_BUCKET="tweetopia-media"
```

### 3. Start Elasticsearch, Kibana & Redis
```bash
docker compose up -d
```
- **Elasticsearch:** `http://localhost:9200`
- **Kibana Dev Tools:** `http://localhost:5601`
- **Redis:** `localhost:6379`

### 4. Run Database Migrations & Optional Seed Data
```bash
npx prisma migrate deploy

# Optional: populate 6 sample users, 12 follows, 12 tweets, and 15 comments across Postgres & ES
npm run seed

# Rebuild Elasticsearch indices from existing PostgreSQL data anytime
npm run reindex
```

### 5. Start the Server
```bash
npm run dev
```
The GraphQL server and Apollo Sandbox will be live at **`http://localhost:8000/graphql`**.

---

## Author

**Priyanka Kumari** — [GitHub (@piyanka)](https://github.com/piyanka)
