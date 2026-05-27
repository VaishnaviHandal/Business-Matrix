const { MongoClient } = require('mongodb');
const dotenv = require('dotenv');

dotenv.config();

const mongoUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017';
const dbName = process.env.DB_NAME || 'Business-Matrix';

async function migrate() {
  const client = new MongoClient(mongoUri, { useUnifiedTopology: true });
  try {
    await client.connect();
    const db = client.db(dbName);
    console.log('Connected to', mongoUri, 'DB:', dbName);

    const collections = [
      'business_register',
      'business_profiles',
      'add-business',
    ];

    for (const name of collections) {
      const col = db.collection(name);
      // Only set fullName where businessName exists and fullName is missing
      const res = await col.updateMany(
        { businessName: { $exists: true }, fullName: { $exists: false } },
        [
          { $set: { fullName: '$businessName' } },
        ]
      );
      console.log(`Collection '${name}': matched=${res.matchedCount} modified=${res.modifiedCount}`);
    }

    console.log('Migration complete. Verify data with your MongoDB client.');
  } catch (err) {
    console.error('Migration error:', err);
  } finally {
    await client.close();
  }
}

migrate();
