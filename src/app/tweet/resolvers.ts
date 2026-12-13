import { Tweet } from "@prisma/client";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { prismaClient } from "../../clients/db";
import { GraphqlContext } from "../../interfaces"
import UserService from "../../services/user";
import TweetService, { CreateTweetPayload } from "../../services/tweet";
import CommentService from "../../services/comment";



function getS3Client() {
    return new S3Client({
        endpoint: process.env.AWS_ENDPOINT_URL_S3,
        region: process.env.AWS_REGION || "auto",
        forcePathStyle: true,
    });
}

const queries = {
    getAllTweets: () => TweetService.getAllTweets(),
    getSignedURLForTweet: async (parent: any, { imageType, imageName }: { imageType: string, imageName: string }, ctx: GraphqlContext) => { 
        if (!ctx.user || !ctx.user.id) throw new Error("Unauthenticated");

        const allowedImageTypes = ["image/jpeg", "image/jpg", "image/png", "image/gif", "image/webp"];

        if (!allowedImageTypes.includes(imageType))
            throw new Error("Unsupported Image Type");

        const ext = imageType.split("/")[1];
        const cleanName = imageName.replace(/\.[^/.]+$/, "").replace(/[^a-zA-Z0-9_-]/g, "_");

        const putObjectCommand = new PutObjectCommand({
            Bucket: process.env.AWS_S3_BUCKET || "tweetopia-media",
            Key: `uploads/${ctx.user.id}/tweets/${cleanName}-${Date.now()}.${ext}`,
            ContentType: imageType,
        });

        const signedURL = await getSignedUrl(getS3Client(), putObjectCommand, {
            expiresIn: 3600,
        });

        return signedURL;
    },
};


const mutations = {
    createTweet: async (
        parent: any,
        { payload }: { payload: CreateTweetPayload },
        ctx: GraphqlContext
    ) => {
        if (!ctx.user) throw new Error("You are not authenticated");

        const tweet = await TweetService.createTweet({
            ...payload,
            userId: ctx.user.id,
        });
        return tweet;

    },

};

const extraResolvers = {
    Tweet: {
        author: (parent: Tweet) => UserService.getUserById(parent.authorId),
        comments: (parent: Tweet) => CommentService.getCommentsByTweetId(parent.id),
    },
}

export const resolvers = { mutations, extraResolvers, queries }