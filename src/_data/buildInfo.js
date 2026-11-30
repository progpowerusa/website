import { readFileSync } from 'node:fs';

const project = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8'));

function version(name) {
    try {
        const file = new URL(`../../node_modules/${name}/package.json`, import.meta.url);
        return JSON.parse(readFileSync(file, 'utf8')).version;
    } catch {
        return `${project.devDependencies?.[name] ?? 'unknown'} (declared)`;
    }
}

export default function () {
    const env = process.env;
    return {
        showFooter: true, // Set to false before public launch if desired.
        framework: project.version,
        eleventy: version('@11ty/eleventy'),
        node: process.version,
        sass: version('sass'),
        esbuild: version('esbuild'),
        svgo: version('svgo'),
        playwright: version('@playwright/test'),
        environment: env.NETLIFY ? 'Netlify' : 'Local',
        context: env.CONTEXT || env.FRAMEWORK_MODE || 'build',
        branch: env.BRANCH || '',
        commit: /^[a-f0-9]{7,64}$/i.test(env.COMMIT_REF || '') ? env.COMMIT_REF.slice(0, 8) : '',
        generatedAt: new Date().toISOString()
    };
}
