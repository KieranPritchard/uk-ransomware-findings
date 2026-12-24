import { createHash } from "node:crypto";

export async function isBreached(password: string) {
    const hash = createHash("sha1").update(password).digest("hex").toUpperCase();
    try {
        const res = await fetch(`https://api.pwnedpasswords.com/range/${hash.slice(0, 5)}`,
        { signal: AbortSignal.timeout(3000) });
        return (await res.text()).includes(hash.slice(5));
    } catch {
        return false; // allows the reset if the service is down
    }
}