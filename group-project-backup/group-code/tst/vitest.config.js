import { defineConfig } from "vitest/config";
import dotenv from "dotenv";
import dotenvExpand from "dotenv-expand";

dotenvExpand.expand(dotenv.config());

export default defineConfig({
    test: {
        testTimeout: 10_000,
        hookTimeout: 10_000,
        fileParallelism: false
    },
});
