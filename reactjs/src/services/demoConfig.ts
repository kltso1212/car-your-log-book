// Build-time flag: `npm run start:demo` / `npm run build:demo` sets this.
// When false the app talks to the real Express/FastAPI/etc. backend unchanged.
export const DEMO_MODE =
  (process.env.REACT_APP_DEMO_MODE || '').trim().toLowerCase() === 'true';
