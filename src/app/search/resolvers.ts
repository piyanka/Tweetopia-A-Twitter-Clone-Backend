import { GraphqlContext } from "../../interfaces";
import { SearchService, SearchTab } from "../../services/search";

const queries = {
    search: (
        parent: any,
        args: { query: string; tab?: SearchTab; limit?: number; offset?: number },
        ctx: GraphqlContext
    ) => {
        if (!ctx.user || !ctx.user.id) {
            throw new Error("Unauthenticated");
        }
        return SearchService.searchContent(args);
    },
};

export const resolvers = { queries };
