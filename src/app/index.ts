import { ApolloServer } from '@apollo/server';
import bodyParser from 'body-parser';
import { expressMiddleware } from '@apollo/server/express4';
import express from 'express';
import cors from 'cors';
import { User } from './user';
import { Tweet } from './tweet';
import { Comment } from './comment';
import { Search } from './search';
import { GraphqlContext } from '../interfaces';
import JWTService from '../services/jwt';

const typeDefs = `#graphql
    ${User.types}
    ${Tweet.types}
    ${Comment.types}
    ${Search.types}

    type Query {
      ${User.queries}
      ${Tweet.queries}
      ${Comment.queries}
      ${Search.queries}
    }

    type Mutation {
      ${Tweet.mutations}
      ${User.mutations}
      ${Comment.mutations}
    }
`;

const resolvers = {
  Query: {
    ...User.resolvers.queries,
    ...Tweet.resolvers.queries,
    ...Comment.resolvers.queries,
    ...Search.resolvers.queries,
  },

  Mutation: {
    ...Tweet.resolvers.mutations,
    ...User.resolvers.mutations,
    ...Comment.resolvers.mutations,
  },
  ...Tweet.resolvers.extraResolvers,
  ...User.resolvers.extraResolvers,
  ...Comment.resolvers.extraResolvers,
};

export async function initServer() {
  const app = express();
  app.use(bodyParser.json());
  app.use(cors());

  const graphqlServer = new ApolloServer<GraphqlContext>({
    typeDefs,
    resolvers,
  });

  await graphqlServer.start();

  app.use('/graphql', expressMiddleware(graphqlServer, {
    context: async ({ req, res }) => {
      return {
        user: req.headers.authorization ? JWTService.decodeToken(req.headers.authorization.split('Bearer ')[1]) : undefined,
      }
    }
  }));

  return app;
}