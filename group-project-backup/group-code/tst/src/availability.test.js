import test from "../run-test.js";

await test(new URL("./availability.cases.json", import.meta.url));
