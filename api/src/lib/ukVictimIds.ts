import { Victim } from "../models/victim.model.js";

export async function getUkVictimIds(): Promise<string[]> {
  const ids = await Victim.distinct("sourceId", {
    country: "GB",
    sourceId: { $type: "string" },
  });
  return ids.filter((id): id is string => typeof id === "string");
}
