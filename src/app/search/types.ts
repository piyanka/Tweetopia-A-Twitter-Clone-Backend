export const types = `#graphql

    enum SearchTab {
        ALL
        USERS
        TWEETS
        COMMENTS
    }

    type SearchUser {
        id: ID!
        username: String!
        firstName: String!
        lastName: String
        profileImageURL: String
    }

    type SearchTweet {
        id: ID!
        content: String!
        highlightedContent: String
        imageURL: String
        authorId: ID!
        authorUsername: String!
        authorName: String!
        authorAvatar: String
        createdAt: String
    }

    type SearchComment {
        id: ID!
        content: String!
        highlightedContent: String
        tweetId: ID!
        authorId: ID!
        authorUsername: String!
        authorName: String!
        authorAvatar: String
        createdAt: String
    }

    type SearchResult {
        users: [SearchUser!]!
        tweets: [SearchTweet!]!
        comments: [SearchComment!]!
    }
`;
