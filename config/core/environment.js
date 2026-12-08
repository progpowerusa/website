export function labEnabled(env = process.env) {
  return !env.NETLIFY && !env.CONTEXT && ['local', 'test'].includes(env.FRAMEWORK_MODE);
}
export function testMode(env = process.env) {
  return labEnabled(env) && env.FRAMEWORK_MODE === 'test';
}
// These local-only visual and diagnostic pages do not require fictional content.
export const componentSandboxDirectories = Object.freeze([
  "components", "svg", "svg-library", "images", "transitions", "editions", "seo", "content"
]);
// The reusable component sandbox is available without enabling fictional content.
export function componentSandboxEnabled(env = process.env) {
  return !env.NETLIFY && !env.CONTEXT && ['preview', 'local', 'test'].includes(env.FRAMEWORK_MODE);
}
export function shouldPublish(data, env = process.env) {
  if (data.componentSandbox === true) {
    return componentSandboxEnabled(env) && !(data.draft || data.starterSample || data.fixture || data.edition?.fixture);
  }
  return !(data.draft || data.starterSample || data.devOnly || data.fixture || data.edition?.fixture) || labEnabled(env);
}
