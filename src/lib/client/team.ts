export interface Member {
  id: number;
  name: string;
  email: string;
  profile: string;
  role: string;
  invitation: "pending" | "expired" | null;
}

export interface Team {
  members: Member[];
  profiles: { key: string; label: string }[];
  limit: number | null;
  used: number;
  invite: boolean;
  reason: string;
}

const record = (value: unknown): Record<string, unknown> => (value && typeof value === "object" ? (value as Record<string, unknown>) : {});
const words = (value: unknown): string => (typeof value === "string" ? value.trim() : "");
const list = (value: unknown): Record<string, unknown>[] => (Array.isArray(value) ? value.map(record) : []);

export function readTeam(value: unknown): Team | null {
  const data = record(value);
  if (!Array.isArray(data.members)) return null;
  return {
    members: list(data.members).flatMap((row) =>
      typeof row.id === "number"
        ? [{ id: row.id, name: words(row.name) || words(row.email), email: words(row.email), profile: words(row.profile), role: words(row.profile_label), invitation: row.invitation === "pending" || row.invitation === "expired" ? row.invitation : null }]
        : [],
    ),
    profiles: list(data.profiles).flatMap((row) => (words(row.key) && words(row.label) ? [{ key: words(row.key), label: words(row.label) }] : [])),
    limit: typeof data.limit === "number" ? data.limit : null,
    used: typeof data.used === "number" ? data.used : 0,
    invite: record(data.can).invite === true,
    reason: words(data.reason),
  };
}

export function invitationText(state: Member["invitation"]): string {
  if (state === "expired") return "La invitación venció";
  return state === "pending" ? "Invitación enviada" : "";
}
