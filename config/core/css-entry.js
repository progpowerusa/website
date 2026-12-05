// Keep the project's SCSS sources modular. Compose one entry point in memory so
// the existing main.scss (including locally authored theme modules) stays intact.
export function siteCssEntry({enabled=true,duration=200}={}) {
  if (!enabled) return '@use "main";\n';
  if (!Number.isInteger(duration) || duration<0 || duration>1000) throw new Error('Invalid transition duration');
  return `@use "main";\n@use "transitions";\n:root { --view-transition-duration: ${duration}ms; }\n`;
}
