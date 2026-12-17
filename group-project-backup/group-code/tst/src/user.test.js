import test from "../run-test.js";

await test(new URL("user.cases.json", import.meta.url));
