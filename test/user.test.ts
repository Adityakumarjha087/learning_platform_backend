// Unit tests for the User model hooks. They run the schema's pre-save middleware directly,
// so no database connection is needed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import User from '../src/models/User';

const runPreSave = (doc: unknown) =>
  new Promise<void>((resolve, reject) =>
    (User.schema as any).s.hooks.execPre('save', doc, [], (err: unknown) => (err ? reject(err) : resolve())),
  );

// Lets any work the hook started after calling next() finish before we look at the document.
const settle = () => new Promise((resolve) => setTimeout(resolve, 300));

test('hashes the password of a new user', async () => {
  const user = new User({ name: 'Ada', email: 'ada@example.com', password: 'secret123' });
  await runPreSave(user);
  await settle();
  assert.notEqual(user.password, 'secret123');
  assert.equal(await bcrypt.compare('secret123', user.password), true);
});

test('leaves an existing hash alone when another field changes', async () => {
  const hash = await bcrypt.hash('secret123', 4);
  const user = User.hydrate({ _id: new mongoose.Types.ObjectId(), name: 'Ada', email: 'ada@example.com', password: hash });
  user.name = 'Ada L.';
  await runPreSave(user);
  await settle();
  assert.equal(user.password, hash);
});
