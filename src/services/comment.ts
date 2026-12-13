import { prismaClient } from "../clients/db";
import { SearchService } from "./search";

export interface CreateCommentPayload {
    content: string;
    tweetId: string;
    userId: string;
}

class CommentService {
    public static async createComment(data: CreateCommentPayload) {
        const comment = await prismaClient.comment.create({
            data: {
                content: data.content,
                tweet: { connect: { id: data.tweetId } },
                author: { connect: { id: data.userId } },
            },
            include: {
                author: true,
            },
        });

        await SearchService.indexComment(comment);
        return comment;
    }

    public static async getCommentsByTweetId(tweetId: string) {
        return prismaClient.comment.findMany({
            where: { tweetId },
            orderBy: { createdAt: "desc" },
        });
    }
}

export default CommentService;
