// Checks the middleware order on the course routes without starting the server or a database.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import courseRoutes from '../src/routes/courseRoutes';
import { protect } from '../src/middlewares/auth';

interface Layer {
  route?: { path: string; methods: Record<string, boolean>; stack: { handle: Function }[] };
}

function handlers(method: string, path: string): Function[] {
  const layer = (courseRoutes.stack as Layer[]).find((l) => l.route?.path === path && l.route.methods[method]);
  assert.ok(layer?.route, `${method.toUpperCase()} ${path} is not registered`);
  return layer.route.stack.map((s) => s.handle);
}

const signedIn: Array<[string, string]> = [
  ['get', '/enrolled'],
  ['get', '/instructor'],
  ['post', '/'],
  ['put', '/:id'],
  ['delete', '/:id'],
  ['post', '/:id/enroll'],
  ['delete', '/:id/students/:studentId'],
];

for (const [method, path] of signedIn) {
  test(`${method.toUpperCase()} ${path} runs protect first`, () => {
    assert.equal(handlers(method, path)[0], protect);
  });
}

for (const [method, path] of [['get', '/'], ['get', '/:id']] as const) {
  test(`${method.toUpperCase()} ${path} stays public`, () => {
    assert.ok(!handlers(method, path).includes(protect));
  });
}

test('admin-only routes reject a signed-in learner', () => {
  for (const [method, path] of [['post', '/'], ['put', '/:id'], ['delete', '/:id'], ['delete', '/:id/students/:studentId']]) {
    const restrict = handlers(method, path)[1];
    let error: any;
    restrict({ user: { role: 'learner' } }, {}, (err: unknown) => (error = err));
    assert.equal(error?.statusCode, 403, `${method.toUpperCase()} ${path}`);
  }
});
