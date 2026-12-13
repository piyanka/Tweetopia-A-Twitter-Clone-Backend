import "dotenv/config";

import { prismaClient } from "../clients/db";
import { redisClient } from "../clients/redis";
import {
    esClient,
    USERS_INDEX,
    TWEETS_INDEX,
    COMMENTS_INDEX,
} from "../clients/elasticsearch";
import { initElasticsearchIndices } from "../clients/elasticsearch/indices";
import { SearchService } from "../services/search";

const minutesAgo = (mins: number) => new Date(Date.now() - mins * 60 * 1000);
const hoursAgo = (hrs: number) => new Date(Date.now() - hrs * 60 * 60 * 1000);
const daysAgo = (days: number) =>
    new Date(Date.now() - days * 24 * 60 * 60 * 1000);

const SEED_USERS = [
    {
        id: "seed-user-aarav",
        username: "aarav_dev",
        firstName: "Aarav",
        lastName: "Sharma",
        email: "aarav.sharma@tweetopia.dev",
        profileImageURL: "https://avatars.githubusercontent.com/u/1?v=4",
    },
    {
        id: "seed-user-ananya",
        username: "ananya_ai",
        firstName: "Ananya",
        lastName: "Verma",
        email: "ananya.verma@tweetopia.dev",
        profileImageURL: "https://avatars.githubusercontent.com/u/2?v=4",
    },
    {
        id: "seed-user-rohan",
        username: "rohan_cloud",
        firstName: "Rohan",
        lastName: "Mehta",
        email: "rohan.mehta@tweetopia.dev",
        profileImageURL: "https://avatars.githubusercontent.com/u/3?v=4",
    },
    {
        id: "seed-user-meera",
        username: "meera_design",
        firstName: "Meera",
        lastName: "Nair",
        email: "meera.nair@tweetopia.dev",
        profileImageURL: "https://avatars.githubusercontent.com/u/4?v=4",
    },
    {
        id: "seed-user-kabir",
        username: "kabir_systems",
        firstName: "Kabir",
        lastName: "Kapoor",
        email: "kabir.kapoor@tweetopia.dev",
        profileImageURL: "https://avatars.githubusercontent.com/u/5?v=4",
    },
    {
        id: "seed-user-zoya",
        username: "zoya_builds",
        firstName: "Zoya",
        lastName: "Khan",
        email: "zoya.khan@tweetopia.dev",
        profileImageURL: "https://avatars.githubusercontent.com/u/6?v=4",
    },
];

const SEED_FOLLOWS: [string, string][] = [
    ["seed-user-aarav", "seed-user-ananya"],
    ["seed-user-aarav", "seed-user-rohan"],
    ["seed-user-aarav", "seed-user-meera"],
    ["seed-user-ananya", "seed-user-aarav"],
    ["seed-user-ananya", "seed-user-kabir"],
    ["seed-user-ananya", "seed-user-zoya"],
    ["seed-user-rohan", "seed-user-aarav"],
    ["seed-user-rohan", "seed-user-kabir"],
    ["seed-user-meera", "seed-user-ananya"],
    ["seed-user-meera", "seed-user-zoya"],
    ["seed-user-kabir", "seed-user-aarav"],
    ["seed-user-zoya", "seed-user-meera"],
];

const SEED_TWEETS = [
    {
        id: "seed-tweet-1",
        authorId: "seed-user-aarav",
        content:
            "Just wired Elasticsearch 8 into Tweetopia! Multi-index search across users, tweets, and comments returns in under 8ms locally.",
        createdAt: minutesAgo(12),
    },
    {
        id: "seed-tweet-2",
        authorId: "seed-user-ananya",
        content:
            "Edge n-gram analyzers are pure magic for @username autocomplete. Typing just 2 characters already finds the exact handle.",
        createdAt: minutesAgo(42),
    },
    {
        id: "seed-tweet-3",
        authorId: "seed-user-rohan",
        content:
            "Switched our database workflow to Neon PostgreSQL with pooled connections for runtime queries and direct URLs for Prisma migrations.",
        createdAt: hoursAgo(2),
    },
    {
        id: "seed-tweet-4",
        authorId: "seed-user-meera",
        content:
            "Dark UI refresh tip: pure #000000 canvas + #16181c cards + subtle #2f3336 hairline borders keeps dense social feeds super readable.",
        createdAt: hoursAgo(5),
    },
    {
        id: "seed-tweet-5",
        authorId: "seed-user-kabir",
        content:
            "Why keep PostgreSQL as the source of truth while indexing into Elasticsearch? Reliability for relational writes + blazing fast full-text ranking!",
        createdAt: hoursAgo(9),
    },
    {
        id: "seed-tweet-6",
        authorId: "seed-user-zoya",
        content:
            "Shipping our Next.js 15 + Apollo GraphQL + React Query stack today. Codegen auto-generating TypeScript hooks saves hours every week.",
        createdAt: hoursAgo(16),
    },
    {
        id: "seed-tweet-7",
        authorId: "seed-user-aarav",
        content:
            "Redis rate limiting + feed cache invalidation on new posts keeps our GraphQL API snappy without hammering PostgreSQL.",
        createdAt: daysAgo(1),
    },
    {
        id: "seed-tweet-8",
        authorId: "seed-user-ananya",
        content:
            "Testing typo tolerance with fuzziness: AUTO in Elasticsearch — even if someone searches 'elasticsrch' or 'postgrsql', it still ranks the right post!",
        createdAt: daysAgo(1),
    },
    {
        id: "seed-tweet-9",
        authorId: "seed-user-rohan",
        content:
            "Docker Compose on Apple Silicon running Elasticsearch, Kibana, and Redis Alpine in under 600MB RAM. Local dev has come a long way.",
        createdAt: daysAgo(2),
    },
    {
        id: "seed-tweet-10",
        authorId: "seed-user-meera",
        content:
            "Added keyboard shortcut Cmd+K to jump straight into the search bar from anywhere in the app. Little UX touches matter!",
        createdAt: daysAgo(2),
    },
    {
        id: "seed-tweet-11",
        authorId: "seed-user-kabir",
        content:
            "Debouncing typeahead search inputs by 300ms cut redundant network calls by 80% while still feeling instantaneous to users.",
        createdAt: daysAgo(3),
    },
    {
        id: "seed-tweet-12",
        authorId: "seed-user-zoya",
        content:
            "What feature should we build next on Tweetopia — real-time notifications, hashtags trending widget, or bookmark collections?",
        createdAt: daysAgo(4),
    },
];

const SEED_COMMENTS = [
    {
        id: "seed-comment-1",
        tweetId: "seed-tweet-1",
        authorId: "seed-user-ananya",
        content:
            "Using _msearch to query users, tweets, and comments in a single HTTP round-trip was such a clean architecture choice!",
        createdAt: minutesAgo(8),
    },
    {
        id: "seed-comment-2",
        tweetId: "seed-tweet-1",
        authorId: "seed-user-kabir",
        content:
            "And wrapping esClient.index inside try/catch ensures Postgres writes never fail even if Elasticsearch restarts.",
        createdAt: minutesAgo(5),
    },
    {
        id: "seed-comment-3",
        tweetId: "seed-tweet-2",
        authorId: "seed-user-aarav",
        content:
            "Pairing edge_ngram at index time with a standard lowercase analyzer at search time avoids noisy partial matches!",
        createdAt: minutesAgo(30),
    },
    {
        id: "seed-comment-4",
        tweetId: "seed-tweet-3",
        authorId: "seed-user-zoya",
        content:
            "Setting directUrl in schema.prisma fixed all PgBouncer migration issues with Neon Postgres immediately.",
        createdAt: hoursAgo(1),
    },
    {
        id: "seed-comment-5",
        tweetId: "seed-tweet-4",
        authorId: "seed-user-aarav",
        content:
            "The frosted glass sticky header and #1d9bf0 highlight tags in search results look super crisp on dark mode.",
        createdAt: hoursAgo(4),
    },
    {
        id: "seed-comment-6",
        tweetId: "seed-tweet-4",
        authorId: "seed-user-zoya",
        content:
            "Love how <mark> highlights render safely as React elements without dangerouslySetInnerHTML.",
        createdAt: hoursAgo(3),
    },
    {
        id: "seed-comment-7",
        tweetId: "seed-tweet-5",
        authorId: "seed-user-rohan",
        content:
            "Plus our reindex backfill script can rebuild all Elasticsearch indices from PostgreSQL anytime in seconds.",
        createdAt: hoursAgo(8),
    },
    {
        id: "seed-comment-8",
        tweetId: "seed-tweet-6",
        authorId: "seed-user-meera",
        content:
            "GraphQL Codegen catching schema mismatches at compile time saved us so many frontend debugging cycles.",
        createdAt: hoursAgo(14),
    },
    {
        id: "seed-comment-9",
        tweetId: "seed-tweet-7",
        authorId: "seed-user-kabir",
        content:
            "Redis 7 Alpine in Docker takes barely 15MB of memory and responds to PING in under 1 millisecond.",
        createdAt: hoursAgo(20),
    },
    {
        id: "seed-comment-10",
        tweetId: "seed-tweet-8",
        authorId: "seed-user-meera",
        content:
            "Just tested searching 'grphql' and 'twetopia' on the Explore page — fuzzy search nailed every result!",
        createdAt: hoursAgo(22),
    },
    {
        id: "seed-comment-11",
        tweetId: "seed-tweet-9",
        authorId: "seed-user-aarav",
        content:
            "Kibana Dev Tools on port 5601 also made testing _analyze token output super visual.",
        createdAt: daysAgo(1),
    },
    {
        id: "seed-comment-12",
        tweetId: "seed-tweet-10",
        authorId: "seed-user-ananya",
        content:
            "Cmd+K muscle memory is real — I use it nonstop to jump to @username profiles now.",
        createdAt: daysAgo(2),
    },
    {
        id: "seed-comment-13",
        tweetId: "seed-tweet-11",
        authorId: "seed-user-rohan",
        content:
            "React Query caching previous search keys also makes switching between Top, Tweets, People, and Comments instant!",
        createdAt: daysAgo(2),
    },
    {
        id: "seed-comment-14",
        tweetId: "seed-tweet-12",
        authorId: "seed-user-ananya",
        content:
            "Definitely hashtags trending aggregation using Elasticsearch terms aggregations!",
        createdAt: daysAgo(3),
    },
    {
        id: "seed-comment-15",
        tweetId: "seed-tweet-12",
        authorId: "seed-user-kabir",
        content:
            "Real-time notifications or bookmark collections would both be awesome additions.",
        createdAt: daysAgo(3),
    },
];

async function seed() {
    try {
        console.log("1. Ensuring Elasticsearch indices exist...");
        await initElasticsearchIndices();

        console.log("2. Upserting 6 dummy users into Neon PostgreSQL...");
        const createdUsers = [];
        for (const u of SEED_USERS) {
            const user = await prismaClient.user.upsert({
                where: { id: u.id },
                update: {
                    username: u.username,
                    firstName: u.firstName,
                    lastName: u.lastName,
                    profileImageURL: u.profileImageURL,
                },
                create: u,
            });
            createdUsers.push(user);
            await SearchService.indexUser(user);
        }

        console.log("3. Upserting 12 follower relationships...");
        for (const [followerId, followingId] of SEED_FOLLOWS) {
            await prismaClient.follows.upsert({
                where: {
                    followerId_followingId: { followerId, followingId },
                },
                update: {},
                create: { followerId, followingId },
            });
        }

        console.log("4. Upserting 12 tweets and indexing in Elasticsearch...");
        for (const t of SEED_TWEETS) {
            const tweet = await prismaClient.tweet.upsert({
                where: { id: t.id },
                update: {
                    content: t.content,
                    createdAt: t.createdAt,
                },
                create: {
                    id: t.id,
                    content: t.content,
                    authorId: t.authorId,
                    createdAt: t.createdAt,
                },
                include: { author: true },
            });
            await SearchService.indexTweet(tweet);
        }

        console.log("5. Upserting 15 comments and indexing in Elasticsearch...");
        for (const c of SEED_COMMENTS) {
            const comment = await prismaClient.comment.upsert({
                where: { id: c.id },
                update: {
                    content: c.content,
                    createdAt: c.createdAt,
                },
                create: {
                    id: c.id,
                    content: c.content,
                    tweetId: c.tweetId,
                    authorId: c.authorId,
                    createdAt: c.createdAt,
                },
                include: { author: true },
            });
            await SearchService.indexComment(comment);
        }

        console.log("6. Clearing stale Redis feed cache & refreshing Elasticsearch...");
        await redisClient.del("ALL_TWEETS");
        await esClient.indices.refresh({
            index: [USERS_INDEX, TWEETS_INDEX, COMMENTS_INDEX],
        });

        console.log(
            `Seed complete! Inserted & indexed: ${SEED_USERS.length} users, ${SEED_FOLLOWS.length} follows, ${SEED_TWEETS.length} tweets, ${SEED_COMMENTS.length} comments.`
        );
    } catch (error) {
        console.error("Seed failed:", error);
        process.exitCode = 1;
    } finally {
        await prismaClient.$disconnect();
        redisClient.disconnect();
    }
}

seed();
