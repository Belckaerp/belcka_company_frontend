"use client";
import React from "react";
import { Autocomplete, TextField } from "@mui/material";
import ListFiltersDialog from "@/app/components/common/ListFiltersDialog";
import FilterSelect from "@/app/components/common/FilterSelect";

export const PRODUCT_STATUS_OPTIONS = [
  { value: "5", label: "In Stock" },
  { value: "4", label: "Out of Stock" },
  { value: "2", label: "Minus Stock" },
  { value: "1", label: "Low Stock" },
];

/** Unique { value: name, label: name } options from a list of named items. */
const toNameOptions = (items: any[]) =>
  Array.from(
    new Set((items || []).map((item) => item?.name).filter(Boolean)),
  ).map((name) => ({ value: String(name), label: String(name) }));

export type ProductProjectFilter = {
  id: string;
  name: string;
};

export type ProductFilters = {
  supplier: string;
  category: string;
  projects: ProductProjectFilter[];
  status: string;
};

type ProductFiltersDialogProps = {
  open: boolean;
  onClose: () => void;
  tempFilters: ProductFilters;
  setTempFilters: React.Dispatch<React.SetStateAction<ProductFilters>>;
  suppliers: any[];
  categories: any[];
  projects: any[];
  statusOptions?: { value: string; label: string }[];
  onClear: () => void;
  onApply: () => void;
  normalizeFilterValue: (value?: string | number | null) => string;
  normalizeProjects: (projects?: any[]) => ProductProjectFilter[];
};

const ProductFiltersDialog: React.FC<ProductFiltersDialogProps> = ({
  open,
  onClose,
  tempFilters,
  setTempFilters,
  suppliers,
  categories,
  projects,
  statusOptions = PRODUCT_STATUS_OPTIONS,
  onClear,
  onApply,
  normalizeFilterValue,
  normalizeProjects,
}) => (
  <ListFiltersDialog
    open={open}
    onClose={onClose}
    onClear={onClear}
    onApply={onApply}
  >
    <FilterSelect
      label="Suppliers"
      value={tempFilters.supplier === "All" ? "" : tempFilters.supplier}
      options={toNameOptions(suppliers)}
      onChange={(v) =>
        setTempFilters({
          ...tempFilters,
          supplier: normalizeFilterValue(v),
        })
      }
    />

    <FilterSelect
      label="Category"
      value={tempFilters.category === "All" ? "" : tempFilters.category}
      options={toNameOptions(categories)}
      onChange={(v) =>
        setTempFilters({
          ...tempFilters,
          category: normalizeFilterValue(v),
        })
      }
    />

    <Autocomplete
      multiple
      options={projects || []}
      getOptionLabel={(option) => option.name || ""}
      isOptionEqualToValue={(option, selected) =>
        String(option.id) === String(selected.id)
      }
      value={(tempFilters.projects || []).map(
        (stored) =>
          (projects || []).find(
            (project) => String(project.id) === String(stored.id),
          ) || stored,
      )}
      onChange={(_, newValue) => {
        setTempFilters({
          ...tempFilters,
          projects: normalizeProjects(newValue),
        });
      }}
      renderInput={(params) => <TextField {...params} label="Projects" />}
    />

    <FilterSelect
      label="Status"
      value={tempFilters.status === "All" ? "" : tempFilters.status}
      options={statusOptions}
      onChange={(v) =>
        setTempFilters({
          ...tempFilters,
          status: normalizeFilterValue(v),
        })
      }
    />
  </ListFiltersDialog>
);

export default ProductFiltersDialog;
