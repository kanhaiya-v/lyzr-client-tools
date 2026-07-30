import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  deepEqual,
  AppStateRegistry,
  ConflictController,
} from '../dist/index.js';

test('deepEqual: structural, order-independent, array-order-sensitive', () => {
  assert.equal(deepEqual({ a: 1, b: [1, 2] }, { b: [1, 2], a: 1 }), true);
  assert.equal(deepEqual({ a: 1 }, { a: 1, b: 2 }), false);
  assert.equal(deepEqual([1, 2], [2, 1]), false);
  assert.equal(deepEqual(undefined, undefined), true);
  assert.equal(deepEqual(undefined, {}), false);
});

test('captureBaseline is immune to later store mutation', () => {
  const app = new AppStateRegistry();
  const store = { v: { name: 'Ada' } };
  app.register({ key: 'k', getSnapshot: () => store.v });

  const baseline = app.captureBaseline(['k']);
  store.v = { name: 'Grace' };

  assert.deepEqual(baseline.get('k'), { name: 'Ada' });
  assert.deepEqual(app.getSliceSnapshot('k'), { name: 'Grace' });
});

// Regression: an app-state key cleared to `undefined` (e.g. a form error reset)
// must NOT read as a change — the agent never receives undefined-valued keys, so
// the comparison must be JSON-semantic on both sides.
test('changedSince ignores agent-invisible (undefined) differences', () => {
  const app = new AppStateRegistry();
  const store = { values: { fullName: 'Ada' }, errors: {} };
  app.register({
    key: 'onboarding',
    getSnapshot: () => ({ values: store.values, errors: store.errors }),
  });
  const baseline = app.captureBaseline(['onboarding']);

  // interaction clears an error to `undefined`; the value is unchanged
  store.errors = { fullName: undefined };
  assert.equal(app.changedSince(baseline, 'onboarding'), false);

  // a real value change is a conflict
  store.values = { fullName: 'Grace' };
  assert.equal(app.changedSince(baseline, 'onboarding'), true);

  // reverting the value clears the conflict (despite the lingering undefined key)
  store.values = { fullName: 'Ada' };
  assert.equal(app.changedSince(baseline, 'onboarding'), false);

  // a real, agent-visible error string is a conflict
  store.errors = { fullName: 'Please provide both names' };
  assert.equal(app.changedSince(baseline, 'onboarding'), true);
});

test('changedSince returns false for keys not in the baseline', () => {
  const app = new AppStateRegistry();
  app.register({ key: 'k', getSnapshot: () => ({ a: 1 }) });
  const baseline = app.captureBaseline([]); // captured nothing
  assert.equal(app.changedSince(baseline, 'k'), false);
});

test('ConflictController: safe default keeps the user version with no responder', async () => {
  const c = new ConflictController();
  const applyAgent = await c.request({
    toolName: 't',
    changedKeys: ['k'],
    base: {},
    current: {},
    proposedArgs: {},
  });
  assert.equal(applyAgent, false);
});

test('ConflictController: approve/reject and one-at-a-time queueing', async () => {
  const c = new ConflictController();
  c.registerConsumer();

  const p1 = c.request({ toolName: 'a', changedKeys: ['x'], base: {}, current: {}, proposedArgs: {} });
  const p2 = c.request({ toolName: 'b', changedKeys: ['y'], base: {}, current: {}, proposedArgs: {} });

  assert.equal(c.getSnapshot().conflict.toolName, 'a'); // first active
  c.approve();
  assert.equal(await p1, true);

  assert.equal(c.getSnapshot().conflict.toolName, 'b'); // second promoted
  c.reject();
  assert.equal(await p2, false);
});

test('ConflictController: consumer unmount mid-prompt keeps the user version', async () => {
  const c = new ConflictController();
  const unmount = c.registerConsumer();
  const p = c.request({ toolName: 'c', changedKeys: ['z'], base: {}, current: {}, proposedArgs: {} });
  assert.equal(c.getSnapshot().active, true);
  unmount();
  assert.equal(await p, false);
});
