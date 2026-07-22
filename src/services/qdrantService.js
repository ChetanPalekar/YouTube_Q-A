import { QdrantClient } from '@qdrant/js-client-rest';

const client = new QdrantClient({
    url: process.env.QDRANT_URL,
    apiKey: process.env.QDRANT_API_KEY,
  });

const COLLECTION_NAME = 'video_chunks';
const VECTOR_SIZE = 1536; // matches text-embedding-3-small

export async function ensureCollection() {
    const collections = await client.getCollections();
    const exists = collections.collections.some((c) => c.name === COLLECTION_NAME);

    if (!exists) {
        await client.createCollection(COLLECTION_NAME, {
            vectors: {
                size: VECTOR_SIZE,
                distance: 'Cosine',
            },
        });
        console.log(`Created Qdrant collection: ${COLLECTION_NAME}`);
    }
    // Index video_id so filtered searches (search within one video) are fast at scale
    await client.createPayloadIndex(COLLECTION_NAME, {
        field_name: 'video_id',
        field_schema: 'integer',
    });

    await client.createPayloadIndex(COLLECTION_NAME, {
        field_name: 'user_id',
        field_schema: 'integer',
    });
    console.log(`Qdrant collection already exists: ${COLLECTION_NAME}`);
}

export { client as qdrantClient, COLLECTION_NAME };