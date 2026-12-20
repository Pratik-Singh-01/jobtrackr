import { beforeAll, afterAll, afterEach } from 'vitest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret';

let mongo;

beforeAll(async () => {
  // Use an existing MongoDB if MONGO_TEST_URI is set (e.g. the docker-compose one),
  // otherwise spin up an in-memory server (downloads a MongoDB binary on first run).
  let uri = process.env.MONGO_TEST_URI;
  if (!uri) {
    mongo = await MongoMemoryServer.create();
    uri = mongo.getUri();
  }
  await mongoose.connect(uri);
  await mongoose.connection.dropDatabase();
  await mongoose.syncIndexes(); // unique index on email must exist for duplicate tests
});

afterEach(async () => {
  // Isolate tests: wipe every collection between them.
  const { collections } = mongoose.connection;
  await Promise.all(Object.values(collections).map((c) => c.deleteMany({})));
});

afterAll(async () => {
  if (!mongo) await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  await mongo?.stop();
});
