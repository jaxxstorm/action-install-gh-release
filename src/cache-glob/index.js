import { glob } from "node:fs/promises";
import { existsSync } from "node:fs";
import { isAbsolute } from "node:path";

// @actions/cache calls create(..., {implicitDescendants: false}) and
// archives matched directories itself. Remove once GHSA-2gwh-2hvc-7qgh is fixed.
export async function create(patterns) {
    return {
        async *globGenerator() {
            // The action supplies one absolute directory. Treat any glob
            // characters in the runner's path or release tag literally.
            if (isAbsolute(patterns) && !patterns.includes("\n")) {
                if (existsSync(patterns)) yield patterns;
                return;
            }
            const include = [];
            const exclude = [];
            for (const pattern of patterns.split("\n")) {
                if (pattern.startsWith("!")) exclude.push(pattern.slice(1));
                else include.push(pattern);
            }
            yield* glob(include, { exclude });
        },
    };
}
