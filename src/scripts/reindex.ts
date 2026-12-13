import "dotenv/config";

import { prismaClient } from "../clients/db";
import {
  esClient,
  USERS_INDEX,
  TWEETS_INDEX,
  COMMENTS_INDEX,
} from "../clients/elasticsearch";

import { initElasticsearchIndices } from "../clients/elasticsearch/indices";

import { SearchService } from "../services/search";

async function reindex() {
  try {
    // 1. Ensure Elasticsearch indices exist
    await initElasticsearchIndices();

    console.log("Elasticsearch indices ready");

    // 2. Fetch all existing records from PostgreSQL
    const users = await prismaClient.user.findMany();

    const tweets = await prismaClient.tweet.findMany({
      include: {
        author: true,
      },
    });

    const comments = await prismaClient.comment.findMany({
      include: {
        author: true,
      },
    });

    console.log("Starting Elasticsearch backfill...");

    // 3. Index all users
    for (const user of users) {
      await SearchService.indexUser(user);
    }

    // 4. Index all tweets
    for (const tweet of tweets) {
      await SearchService.indexTweet(tweet);
    }

    // 5. Index all comments
    for (const comment of comments) {
      await SearchService.indexComment(comment);
    }

    // 6. Refresh Elasticsearch indices
    await esClient.indices.refresh({
      index: [USERS_INDEX, TWEETS_INDEX, COMMENTS_INDEX],
    });

    // 7. Log indexing counts
    console.log(`Indexed ${users.length} users`);
    console.log(`Indexed ${tweets.length} tweets`);
    console.log(`Indexed ${comments.length} comments`);

    console.log("Elasticsearch backfill completed!");
  } catch (error) {
    console.error("Reindexing failed:", error);
    process.exitCode = 1;
  } finally {
    await prismaClient.$disconnect();
  }
}

reindex();
