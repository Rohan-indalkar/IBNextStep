const assert = require('node:assert/strict');
const { withStack } = require('./stack.cjs');
const { safe } = require('./helpers.cjs');

const suites = [
  'accounts',
  'interviews',
  'attendance',
  'learning',
  'quiz',
  'coding',
  'editor',
  'hiring',
  'resume',
  'certificates',
  'mentor',
  'security',
  'routes',
  'persistence',
];

withStack(async (stack) => {
  const state = {};
  for (const name of suites) {
    console.log('Checking', name);
    await require('./' + name + '.cjs')(stack, state);
    assert.deepEqual(
      state.issues,
      [],
      'Unexpected browser errors ' + safe(JSON.stringify(state.issues)),
    );
  }
  const paths = new Set(
    [...state.calls].map((label) =>
      label.replace(/[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}/gi, '{id}'),
    ),
  );
  console.log(
    'Completed',
    JSON.stringify({
      checks: state.checks.length,
      pages: state.routes.length,
      apiPaths: paths.size,
      skipped: state.skipped || [],
    }),
  );
}).catch((e) => {
  process.exitCode = 1;
  console.error(safe(e.stack || e));
});
