export const types = `#graphql

    input CreateCommentData {
        content: String!
        tweetId: ID!
    }

    type Comment {
        id: ID!
        content: String!
        tweetId: ID!
        createdAt: String

        author: User
        tweet: Tweet
    }
`;
