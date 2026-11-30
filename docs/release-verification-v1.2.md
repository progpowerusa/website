# Release verification — v1.2.0

Generation environment: Node.js 22.16.0 and npm 10.9.2.

Executed successfully:
- All 14 native Node unit tests, including the 11 inherited v1.1 tests.
- Syntax checks of all 32 JavaScript files.
- A synthetic four-page generated-output fixture through the build validator and performance report; verified page dependency counts, and verified a tampered fingerprint is rejected.

Not executed: npm dependency installation, full Eleventy compilation, Dart Sass compilation/watch, esbuild/SVGO optimization, integration builds, Playwright browser tests, real Cloudinary image delivery, live Netlify response headers. npm registry DNS returned EAI_AGAIN. Do not interpret unit or synthetic checks as end-to-end verification. Complete the local migration/verification procedure before pushing to Netlify. No generated build or package lockfile is bundled.
