import { SearchService, SearchTab } from "../../services/search";

const queries = {
    search: (
        parent: any,
        args: { query: string; tab?: SearchTab; limit?: number; offset?: number }
    ) => SearchService.searchContent(args),
};

export const resolvers = { queries };
