import { readFileSync } from "node:fs";
import request from "supertest";
import { beforeAll, afterAll, beforeEach, describe, it, expect, inject } from "vitest";
import app, { mongoose } from "../server/api.js";
import "dotenv/config";
import User from "../server/db/models/User.js";
import Event from "../server/db/models/Event.js";

const MONGO_URI = process.env.MONGO_URI;

beforeAll(async () => {
    await mongoose.connect(MONGO_URI);
});

beforeEach(async () => {
    for (const collection of Object.values(mongoose.connection.collections))
        await collection.deleteMany({});
});

afterAll(async () => {
    await mongoose.disconnect();
});

// resolve local variable references in JSON cases
function resolveTemplates(value, steps) {
    if (typeof value === "string") {
        return value.replace(
            /\{\{steps\.([^.}]+)\.body\.([^}]+)\}\}/g,
            (_match, name, path) => {
                const result = path
                .split(".")
                .reduce((current, key) => current?.[key], steps[name]?.body);

                if (result === undefined || result === null) {
                    throw new Error(`Template value "steps.${name}.body.${path}" was not found`);
                }

                return String(result);
        });
    }

    if (Array.isArray(value))
        return value.map((item) => resolveTemplates(item, steps));
    if (value && typeof value === "object") {
        return Object.fromEntries(
            Object.entries(value).map(([key, item]) => [
                key,
                resolveTemplates(item, steps),
            ]),
        );
    }

    return value;
}

// run with custom test definitions
async function testDef(file, caseDef) {
    const raw = readFileSync(file, "utf8");
    if (!raw) {
        console.log("TESTER: Empty cases file");
        return;
    }

    const cases = JSON.parse(raw);
    if (!Array.isArray(cases) || cases.length === 0) {
        console.log("TESTER: Cases file must contain at least one test case");
        return;
    }

    describe.each(cases)("%#", (testCase) => { // logs the index of the test case
        caseDef(testCase);
    });
}

// basic test definitions
async function test(file) {
    await testDef(file, async (testCase) => {
        it(testCase.name, async () => {
            const steps = {};

            for (const command of testCase.commands) {

		// Look up a user's personal schedule for event fixtures.
		if (command.lookupUser) {
		    const userId = resolveTemplates(command.lookupUser, steps);
		    const user = await User.findById(userId).select("username schedules");

		    expect(user).not.toBeNull();

		    if (command.name) {
		        steps[command.name] = {
		            body: user.toObject(),
		            status: 200
		        };
		    }

		    continue;
		}

		// Insert an event directly into the database for availability tests.
		if (command.insertEvent) {
		    const eventData = resolveTemplates(command.insertEvent, steps);
		    const event = await Event.create(eventData);

		    if (command.name) {
		        steps[command.name] = {
		            body: event.toObject(),
		            status: 201
		        };
		    }

		    continue;
		}

                let req = request(app)[command.method.toLowerCase()](
                    resolveTemplates(command.path, steps),
                );

                if (command.body !== undefined)
                    req = req.send(resolveTemplates(command.body, steps));
                if (command.headers)
                    req = req.set(resolveTemplates(command.headers, steps));
                const res = await req;

                try {
                    expect(res.status).toBe(command.expectedStatus);

                    if (command.expectedBody) {
                        expect(res.body).toMatchObject(
                            resolveTemplates(command.expectedBody, steps)
                        );
                    }
                } catch (error) {
                    console.error(JSON.stringify({
                        command,
                        response: {
                            status: res.status,
                            body: res.body,
                            text: res.text
                        },
                        steps
                    }, null, 2));

                    throw error;
                }

                if (command.name)
                    steps[command.name] = { body: res.body, status: res.status };
            }
        });
    });
}

export { testDef, resolveTemplates };
export default test;
