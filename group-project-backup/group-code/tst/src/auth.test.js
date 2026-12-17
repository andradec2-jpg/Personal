import test from "../run-test.js";

await test(new URL("./bcrypt_auth.cases.json", import.meta.url));
