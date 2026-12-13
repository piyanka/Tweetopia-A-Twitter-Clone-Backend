import { Client } from "@elastic/elasticsearch";

export const esClient = new Client({
  node: process.env.ELASTICSEARCH_URL || "http://localhost:9200",
});

// Elasticsearch index names
export const USERS_INDEX = "users";
export const TWEETS_INDEX = "tweets";
export const COMMENTS_INDEX = "comments";
