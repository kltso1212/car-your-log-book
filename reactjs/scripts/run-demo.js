#!/usr/bin/env node
// Run CRA with the static demo flag enabled:
//   npm run start:demo  -> local demo (no backend needed)
//   npm run build:demo  -> static build/ ready for GitHub Pages
const path = require('path');
const { spawn } = require('child_process');

const action = process.argv[2] === 'build' ? 'build' : 'start';
const script = action === 'build'
  ? require.resolve('react-scripts/scripts/build')
  : require.resolve('react-scripts/scripts/start');
// GitHub Pages project sites live under /<repo-name>/; allow a custom
// PUBLIC_URL (or a user site at /) when building the static demo.
const publicUrl = process.env.PUBLIC_URL || '/car-your-log-book/';

const child = spawn(process.execPath, [script], {
  cwd: path.join(__dirname, '..'),
  stdio: 'inherit',
  env: {
    ...process.env,
    REACT_APP_DEMO_MODE: 'true',
    ...(action === 'build' ? { CI: 'false', PUBLIC_URL: publicUrl } : {}),
  },
});

child.on('exit', code => process.exit(code ?? 0));
