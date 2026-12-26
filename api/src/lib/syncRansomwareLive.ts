import { z } from "zod";
import { InfostealerFamily } from "../models/family.model.js";
import { InfostealerSnapshot } from "../models/snapshot.model.js";
import { Group } from "../models/group.model.js";
import { Sector } from "../models/sector.model.js";
import { CURRENT_VICTIM_SCHEMA_VERSION, Victim, type IVictim } from "../models/victim.model.js";

const REQUEST_TIMEOUT_MS = 60_000;

const infostealerSchema = z.object({
  update: z.string().nullable().optional(),
  employees: z.coerce.number().int().nonnegative().nullable().optional(),
  users: z.coerce.number().int().nonnegative().nullable().optional(),
  thirdparties: z.coerce.number().int().nonnegative().nullable().optional(),
  employees_url: z.coerce.number().int().nonnegative().nullable().optional(),
  users_url: z.coerce.number().int().nonnegative().nullable().optional(),
  last_employee_compromised: z.string().nullable().optional(),
  last_user_compromised: z.string().nullable().optional(),
  infostealer_stats: z.record(z.string(), z.coerce.number().nonnegative()).nullable().optional(),
}).passthrough();

const sourceVictimSchema = z.object({
  id: z.string().optional(),
  victim: z.string().trim().min(1),
  group: z.string().trim().min(1),
  attackdate: z.string().nullable().optional(),
  discovered: z.string().nullable().optional(),
  country: z.string().nullable().optional(),
  activity: z.string().nullable().optional(),
  website: z.string().nullable().optional(),
  screenshot: z.string().nullable().optional(),
  press: z.unknown().optional(),
  permalink: z.string().nullable().optional(),
  infostealer: z.union([infostealerSchema, z.string(), z.null()]).optional(),
}).passthrough();

// Only the outer shape is checked here; each record is validated on its own.
const responseSchema = z.union([
  z.array(z.unknown()),
  z.object({ victims: z.array(z.unknown()) }),
]);

type SourceVictim = z.infer<typeof sourceVictimSchema>;
type ImportedSnapshot = {
  victimId: string;
  sourceUpdatedAt: Date;
  employees: number;
  users: number;
  thirdparties: number;
  employeesUrl: number;
  usersUrl: number;
  lastEmployeeCompromised: Date | null;
  lastUserCompromised: Date | null;
  stealerStats: Record<string, number>;
};

const nonEmpty = (value: string | null | undefined): string | undefined => {
  const trimmed = value?.trim();
  return trimmed || undefined;
};

function parseDate(value: string | null | undefined, field: string, victim: string): Date | undefined {
  if (!value) return undefined;

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    console.warn(`Invalid ${field} date for ransomware.live victim "${victim}": ${value}`);
    return undefined;
  }
  return date;
}

function normalizeCountry(value: string | null | undefined): string | undefined {
  const country = nonEmpty(value)?.toUpperCase();
  if (country === "UK" || country === "UNITED KINGDOM") return "GB";
  return country;
}

function getSourceId(source: SourceVictim): string {
  return source.id ?? Buffer.from(`${source.victim}@${source.group}`).toString("base64");
}

function parseRecords(records: unknown[]): SourceVictim[] {
  const valid: SourceVictim[] = [];

  records.forEach((record, index) => {
    const result = sourceVictimSchema.safeParse(record);
    if (result.success) {
      valid.push(result.data);
    } else {
      console.warn(`Skipped invalid ransomware.live record ${index}: ${result.error.message}`);
    }
  });

  // Every record failing suggests the API format has changed.
  if (records.length > 0 && valid.length === 0) {
    throw new Error("Unexpected ransomware.live response: no valid victim records");
  }

  return valid;
}

function toVictimDocument(source: SourceVictim): IVictim {
  const document: IVictim = {
    schemaVersion: CURRENT_VICTIM_SCHEMA_VERSION,
    sourceId: getSourceId(source),
    name: source.victim,
    group: source.group,
  };

  const website = nonEmpty(source.website);
  const sector = nonEmpty(source.activity);
  const country = normalizeCountry(source.country);
  const screenshot = nonEmpty(source.screenshot);
  const permalink = nonEmpty(source.permalink);
  const discoveredAt = parseDate(source.discovered, "discovered", source.victim);
  const attackDate = parseDate(source.attackdate, "attack", source.victim);

  if (website) document.website = website;
  if (sector) document.sector = sector;
  if (country) document.country = country;
  if (screenshot) document.screenshot = screenshot;
  if (permalink) document.permalink = permalink;
  if (discoveredAt) document.discoveredAt = discoveredAt;
  if (attackDate) document.attackDate = attackDate;
  if (source.press !== undefined) document.press = source.press;

  return document;
}

function toInfostealerSnapshot(source: SourceVictim): ImportedSnapshot | undefined {
  const data = source.infostealer;
  if (!data || typeof data !== "object") return undefined;

  const sourceUpdatedAt = parseDate(data.update, "infostealer update", source.victim);
  if (!sourceUpdatedAt) return undefined;

  return {
    victimId: getSourceId(source),
    sourceUpdatedAt,
    employees: data.employees ?? 0,
    users: data.users ?? 0,
    thirdparties: data.thirdparties ?? 0,
    employeesUrl: data.employees_url ?? 0,
    usersUrl: data.users_url ?? 0,
    lastEmployeeCompromised: parseDate(
      data.last_employee_compromised,
      "last employee compromised",
      source.victim,
    ) ?? null,
    lastUserCompromised: parseDate(
      data.last_user_compromised,
      "last user compromised",
      source.victim,
    ) ?? null,
    stealerStats: data.infostealer_stats ?? {},
  };
}

function snapshotKey(victimId: string, sourceUpdatedAt: Date): string {
  return `${victimId}:${sourceUpdatedAt.toISOString()}`;
}

function uniqueNames(values: Array<string | null | undefined>): string[] {
  const names = new Map<string, string>();
  for (const value of values) {
    const name = nonEmpty(value);
    if (name) names.set(name.toLowerCase(), name);
  }
  return [...names.values()];
}

async function fetchVictims(): Promise<SourceVictim[]> {
  const apiKey = process.env.RANSOMWARE_LIVE_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("RANSOMWARE_LIVE_API_KEY must be configured to use the ransomware.live API");
  }

  const baseUrl = (
    process.env.RANSOMWARE_LIVE_API_URL ?? "https://api-pro.ransomware.live"
  ).replace(/\/+$/, "");
  const url = new URL(`${baseUrl}/victims/`);
  url.searchParams.set("country", "GB");

  const response = await fetch(url, {
    headers: {
      Accept: "application/json",
      "X-API-KEY": apiKey,
    },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });

  if (!response.ok) {
    throw new Error(`ransomware.live API returned HTTP ${response.status}`);
  }

  const parsed = responseSchema.safeParse(await response.json());
  if (!parsed.success) {
    throw new Error(`Unexpected ransomware.live response: ${parsed.error.message}`);
  }

  const records = Array.isArray(parsed.data) ? parsed.data : parsed.data.victims;
  const validVictims = parseRecords(records);
  const ukVictims = validVictims.filter((victim) => normalizeCountry(victim.country) === "GB");

  if (ukVictims.length !== validVictims.length) {
    console.warn(
      `Ignored ${validVictims.length - ukVictims.length} ransomware.live records without a UK country code`,
    );
  }

  return ukVictims;
}

/** Saves snapshots and their family counts. Returns the number of family records written. */
async function saveSnapshots(snapshots: ImportedSnapshot[]): Promise<number> {
  if (snapshots.length === 0) return 0;

  await InfostealerSnapshot.bulkWrite(
    snapshots.map((snapshot) => ({
      updateOne: {
        filter: {
          victimId: snapshot.victimId,
          sourceUpdatedAt: snapshot.sourceUpdatedAt,
        },
        update: { $set: snapshot },
        upsert: true,
      },
    })),
  );

  const storedSnapshots = await InfostealerSnapshot.find({
    $or: snapshots.map(({ victimId, sourceUpdatedAt }) => ({ victimId, sourceUpdatedAt })),
  }).select("_id victimId sourceUpdatedAt").lean();
  const snapshotIds = new Map(
    storedSnapshots.map((snapshot) => [
      snapshotKey(snapshot.victimId, snapshot.sourceUpdatedAt),
      snapshot._id,
    ]),
  );

  const familyOperations = [];
  let familyRecords = 0;

  for (const snapshot of snapshots) {
    const snapshotId = snapshotIds.get(snapshotKey(snapshot.victimId, snapshot.sourceUpdatedAt));
    if (!snapshotId) {
      throw new Error(`Could not resolve stored snapshot for victim ${snapshot.victimId}`);
    }

    const families = Object.entries(snapshot.stealerStats).filter(([, count]) => count > 0);
    familyOperations.push({
      deleteMany: {
        filter: {
          snapshotId,
          family: { $nin: families.map(([family]) => family) },
        },
      },
    });

    for (const [family, count] of families) {
      familyOperations.push({
        updateOne: {
          filter: { snapshotId, family },
          update: {
            $set: {
              snapshotId,
              victimId: snapshot.victimId,
              family,
              count,
              sourceUpdatedAt: snapshot.sourceUpdatedAt,
            },
          },
          upsert: true,
        },
      });
      familyRecords += 1;
    }
  }

  await InfostealerFamily.bulkWrite(familyOperations);

  if (familyRecords === 0) {
    console.warn("Imported infostealer snapshots contained no positive family counts");
  }

  return familyRecords;
}

async function saveNames(groups: string[], sectors: string[]): Promise<void> {
  if (groups.length > 0) {
    await Group.bulkWrite(
      groups.map((name) => ({
        updateOne: {
          filter: { name },
          update: { $setOnInsert: { name } },
          upsert: true,
        },
      })),
    );
  }

  if (sectors.length > 0) {
    await Sector.bulkWrite(
      sectors.map((name) => ({
        updateOne: {
          filter: { name },
          update: { $setOnInsert: { name } },
          upsert: true,
        },
      })),
    );
  }
}

/** Removes non-UK data, then any groups and sectors no stored victim uses. */
async function cleanUp() {
  await Victim.updateMany(
    {
      sourceId: { $exists: true },
      country: { $in: ["UK", "uk", "United Kingdom", "united kingdom", "gb"] },
    },
    { $set: { country: "GB" } },
  );

  const nonUkVictimIds = await Victim.distinct("sourceId", {
    sourceId: { $exists: true },
    country: { $ne: "GB" },
  });

  let deletedSnapshots = 0;
  let deletedFamilyRecords = 0;
  if (nonUkVictimIds.length > 0) {
    const [familiesResult, snapshotsResult] = await Promise.all([
      InfostealerFamily.deleteMany({ victimId: { $in: nonUkVictimIds } }),
      InfostealerSnapshot.deleteMany({ victimId: { $in: nonUkVictimIds } }),
    ]);
    deletedFamilyRecords = familiesResult.deletedCount;
    deletedSnapshots = snapshotsResult.deletedCount;
  }

  const victimsResult = await Victim.deleteMany({
    sourceId: { $exists: true },
    country: { $ne: "GB" },
  });

  const [storedGroups, storedSectors] = await Promise.all([
    Victim.distinct("group"),
    Victim.distinct("sector"),
  ]);
  const [groupsResult, sectorsResult] = await Promise.all([
    Group.deleteMany({ name: { $nin: storedGroups } }),
    Sector.deleteMany({ name: { $nin: storedSectors } }),
  ]);

  return {
    deletedNonUk: victimsResult.deletedCount,
    deletedSnapshots,
    deletedFamilyRecords,
    deletedGroups: groupsResult.deletedCount,
    deletedSectors: sectorsResult.deletedCount,
  };
}

export async function syncRansomwareLiveData(): Promise<{
  victims: number;
  groups: number;
  sectors: number;
  snapshots: number;
  familyRecords: number;
  deletedNonUk: number;
  deletedSnapshots: number;
  deletedFamilyRecords: number;
  deletedGroups: number;
  deletedSectors: number;
}> {
  const sourceVictims = await fetchVictims();

  const victims = sourceVictims.map(toVictimDocument);
  const groups = uniqueNames(sourceVictims.map((victim) => victim.group));
  const sectors = uniqueNames(sourceVictims.map((victim) => victim.activity));
  const snapshots = sourceVictims
    .map(toInfostealerSnapshot)
    .filter((snapshot): snapshot is ImportedSnapshot => snapshot !== undefined);

  if (victims.length > 0) {
    await Victim.bulkWrite(
      victims.map((victim) => ({
        updateOne: {
          filter: { sourceId: victim.sourceId },
          update: { $set: victim },
          upsert: true,
        },
      })),
    );
  }

  const familyRecords = await saveSnapshots(snapshots);
  await saveNames(groups, sectors);
  const deleted = await cleanUp();

  return {
    victims: victims.length,
    groups: groups.length,
    sectors: sectors.length,
    snapshots: snapshots.length,
    familyRecords,
    ...deleted,
  };
}