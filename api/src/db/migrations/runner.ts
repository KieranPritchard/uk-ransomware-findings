import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import mongoose, { type Connection } from "mongoose";

export interface MigrationModule {
  id: string;
  version: number;
  description?: string;
  up: (conn: Connection) => Promise<void>;
  down?: (conn: Connection) => Promise<void>;
}

interface LedgerDoc {
  _id: string;
  version: number;
  checksum: string;
  appliedAt: Date;
}

interface LockDoc {
  _id: "migration_lock";
  lockedAt: Date;
  owner: string;
}

const MIGRATIONS_DIR = __dirname;
const LOCK_TTL_MS = 15 * 60 * 1000;

function fileChecksum(filePath: string): string {
  const content = fs.readFileSync(filePath, "utf8");
  return crypto.createHash("sha256").update(content).digest("hex");
}

async function loadMigrations(): Promise<Array<{ file: string; checksum: string; mod: MigrationModule }>> {
    const files = fs
        .readdirSync(MIGRATIONS_DIR)
        .filter((f) => /^\d{3}-.*\.(ts|mts|js|mjs)$/.test(f) && !f.endsWith(".d.ts"))
        .sort();

    const loaded = [];
    for (const file of files) {
        const fullPath = path.join(MIGRATIONS_DIR, file);
        const mod = (await import(fullPath)) as MigrationModule;
        if (typeof mod.up !== "function" || typeof mod.id !== "string") {
        throw new Error(`Invalid migration file: ${file}`);
        }
        loaded.push({ file, checksum: fileChecksum(fullPath), mod });
    }
    return loaded;
    }

    async function acquireLock(conn: Connection, owner: string): Promise<void> {
    const locks = conn.collection<LockDoc>("_migration_locks");
    const staleBefore = new Date(Date.now() - LOCK_TTL_MS);

    // Clear expired lock from a crashed process
    await locks.deleteOne({ _id: "migration_lock", lockedAt: { $lt: staleBefore } });

    try {
        await locks.insertOne({ _id: "migration_lock", lockedAt: new Date(), owner });
    } catch {
        throw new Error("Another migration process holds _migration_locks.");
    }
    }

    async function releaseLock(conn: Connection, owner: string): Promise<void> {
    await conn.collection<LockDoc>("_migration_locks").deleteOne({ _id: "migration_lock", owner });
    }

    export async function runMigrations(direction: "up" | "down" = "up", targetId?: string) {
    const uri = process.env.MONGODB_URI;
    if (!uri) throw new Error("MONGODB_URI is required");

    await mongoose.connect(uri);
    const conn = mongoose.connection;
    const owner = `${process.pid}-${Date.now()}`;

    await acquireLock(conn, owner);
    try {
        const ledger = conn.collection<LedgerDoc>("_migrations");
        const appliedRows = await ledger.find({}).toArray();
        const appliedMap = new Map(appliedRows.map((r) => [r._id, r]));

        const migrations = await loadMigrations();

        if (direction === "up") {
        for (const { checksum, mod } of migrations) {
            const existing = appliedMap.get(mod.id);
            if (existing) {
            if (existing.checksum !== checksum) {
                throw new Error(`Checksum mismatch on already-applied migration: ${mod.id}`);
            }
            continue;
            }

            console.log(`Applying ${mod.id}...`);
            await mod.up(conn);
            await ledger.insertOne({
            _id: mod.id,
            version: mod.version,
            checksum,
            appliedAt: new Date(),
            });
            console.log(`Applied ${mod.id}`);
            if (targetId && mod.id === targetId) break;
        }
        } else {
        const toRollback = targetId
            ? migrations.filter((m) => m.mod.id === targetId)
            : [...migrations].reverse().filter((m) => appliedMap.has(m.mod.id)).slice(0, 1);

        for (const { mod } of toRollback) {
            if (!mod.down) throw new Error(`Migration ${mod.id} has no down() handler`);
            console.log(`Reverting ${mod.id}...`);
            await mod.down(conn);
            await ledger.deleteOne({ _id: mod.id });
            console.log(`Reverted ${mod.id}`);
        }
        }
    } finally {
        await releaseLock(conn, owner);
        await mongoose.disconnect();
    }
}

if (require.main === module) {
    const [, , direction = "up", targetId] = process.argv;
    runMigrations(direction === "down" ? "down" : "up", targetId).catch((err) => {
        console.error(err);
        process.exit(1);
    });
}
