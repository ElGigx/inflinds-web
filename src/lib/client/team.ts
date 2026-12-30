export interface Ability {
  label: string;
  write: boolean;
}

export interface Member {
  abilities: Ability[];
  id: number;
  name: string;
  email: string;
  profile: string;
  role: string;
  invitation: "pending" | "expired" | null;
}

export interface Team {
  members: Member[];
  profiles: { key: string; label: string; abilities: Ability[] }[];
  change: boolean;
  limit: number | null;
  used: number;
  invite: boolean;
  reason: string;
}

const record = (value: unknown): Record<string, unknown> => (value && typeof value === "object" ? (value as Record<string, unknown>) : {});
const words = (value: unknown): string => (typeof value === "string" ? value.trim() : "");
const list = (value: unknown): Record<string, unknown>[] => (Array.isArray(value) ? value.map(record) : []);

const abilities = (value: unknown): Ability[] => list(value).flatMap((row) => (words(row.label) ? [{ label: words(row.label), write: row.write === true }] : []));

export function abilityLine(ability: Ability): string {
  return `${ability.label}: ${ability.write ? "ver y cambiar" : "solo ver"}`;
}

export function readTeam(value: unknown): Team | null {
  const data = record(value);
  if (!Array.isArray(data.members)) return null;
  return {
    members: list(data.members).flatMap((row) =>
      typeof row.id === "number"
        ? [{ abilities: abilities(row.abilities), id: row.id, name: words(row.name) || words(row.email), email: words(row.email), profile: words(row.profile), role: words(row.profile_label), invitation: row.invitation === "pending" || row.invitation === "expired" ? row.invitation : null }]
        : [],
    ),
    profiles: list(data.profiles).flatMap((row) => (words(row.key) && words(row.label) ? [{ key: words(row.key), label: words(row.label), abilities: abilities(row.abilities) }] : [])),
    change: data.can_change === true,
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
