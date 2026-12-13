import axios from "axios";
import { prismaClient } from "../../clients/db";
import JWTService from "../../services/jwt";
import { GraphqlContext } from '../../interfaces';
import { User } from "@prisma/client";
import UserService from "../../services/user";
import { redisClient } from "../../clients/redis";


const queries = {
    verifyGoogleToken: async (parent: any, { token }: { token: string }) => {
        const resultToken = await UserService.verifyGoogleAuthToken(token);
        return resultToken;
    },

    getCurrentUser: async (parent: any, args: any, ctx: GraphqlContext) => {
        const id = ctx.user?.id;
        if (!id) return null;

        const user = await UserService.getUserById(id);
        return user;
    },

    getUserById: async (parent: any, { id }: { id: string }, ctx: GraphqlContext) => UserService.getUserById(id),
};

const extraResolvers = {
    User: {
        tweets: (parent: User) =>
            prismaClient.tweet.findMany({
                where: { author: { id: parent.id } },
                orderBy: { createdAt: "desc" },
            }),
        followers: async (parent: User) => {
            const result = await prismaClient.follows.findMany({
                where: { following: { id: parent.id } },
                include: {
                    follower: true,
                },
            });
            return result.map((el) => el.follower);
        },
        following: async (parent: User) => {
            const result = await prismaClient.follows.findMany({
                where: { follower: { id: parent.id } },
                include: {
                    following: true,
                },
            });
            return result.map((el) => el.following);
        },

        recommendedUsers: async (parent: User, _: any, ctx: GraphqlContext) => {
            if (!ctx.user) return [];
            const cacheKey = `RECOMMENDED_USERS: ${ctx.user.id}`;
            const cachedValue = await redisClient.get(cacheKey);

            if (cachedValue) return JSON.parse(cachedValue);
            const myFollowings = await prismaClient.follows.findMany({
                where: {
                    follower: { id: ctx.user.id },
                },
                include: {
                    following: {
                        include: { followers: { include: { following: true } } },
                    },
                },
            });

            const alreadyFollowingIds = new Set(
                myFollowings.map((e) => e.followingId)
            );
            const seenIds = new Set<string>();
            const users: User[] = [];

            for (const followings of myFollowings) {
                for (const secondHop of followings.following.followers) {
                    const candidate = secondHop.following;
                    if (
                        candidate.id !== ctx.user.id &&
                        !alreadyFollowingIds.has(candidate.id) &&
                        !seenIds.has(candidate.id)
                    ) {
                        seenIds.add(candidate.id);
                        users.push(candidate);
                    }
                }
            }

            await redisClient.set(cacheKey, JSON.stringify(users));
            return users;
        },
    },
};

const mutations = {
    followUser: async (parent: any, { to }: { to: string }, ctx: GraphqlContext) => {
        if (!ctx.user || !ctx.user.id) throw new Error("Unauthenticated")

        await UserService.followUser(ctx.user.id, to);
        await redisClient.del(`RECOMMENDED_USERS: ${ctx.user.id}`);
        return true;

    },
    unfollowUser: async (parent: any, { to }: { to: string }, ctx: GraphqlContext) => {
        if (!ctx.user || !ctx.user.id) throw new Error("Unauthenticated")

        await UserService.unfollowUser(ctx.user.id, to);
        await redisClient.del(`RECOMMENDED_USERS: ${ctx.user.id}`);
        return true;

    },

};
export const resolvers = { queries, extraResolvers, mutations };