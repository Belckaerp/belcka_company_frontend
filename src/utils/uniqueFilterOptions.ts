import { useRef } from "react";

export type NamedFilterOption = {
  id: number | string;
  name: string;
  title?: string;
  [key: string]: unknown;
};

/**
 * Distinct `{id,name}` options of the values present in `rows`, so a filter only offers what is
 * in the list. `extraKeys` copies more fields onto each option (e.g. `{ trade_name: "trade_name" }`
 * so a user filter can also be searched by trade).
 */
export function uniqueOptionsFromRows<T extends Record<string, any>>(
  rows: T[],
  idKey: keyof T,
  nameKey: keyof T,
  extraKeys?: Record<string, keyof T>,
): NamedFilterOption[] {
  const map = new Map<string, NamedFilterOption>();
  for (const row of rows) {
    const id = row[idKey];
    if (id == null || id === "") continue;
    if (typeof id === "number" && id <= 0) continue;
    const key = String(id);
    if (map.has(key)) continue;
    const name = String(row[nameKey] ?? "").trim() || key;
    const option: NamedFilterOption = { id, name, title: name };
    for (const [to, from] of Object.entries(extraKeys || {})) option[to] = row[from];
    map.set(key, option);
  }
  return [...map.values()].sort((a, b) =>
    a.name.localeCompare(b.name, undefined, { sensitivity: "base" }),
  );
}

export function mergeFilterOptions(
  ...lists: Array<NamedFilterOption[] | undefined | null>
): NamedFilterOption[] {
  const map = new Map<string, NamedFilterOption>();
  for (const list of lists) {
    for (const item of list || []) {
      if (item?.id == null || item.id === "") continue;
      const key = String(item.id);
      if (!map.has(key)) map.set(key, item);
    }
  }
  return [...map.values()].sort((a, b) =>
    String(a.name || "").localeCompare(String(b.name || ""), undefined, {
      sensitivity: "base",
    }),
  );
}

export function tableFilterOptions<T extends Record<string, any>>(
  apiOptions: NamedFilterOption[] | undefined,
  rows: T[],
  idKey: keyof T,
  nameKey: keyof T,
  previous?: NamedFilterOption[] | null,
): NamedFilterOption[] {
  if (Array.isArray(apiOptions)) {
    return mergeFilterOptions(apiOptions);
  }
  return mergeFilterOptions(previous, uniqueOptionsFromRows(rows, idKey, nameKey));
}

/**
 * Keeps filter options built from the visible rows usable while a filter is applied.
 * Without filters the options are exactly `options` (what the rows show); once a filter
 * narrows the rows, the options seen before the filter stay, so another value can still be
 * picked or the choice changed.
 */
export function useVisibleFilterOptions<O = NamedFilterOption>(
  options: O[],
  filtersActive: boolean,
  optionKey: (o: O) => unknown = (o: any) => o?.id ?? o?.value ?? o,
): O[] {
  const unfiltered = useRef<O[]>(options);
  if (!filtersActive) {
    unfiltered.current = options;
    return options;
  }
  const seen = new Set(unfiltered.current.map((o) => String(optionKey(o))));
  return [...unfiltered.current, ...options.filter((o) => !seen.has(String(optionKey(o))))];
}

/** Only the constant options whose value appears in `rows` (e.g. statuses present in the list). */
export function presentOptions<O, T extends Record<string, any>>(
  options: O[],
  rows: T[],
  optionValue: (o: O) => unknown,
  rowValue: (r: T) => unknown,
): O[] {
  const present = new Set(rows.map((r) => String(rowValue(r) ?? "").toLowerCase()));
  return options.filter((o) => present.has(String(optionValue(o) ?? "").toLowerCase()));
}
