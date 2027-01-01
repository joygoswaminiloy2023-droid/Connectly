import { MongoClient } from 'mongodb';
import { attachDatabasePool } from '@vercel/functions';

function createClient() {
  const client = new MongoClient(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 15000, maxIdleTimeMS: 5000 });
  // The driver keeps a closed connection after a failed first connect, so every later query
  // throws "Topology is closed" until a restart. Drop it so the next query connects again.
  const connect = client._connect.bind(client);
  client._connect = async () => {
    try {
      return await connect();
    } catch (error) {
      client.topology = undefined;
      throw error;
    }
  };
  // Vercel pauses idle functions; this closes idle connections first so they don't go stale
  attachDatabasePool(client);
  return client;
}

const client = global._mongoClient ?? createClient();
if (process.env.NODE_ENV !== 'production') global._mongoClient = client;

export const db = client.db(process.env.MONGODB_DB || 'connectly');
export const getDb = async () => db;