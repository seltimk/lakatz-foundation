export function getJwtAccessSecret() {
    const secret = process.env.JWT_ACCESS_SECRET;
    if (!secret || secret.length < 32) {
        throw new Error("JWT_ACCESS_SECRET must be configured with at least 32 characters");
    }
    return secret;
}

export function getTokenTtlSeconds(name, fallback) {
    const value = process.env[name] || fallback;
    const match = /^(\d+)(s|m|h|d)$/.exec(value);
    if (!match || Number(match[1]) < 1) {
        throw new Error(`${name} must be a positive duration such as 15m or 30d`);
    }
    const units = { s: 1, m: 60, h: 3600, d: 86400 };
    return Number(match[1]) * units[match[2]];
}
