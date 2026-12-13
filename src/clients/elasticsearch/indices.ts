
import {
  esClient,
  USERS_INDEX,
  TWEETS_INDEX,
  COMMENTS_INDEX,
} from "../elasticsearch/index";

export async function initElasticsearchIndices() {
  const indices = [
    {
      index: USERS_INDEX,

      // Custom autocomplete analyzer
      settings: {
        index: {
          max_ngram_diff: 18,
        },
        analysis: {
          filter: {
            autocomplete_filter: {
              type: "edge_ngram",
              min_gram: 2,
              max_gram: 20,
            },
          },
          analyzer: {
            autocomplete_index: {
              tokenizer: "standard",
              filter: ["lowercase", "autocomplete_filter"],
            },
            autocomplete_search: {
              tokenizer: "standard",
              filter: ["lowercase"],
            },
          },
        },
      },

      mappings: {
        properties: {
          id: { type: "keyword" },
          username: {
            type: "text",
            analyzer: "autocomplete_index",
            search_analyzer: "autocomplete_search",
            fields: {
              keyword: { type: "keyword" },
            },
          },
          firstName: {
            type: "text",
            analyzer: "autocomplete_index",
            search_analyzer: "autocomplete_search",
          },
          lastName: {
            type: "text",
            analyzer: "autocomplete_index",
            search_analyzer: "autocomplete_search",
          },
          profileImageURL: {
            type: "keyword",
            index: false,
          },
        },
      },
    },

    // Tweets index
    {
      index: TWEETS_INDEX,

      mappings: {
        properties: {
          id: { type: "keyword" },
          content: { type: "text", analyzer: "standard" },
          imageURL: { type: "keyword", index: false },
          authorId: { type: "keyword" },
          authorUsername: {
            type: "text",
            fields: {
              keyword: { type: "keyword" },
            },
          },
          authorName: { type: "text" },
          authorAvatar: { type: "keyword", index: false },
          createdAt: { type: "date" },
        },
      },
    },

    // Comments index
    {
      index: COMMENTS_INDEX,

      mappings: {
        properties: {
          id: { type: "keyword" },
          content: { type: "text", analyzer: "standard" },
          tweetId: { type: "keyword" },
          authorId: { type: "keyword" },
          authorUsername: {
            type: "text",
            fields: {
              keyword: { type: "keyword" },
            },
          },
          authorName: { type: "text" },
          authorAvatar: { type: "keyword", index: false },
          createdAt: { type: "date" },
        },
      },
    },
  ];

  // Create indices only if they don't exist
  for (const config of indices) {
    const exists = await esClient.indices.exists({
      index: config.index,
    });

    if (!exists) {
      const { index, ...body } = config;

      await esClient.indices.create({
        index,
        ...body,
      } as Parameters<typeof esClient.indices.create>[0]);

      console.log(`Created Elasticsearch index: ${index}`);
    } else {
      console.log(`Elasticsearch index already exists: ${config.index}`);
    }
  }
}
