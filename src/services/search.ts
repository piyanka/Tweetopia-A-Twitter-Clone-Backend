import { User, Tweet, Comment } from "@prisma/client";
import {
  esClient,
  USERS_INDEX,
  TWEETS_INDEX,
  COMMENTS_INDEX,
} from "../clients/elasticsearch";

// Search types
export type SearchTab = "ALL" | "USERS" | "TWEETS" | "COMMENTS";

interface SearchInput {
  query: string;
  tab?: SearchTab;
  limit?: number;
  offset?: number;
}

export class SearchService {

    // Index a user
  static async indexUser(user: User) {
    try {
      await esClient.index({
        index: USERS_INDEX,
        id: user.id,
        document: {
          id: user.id,
          username: user.username,
          firstName: user.firstName,
          lastName: user.lastName ?? "",
          profileImageURL: user.profileImageURL ?? "",
        },
      });
    } catch (error) {
      console.error("Error indexing user in Elasticsearch:", error);
    }
  }

  // Index a tweet
  static async indexTweet(tweet: Tweet & { author: User }) {
    try {
      await esClient.index({
        index: TWEETS_INDEX,
        id: tweet.id,
        document: {
          id: tweet.id,
          content: tweet.content,
          imageURL: tweet.imageURL ?? "",
          authorId: tweet.authorId,
          authorUsername: tweet.author.username,
          authorName: `${tweet.author.firstName} ${tweet.author.lastName ?? ""}`.trim(),
          authorAvatar: tweet.author.profileImageURL ?? "",
          createdAt: tweet.createdAt.toISOString(),
        },
      });
    } catch (error) {
      console.error("Error indexing tweet in Elasticsearch:", error);
    }
  }

  // Index a comment
  static async indexComment(comment: Comment & { author: User }) {
    try {
      await esClient.index({
        index: COMMENTS_INDEX,
        id: comment.id,
        document: {
          id: comment.id,
          content: comment.content,
          tweetId: comment.tweetId,
          authorId: comment.authorId,
          authorUsername: comment.author.username,
          authorName: `${comment.author.firstName} ${comment.author.lastName ?? ""}`.trim(),
          authorAvatar: comment.author.profileImageURL ?? "",
          createdAt: comment.createdAt.toISOString(),
        },
      });
    } catch (error) {
      console.error("Error indexing comment in Elasticsearch:", error);
    }
  }

  //  Build users search query
  private static buildUsersQuery(query: string) {
    const cleanUserQuery = query.trim().replace(/^@/, "");
    if (!cleanUserQuery) {
      return { match_none: {} };
    }

    return {
      bool: {
        should: [
          {
            term: {
              "username.keyword": {
                value: cleanUserQuery.toLowerCase(),
                boost: 10,
              },
            },
          },
          {
            multi_match: {
              query: cleanUserQuery,
              fields: ["username^3", "firstName^2", "lastName"],
              fuzziness: "AUTO",
            },
          },
        ],
        minimum_should_match: 1,
      },
    };
  }

  // Build tweets search query
  private static buildTweetsQuery(query: string) {
    return {
      multi_match: {
        query,
        fields: ["content^3", "authorUsername^2", "authorName"],
        fuzziness: "AUTO",
      },
    };
  }

  // Build comments search query
  private static buildCommentsQuery(query: string) {
    return {
      multi_match: {
        query,
        fields: ["content^3", "authorUsername^2", "authorName"],
        fuzziness: "AUTO",
      },
    };
  }

  // Common sorting and highlighting configuration
  private static getSearchOptions() {
    return {
      sort: [
        "_score" as const,
        { createdAt: { order: "desc" as const } },
      ],
      highlight: {
        pre_tags: ["<mark>"],
        post_tags: ["</mark>"],
        fields: {
          content: {},
        },
      },
    };
  }

  // Extract source documents and highlighted content
  private static mapHits(hits: any[]) {
    return hits.map((hit) => ({
      ...hit._source,
      ...(hit.highlight?.content?.[0]
        ? { highlightedContent: hit.highlight.content[0] }
        : {}),
    }));
  }

  // Main search function
  static async searchContent({
    query,
    tab = "ALL",
    limit = 10,
    offset = 0,
  }: SearchInput) {

    // Return empty results for empty queries
    if (!query.trim()) {
      return {
        users: [],
        tweets: [],
        comments: [],
      };
    }

    const searchQuery = query.trim();

    const usersQuery = this.buildUsersQuery(searchQuery);
    const tweetsQuery = this.buildTweetsQuery(searchQuery);
    const commentsQuery = this.buildCommentsQuery(searchQuery);

    const searchOptions = this.getSearchOptions();

    // Search individual indices
    if (tab !== "ALL") {

      const indexMap = {
        USERS: USERS_INDEX,
        TWEETS: TWEETS_INDEX,
        COMMENTS: COMMENTS_INDEX,
      };

      const queryMap = {
        USERS: usersQuery,
        TWEETS: tweetsQuery,
        COMMENTS: commentsQuery,
      };

      const response = await esClient.search({
        index: indexMap[tab],
        from: offset,
        size: limit,
        query: queryMap[tab],
        ...(tab !== "USERS" ? searchOptions : {}),
      });

      const results = this.mapHits(response.hits.hits as any[]);

      return {
        users: tab === "USERS" ? results : [],
        tweets: tab === "TWEETS" ? results : [],
        comments: tab === "COMMENTS" ? results : [],
      };
    }

    // Search all three indices in ONE HTTP round-trip
    const response = await esClient.msearch({
      searches: [
        { index: USERS_INDEX },
        {
          from: offset,
          size: limit,
          query: usersQuery,
        },

        { index: TWEETS_INDEX },
        {
          from: offset,
          size: limit,
          query: tweetsQuery,
          ...searchOptions,
        },

        { index: COMMENTS_INDEX },
        {
          from: offset,
          size: limit,
          query: commentsQuery,
          ...searchOptions,
        },
      ],
    });

    const [usersResponse, tweetsResponse, commentsResponse] =
      response.responses;

    return {
      users: "hits" in usersResponse ? this.mapHits(usersResponse.hits.hits) : [],
      tweets: "hits" in tweetsResponse ? this.mapHits(tweetsResponse.hits.hits) : [],
      comments: "hits" in commentsResponse ? this.mapHits(commentsResponse.hits.hits) : [],
    };
  }


}
