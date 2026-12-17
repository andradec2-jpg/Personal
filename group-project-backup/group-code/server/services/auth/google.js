// TODO: imports
import "dotenv/config";

const EMAIL_REGEX = RegExp(process.env.EMAIL_REGEX);

// --- FUNCTIONS ---

// expects (email, password) credential pairs
export async function auth(actual, input) {
    // TODO: persist session thru credential change until email changed
    return null;
    // TODO
}

// creates JS 'credentials' for mongo 'User'
export function make(email, password) {
    return null;
    // TODO
}

// checks valid syntax
export function valid(email, password) {
    return null;
    // TODO
}
