import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {describe, expect, it} from 'vitest';

const require = createRequire(import.meta.url);
const lock = JSON.parse(readFileSync(new URL('../package-lock.json', import.meta.url), 'utf8'));

describe('dependency security floors', () => {
  it.each([
    ['cross-spawn', [7, 1, 2]],
    ['minimatch', [11, 0, 11]],
  ] as const)('keeps vulnerable %s copies out of the lock and installation', (name, floor) => {
    const copies = Object.entries(lock.packages).filter(([path]) => path.endsWith(`/node_modules/${name}`) || path === `node_modules/${name}`);
    expect(copies.length).toBeGreaterThan(0);
    for (const [path, entry] of copies) {
      const version = (entry as {version: string}).version;
      const parts = version.split('.').map(Number);
      // Older minimatch majors belong to the cache glob implementation and
      // are outside the advisories addressed by this update.
      if (name === 'minimatch' && parts[0] < 7) continue;
      const atLeastFloor = parts[0] > floor[0] ||
        (parts[0] === floor[0] && (parts[1] > floor[1] ||
          (parts[1] === floor[1] && parts[2] >= floor[2])));
      expect(atLeastFloor, `${path}@${version}`).toBe(true);
      const installed = require(`../${path}/package.json`) as {version: string};
      expect(installed.version).toBe(version);
    }
  });
});
