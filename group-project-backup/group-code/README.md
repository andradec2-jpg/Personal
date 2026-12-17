# cps490-26f-team28-code

| Name | Username |
|---|---|
| Meadow Motz | MeadowMotz |
| Markala Allen-Badgett | allenbadgett| 
| Caitlyn Andrade | andradec2-jpg |

## Setup

- Ensure you have SSH set up 
    - Create priv/pub keys on your machine (look up command)
    - Save public key in Github SSH settings
- Clone into group repo
	+ Copy SSH URI from group repo's Github
	+ `git clone -o "group" -- ssh-uri`
- Test connection with init commit
	+ Add your name and username to README.md table
	+ `git add README.md`
	+ `git commit -m "YOURNAME init"`
	+ `git push group main`

## Instructions

### Setup .env

1. Create `.env` and copy [`.env.example`](./.env.example) into it
2. Run `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`
3. Copy the output from step 2, and paste it into JWT_SECRET in `.env`
4. Change any other configurable variables as desired

### Run test scripts

1. Do a precursory `npm install` at the project root
2. Run `npm run dev:test` at the project root 

### Add test scripts

Where "NAME" is the name of your test script or your tested feature...

1. Create a `NAME.cases.json` file whose syntax is compatible with [run-test.js](./tst/run-test.js) *(AI is good at getting most of your test cases with good syntax if you prompt it right)*
2. Create a `NAME.test.js` file, and either use the default "test" import or define custom test cases with both the "test" and "testDef" imports (see [run-test](./tst/run-test.js)'s definition of "test")
3. Check that your test script is visible to Vitest by running the `npm run dev:test` tester and looking for your `.test.js` script in the found test files.
4. Start debugging! Keep running the test and using log statements to find those darn bugs!
