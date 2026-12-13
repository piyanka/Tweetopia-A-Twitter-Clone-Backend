import { Comment } from "@prisma/client";
import { prismaClient } from "../../clients/db";
import { GraphqlContext } from "../../interfaces";
import UserService from "../../services/user";
import CommentService from "../../services/comment";

const queries = {
    getCommentsByTweet: (
        parent: any,
        { tweetId }: { tweetId: string }
    ) => CommentService.getCommentsByTweetId(tweetId),
};

const mutations = {
    createComment: async (
        parent: any,
        { payload }: { payload: { content: string; tweetId: string } },
        ctx: GraphqlContext
    ) => {
        if (!ctx.user) throw new Error("You are not authenticated");

        const comment = await CommentService.createComment({
            content: payload.content,
            tweetId: payload.tweetId,
            userId: ctx.user.id,
        });
        return comment;
    },
};

const extraResolvers = {
    Comment: {
        author: (parent: Comment) => UserService.getUserById(parent.authorId),
        tweet: (parent: Comment) =>
            prismaClient.tweet.findUnique({ where: { id: parent.tweetId } }),
    },
};

export const resolvers = { queries, mutations, extraResolvers };
