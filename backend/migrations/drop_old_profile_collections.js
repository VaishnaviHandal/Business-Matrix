const { MongoClient } = require('mongodb');
const dotenv = require('dotenv');

dotenv.config();

const mongoUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017';
const dbName = process.env.DB_NAME || 'Business-Matrix';

async function dropCollections() {
  const client = new MongoClient(mongoUri, {
    serverApi: {
      version: '1',
      strict: true,
      deprecationErrors: true,
    },
  });

  try {
    await client.connect();
    const db = client.db(dbName);
    const existingCollections = await db.listCollections({}, { nameOnly: true }).toArray();
    const existingNames = existingCollections.map((col) => col.name);

    const collectionsToDrop = ['profile', 'business_profiles'];
    for (const name of collectionsToDrop) {
      if (existingNames.includes(name)) {
        await db.collection(name).drop();
        console.log(`Dropped collection: ${name}`);
      } else {
        console.log(`Collection not found, skipping: ${name}`);
      }
    }

    console.log('Old profile collection cleanup complete.');
  } catch (error) {
    console.error('Error dropping old profile collections:', error);
    process.exit(1);
  } finally {
    await client.close();
  }
}

dropCollections();
