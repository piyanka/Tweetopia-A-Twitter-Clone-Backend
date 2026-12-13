import axios from "axios";
import { prismaClient } from "../clients/db";
import JWTService from "./jwt";
import { SearchService } from "./search";

interface GoogleTokenResult {
    iss?: string;
    nbf?: string;
    aud?: string;
    sub?: string;
    email: string;
    email_verified: string;
    azp?: string;
    name?: string;
    picture?: string;
    given_name: string;
    family_name: string;
    iat?: string;
    exp?: string;
    jti?: string;
    alg?: string;
    kid?: string;
    typ?: string;

}

class UserService {
    public static async verifyGoogleAuthToken(token: string){
        const googleToken = token;
        const googleOauthURL = new URL("https://oauth2.googleapis.com/tokeninfo");
        googleOauthURL.searchParams.set("id_token", googleToken);

        const { data } = await axios.get<GoogleTokenResult>(googleOauthURL.toString(), {
            responseType: "json"
        });

        const user = await prismaClient.user.findUnique({ where: { email: data.email }, });

        if (!user) {
            const baseUsername = data.email.split("@")[0].toLowerCase().replace(/[^a-z0-9_]/g, "") || "user";
            const generatedUsername = `${baseUsername}_${Math.floor(1000 + Math.random() * 9000)}`;

            const newUser = await prismaClient.user.create({
                data: {
                    email: data.email,
                    username: generatedUsername,
                    firstName: data.given_name,
                    lastName: data.family_name,
                    profileImageURL: data.picture
                },
            });

            await SearchService.indexUser(newUser);
        }
        const userInDb = await prismaClient.user.findUnique({ where: { email: data.email } });

        if (!userInDb) throw new Error("User with email not found");

        const userToken = JWTService.generateTokenForUser(userInDb);

        return userToken;


    }

    public static getUserById(id: string){
        return prismaClient.user.findUnique({ where: { id }});
    }

    public static followUser(from: string, to: string) {
        if (from === to) {
            throw new Error("You cannot follow yourself");
        }
        return prismaClient.follows.upsert({
            where: {
                followerId_followingId: { followerId: from, followingId: to },
            },
            update: {},
            create: {
                follower: { connect: { id: from } },
                following: { connect: { id: to } },
            },
        });
    }

    public static unfollowUser(from: string, to: string) {
        return prismaClient.follows.deleteMany({
            where: { followerId: from, followingId: to },
        });
    }


}

export default UserService; 