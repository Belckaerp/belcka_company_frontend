// Show in: an expense category belongs to one section (expense_categories.section on the API).
// Procurement shows in the project's expense list, Vehicles in Vehicles > Expenses; Bookkeeper > Expenses shows every one.
// To add a section, add it here and in otms-node src/expense-category/expense-category-sections.ts.

export type CategorySection = "procurement" | "vehicle";

export const CATEGORY_SECTIONS: { value: CategorySection; label: string; hint: string }[] = [
  { value: "procurement", label: "Procurement", hint: "Shows these expenses in the project's Procurement expenses" },
  { value: "vehicle", label: "Vehicles", hint: "Asks for the car registration and shows these expenses in Vehicles > Expenses" },
];

export const DEFAULT_CATEGORY_SECTION: CategorySection = "procurement";

export const categorySection = (c: { section?: string | null }): CategorySection =>
  CATEGORY_SECTIONS.find((s) => s.value === c.section)?.value ?? DEFAULT_CATEGORY_SECTION;
