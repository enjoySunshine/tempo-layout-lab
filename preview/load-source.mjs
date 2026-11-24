import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export async function resolve(specifier, context, nextResolve) {
  if (
    context.parentURL &&
    (specifier.startsWith('./') || specifier.startsWith('../')) &&
    !path.extname(specifier)
  ) {
    const base = fileURLToPath(new URL(specifier, context.parentURL));
    if (fs.existsSync(base + '.js')) {
      return nextResolve(specifier + '.js', context);
    }
    if (fs.existsSync(path.join(base, 'index.js'))) {
      return nextResolve(specifier + '/index.js', context);
    }
  }
  return nextResolve(specifier, context);
}
