// src/services/resource.error.ts
export class ResourceError extends Error {
  constructor(
    public readonly status: number,
    public readonly payload: Record<string, unknown>,
  ) {
    super(typeof payload.message === "string" ? payload.message : "Resource error");
  }
}
