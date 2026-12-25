import { terms, words } from "./text";
import type { IndexEntry } from "./types";

type Field = [keyof Pick<IndexEntry, "title" | "keys" | "summary" | "answer">, number];

const FIELDS: Field[] = [
  ["title", 8],
  ["keys", 5],
  ["summary", 3],
  ["answer", 1],
];

function matches(word: string, term: string): number {
  if (word === term) return 1;
  if (term.length >= 3 && word.startsWith(term)) return 0.7;
  if (term.length >= 6 && word.length >= 6 && word.slice(0, 5) === term.slice(0, 5)) return 0.5;
  return 0;
}

export function createSearch(entries: IndexEntry[]) {
  const prepared = entries.map((entry) => ({
    entry,
    fields: FIELDS.map(([name, weight]) => ({ list: words(entry[name] ?? ""), weight })),
  }));
  const byId = new Map(entries.map((entry) => [entry.id, entry]));

  return {
    find(query: string, limit = 12): IndexEntry[] {
      const wanted = terms(query);
      if (!wanted.length) return [];
      const needed = Math.ceil(wanted.length * 0.6);
      const scored: { entry: IndexEntry; score: number; order: number }[] = [];
      prepared.forEach((item, order) => {
        let score = 0;
        let found = 0;
        for (const term of wanted) {
          let best = 0;
          for (const field of item.fields) {
            for (const word of field.list) best = Math.max(best, matches(word, term) * field.weight);
          }
          if (best > 0) found += 1;
          score += best;
        }
        if (found >= needed) scored.push({ entry: item.entry, score: score * (found / wanted.length), order });
      });
      return scored
        .sort((a, b) => b.score - a.score || a.order - b.order)
        .slice(0, limit)
        .map((item) => item.entry);
    },
    related(entry: IndexEntry, results: IndexEntry[], limit = 3): IndexEntry[] {
      const linked = (entry.related ?? []).map((id) => byId.get(id)).filter((item): item is IndexEntry => !!item);
      const pool = [...linked, ...results];
      return pool.filter((item, index) => item.id !== entry.id && pool.indexOf(item) === index).slice(0, limit);
    },
  };
}
