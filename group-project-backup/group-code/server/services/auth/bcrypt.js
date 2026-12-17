import bcrypt from "bcrypt";
import "dotenv/config";

const BSALTS = Number(process.env.BCRYPT_SALT_ROUNDS);
const PASS_MIN = Number(process.env.PASSWORD_CHAR_MIN);
const EMAIL_REGEX = RegExp(process.env.EMAIL_REGEX);

const BYTE_MAX = 72;

// --- FUNCTIONS ---

export function validEmail(email) {
    return (
        typeof email === "string" &&
        EMAIL_REGEX.test(email.trim())
    );
}

export function validPassword(password) {
    return (
        typeof password === "string" &&
        password.length >= PASS_MIN &&
        Buffer.byteLength(password.trim(), "utf8") <= BYTE_MAX
    );
}

// checks valid syntax
export function valid(email, password) {
    return validEmail(email) && validPassword(password);
}

// creates JS 'credentials' for mongo 'User'
export async function make(email, password) {
    return {
        password: await bcrypt.hash(password.trim(), BSALTS),
        email: email.trim().toLowerCase()
    };
}

// expects (email, password) credential pairs
export async function auth(actual, input) {
    return (
        actual.email===input.email.trim().toLowerCase() &&
        await bcrypt.compare(input.password.trim(), actual.password)
    );
}
