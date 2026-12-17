import test from "../run-test.js";

await test(new URL("schedule.cases.json", import.meta.url));
