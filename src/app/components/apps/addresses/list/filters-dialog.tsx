"use client";
import React from "react";
import ListFiltersDialog from "@/app/components/common/ListFiltersDialog";
import FilterSelect from "@/app/components/common/FilterSelect";

export const CASE_OPTIONS = [
  { value: "with_cases", label: "With Cases" },
  { value: "without_cases", label: "Without Cases" },
];

export type AddressListFilters = {
  status: string;
  has_cases: string;
};

type AddressFiltersDialogProps = {
  open: boolean;
  onClose: () => void;
  tempFilters: AddressListFilters;
  setTempFilters: React.Dispatch<React.SetStateAction<AddressListFilters>>;
  statusOptions: string[];
  caseOptions?: { value: string; label: string }[];
  onClear: () => void;
  onApply: () => void;
};

const AddressFiltersDialog: React.FC<AddressFiltersDialogProps> = ({
  open,
  onClose,
  tempFilters,
  setTempFilters,
  statusOptions,
  caseOptions = CASE_OPTIONS,
  onClear,
  onApply,
}) => (
  <ListFiltersDialog
    open={open}
    onClose={onClose}
    onClear={onClear}
    onApply={onApply}
  >
    <FilterSelect
      label="Status"
      value={tempFilters.status}
      options={Array.from(new Set(statusOptions)).map((statusItem) => ({
        value: statusItem,
        label: statusItem,
      }))}
      onChange={(v) => setTempFilters({ ...tempFilters, status: v })}
    />
    <FilterSelect
      label="Case"
      value={tempFilters.has_cases}
      options={caseOptions}
      onChange={(v) =>
        setTempFilters({
          ...tempFilters,
          has_cases: v,
        })
      }
    />
  </ListFiltersDialog>
);

export default AddressFiltersDialog;
