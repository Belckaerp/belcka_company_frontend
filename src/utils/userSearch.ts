// Shared search for users: a user can be found by name, trade name or user code.
// Also the default `filterOptions` of every MUI Autocomplete (see theme/Components.tsx),
// so any dropdown whose options carry `trade_name` is searchable by trade.

const lower = (v: unknown) => (v == null ? "" : String(v).toLowerCase());

/** Extra searchable text of an option/row besides its label: trade name, user code, `searchText`. */
export function userExtraSearchText(item: any): string {
  if (!item || typeof item !== "object") return "";
  const trade = item.trade;
  return [
    item.trade_name,
    typeof trade === "string" ? trade : trade?.name,
    item.user?.trade_name,
    item.user_code,
    item.searchText,
  ]
    .filter((v) => v != null && v !== "")
    .join(" ");
}

/** Name + trade + user code of a user (or a row with `name`/`user_name`). */
export function userSearchText(item: any, label?: string): string {
  const name =
    label ??
    item?.name ??
    item?.user_name ??
    [item?.first_name, item?.last_name].filter(Boolean).join(" ");
  return `${name ?? ""} ${userExtraSearchText(item)}`;
}

/** True when every word of `query` is found in `text`. Empty query matches all. */
export function textMatchesSearch(text: string, query: string | null | undefined): boolean {
  const words = lower(query).trim().split(/\s+/).filter(Boolean);
  if (!words.length) return true;
  const hay = lower(text);
  return hay.includes(lower(query).trim()) || words.every((w) => hay.includes(w));
}

/** True when a user (or user row) matches `query` by name, trade name or user code. */
export function userMatchesSearch(item: any, query: string | null | undefined, label?: string) {
  return textMatchesSearch(userSearchText(item, label), query);
}

/** Autocomplete `filterOptions`: the option label plus its trade name / user code. */
export function userFilterOptions<T>(
  options: T[],
  state: { inputValue: string; getOptionLabel: (option: T) => string },
): T[] {
  if (!state.inputValue?.trim()) return options;
  return options.filter((o) =>
    textMatchesSearch(`${state.getOptionLabel(o) ?? ""} ${userExtraSearchText(o)}`, state.inputValue),
  );
}
