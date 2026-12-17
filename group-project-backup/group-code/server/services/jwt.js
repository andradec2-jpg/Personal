import jwt from "jsonwebtoken";
import "dotenv/config";

const SECRET = process.env.JWT_SECRET;
const EXP = process.env.JWT_TOKEN_EXP;
const TOLERANCE = Number(process.env.JWT_CLOCK_TOLERANCE);
const SETTINGS = JSON.parse(process.env.JWT_SETTINGS);

if (typeof SECRET !== "string" || /^[0-9a-f]{64}$/i.test(SECRET) === false) {
    throw new Error("JWT_SECRET must be 64 random hex characters");
}

export function makeToken(user) {
    return jwt.sign({ userId: String(user._id) }, SECRET, {
        ...SETTINGS,
        expiresIn: EXP
    });
}

export function verifyToken(token) {
    const claims = jwt.verify(token, SECRET, {
        ...SETTINGS,
        clockTolerance: TOLERANCE
    });

    if (claims === null
            || typeof claims !== "object"
            || typeof claims.userId !== "string"
            || !/^[0-9a-f]{24}$/i.test(claims.userId) // valid mongo id
            || typeof claims.exp !== "number") {
        throw new Error("Invalid token claims");
    }

    return claims;
}

export function isExpiredErr(error) {
    return error instanceof jwt.TokenExpiredError;
}
