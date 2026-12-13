import { User, Tweet, Comment } from "@prisma/client";
import {
  esClient,
  USERS_INDEX,
  TWEETS_INDEX,
  COMMENTS_INDEX,
} from "../clients/elasticsearch";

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
}
