import test from "../run-test.js";

await test(new URL("group.cases.json", import.meta.url));
