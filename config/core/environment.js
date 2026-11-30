export function labEnabled(env = process.env) {
  return !env.NETLIFY && !env.CONTEXT && ['local', 'test'].includes(env.FRAMEWORK_MODE);
}
export function testMode(env = process.env) {
  return labEnabled(env) && env.FRAMEWORK_MODE === 'test';
}
export function shouldPublish(data, env = process.env) {
  return !(data.draft || data.starterSample || data.devOnly || data.fixture || data.edition?.fixture) || labEnabled(env);
}
