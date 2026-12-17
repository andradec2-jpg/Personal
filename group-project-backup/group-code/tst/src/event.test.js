import test from "../run-test.js";

await test(new URL("event.cases.json", import.meta.url));
