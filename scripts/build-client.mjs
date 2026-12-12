import { build } from 'esbuild';

// Bundle the provider's public browser exports. DSH supplies the renderer's
// React instance, including when the provider has a separate development copy.
export function buildClient(options) {
  return build({
    ...options,
    bundle: true,
    platform: 'browser',
    target: 'es2022',
    external: ['react', 'react/jsx-runtime'],
  });
}
