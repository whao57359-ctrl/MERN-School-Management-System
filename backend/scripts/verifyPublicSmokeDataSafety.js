// Safety scanner for public H5 smoke databases. Prints no secrets or URIs.
const mongoose = require('mongoose');

const DISALLOWED_DB_PATTERNS = [
  /dance-school-system/i,
  /production/i,
  /prod/i,
  /staging/i,
];

const PHONE_LIKE_VALUE = /1[3-9]\d{9}/;
const SENSITIVE_KEY = /^(phone|mobile|guardianName|wechat|weixin|wx|photo|image|avatar|fee|payment|charge|tuition)$/i;
const SENSITIVE_PATH = /(^|\.)(parents?\.phone|growthFeedback\.parent[^.]*)$/i;

const getMongoInfo = () => {
  const mongoUrl = process.env.MONGO_URL;
  if (!mongoUrl) {
    throw new Error('MONGO_URL is required and must target a local smoke database.');
  }

  const parsed = new URL(mongoUrl);
  const dbName = decodeURIComponent(parsed.pathname.replace(/^\//, ''));
  const isLocalHost = ['127.0.0.1', 'localhost', '::1'].includes(parsed.hostname);

  if (!isLocalHost) {
    throw new Error('Smoke safety verification only allows local MongoDB hosts.');
  }

  if (!dbName || !/smoke/i.test(dbName)) {
    throw new Error('Smoke safety verification only allows database names containing "smoke".');
  }

  if (DISALLOWED_DB_PATTERNS.some((pattern) => pattern.test(dbName))) {
    throw new Error('Smoke safety verification refused a protected database name.');
  }

  return { mongoUrl, dbName };
};

const scanValue = ({ collectionName, path, value, findings }) => {
  if (value === null || value === undefined) return;

  if (typeof value === 'string') {
    if (PHONE_LIKE_VALUE.test(value)) {
      findings.push(`${collectionName}:${path}:phone-like value`);
    }
    return;
  }

  if (Array.isArray(value)) {
    value.forEach((item, index) => scanValue({
      collectionName,
      path: `${path}[${index}]`,
      value: item,
      findings,
    }));
    return;
  }

  if (typeof value === 'object') {
    Object.entries(value).forEach(([key, childValue]) => {
      const childPath = path ? `${path}.${key}` : key;
      if (SENSITIVE_KEY.test(key) || SENSITIVE_PATH.test(childPath)) {
        findings.push(`${collectionName}:${childPath}:sensitive field`);
      }
      scanValue({ collectionName, path: childPath, value: childValue, findings });
    });
  }
};

const verify = async () => {
  const { mongoUrl, dbName } = getMongoInfo();
  await mongoose.connect(mongoUrl);
  const db = mongoose.connection.db;
  const collections = await db.listCollections().toArray();
  const findings = [];
  const counts = [];

  for (const collection of collections) {
    if (collection.name === 'parents') {
      const parentCount = await db.collection(collection.name).countDocuments();
      if (parentCount > 0) {
        findings.push('parents:collection:parent records are not allowed in teacher-only public smoke');
      }
    }

    const docs = await db.collection(collection.name).find({}).toArray();
    counts.push(`${collection.name}:${docs.length}`);
    docs.forEach((doc) => scanValue({
      collectionName: collection.name,
      path: '',
      value: doc,
      findings,
    }));
  }

  console.log(`Database: ${dbName}`);
  console.log(`Collections: ${counts.join(',') || '(none)'}`);
  console.log(`Safety findings: ${findings.length}`);

  if (findings.length > 0) {
    findings.slice(0, 20).forEach((finding) => console.log(`- ${finding}`));
    throw new Error('Smoke database safety verification failed.');
  }

  console.log('Smoke database safety verification passed.');
  await mongoose.disconnect();
};

verify().catch(async (error) => {
  console.error(`verifyPublicSmokeDataSafety failed: ${error.message}`);
  try {
    await mongoose.disconnect();
  } catch (disconnectError) {
    console.error(`MongoDB disconnect failed: ${disconnectError.message}`);
  }
  process.exit(1);
});
