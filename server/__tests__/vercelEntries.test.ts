/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Vercel's root `api/[...path].mjs` does not match nested paths, so a route
 * such as /api/billing/config needs its own function file. Without one the
 * route works locally and 404s in production, which is how checkout once
 * stayed "off" with every key correctly set.
 */

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = join(__dirname, '..', '..');

describe('Vercel function entries', () => {
  it('has a function file for every nested API route', () => {
    const routesDir = join(root, 'server', 'routes');
    const nested = new Set<string>();
    for (const file of readdirSync(routesDir)) {
      for (const match of readFileSync(join(routesDir, file), 'utf8').matchAll(/path: '\/(api\/[^'/]+\/[^']+)'/g)) nested.add(match[1]);
    }
    expect(nested.size).toBeGreaterThan(0);
    const buildScript = readFileSync(join(root, 'scripts', 'build-vercel-api.mjs'), 'utf8');
    for (const route of nested) {
      expect(buildScript, `${route} is missing from scripts/build-vercel-api.mjs`).toContain(`'${route}.mjs'`);
      expect(existsSync(join(root, `${route}.mjs`)), `${route}.mjs has not been built`).toBe(true);
    }
  });
});
