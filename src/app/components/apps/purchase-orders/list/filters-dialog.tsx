"use client";
import React from "react";
import ListFiltersDialog from "@/app/components/common/ListFiltersDialog";
import FilterSelect from "@/app/components/common/FilterSelect";

export const PURCHASE_ORDER_STATUS_OPTIONS = [
  { value: "1", label: "Partially Delivered" },
  { value: "2", label: "Upcoming" },
  { value: "3", label: "Processing" },
  { value: "4", label: "Cancelled" },
  { value: "5", label: "On stock" },
];

export type PurchaseOrderFilters = {
  status: string;
};

type PurchaseOrderFiltersDialogProps = {
  open: boolean;
  onClose: () => void;
  tempFilters: PurchaseOrderFilters;
  setTempFilters: React.Dispatch<React.SetStateAction<PurchaseOrderFilters>>;
  normalizeStatus: (value?: string | number | null) => string;
  statusOptions?: { value: string; label: string }[];
  onClear: () => void;
  onApply: () => void;
};

const PurchaseOrderFiltersDialog: React.FC<PurchaseOrderFiltersDialogProps> = ({
  open,
  onClose,
  tempFilters,
  setTempFilters,
  normalizeStatus,
  statusOptions = PURCHASE_ORDER_STATUS_OPTIONS,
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
      value={tempFilters.status === "all" ? "" : tempFilters.status}
      options={statusOptions}
      emptyValue="all"
      onChange={(v) =>
        setTempFilters({
          ...tempFilters,
          status: normalizeStatus(v),
        })
      }
    />
  </ListFiltersDialog>
);

export default PurchaseOrderFiltersDialog;
