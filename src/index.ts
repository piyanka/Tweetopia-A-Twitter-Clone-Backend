import "dotenv/config";
import { initServer } from "./app";
import { initElasticsearchIndices } from "./clients/elasticsearch/indices";

async function init() {
    const app = await initServer();
    try {
        await initElasticsearchIndices();
        console.log("Elasticsearch indices ready");
    } catch (error) {
        console.error("Failed to initialize Elasticsearch indices:", error);
    }
    app.listen(8000, ()=> console.log('Server started at PORT:8000'));
}


init();