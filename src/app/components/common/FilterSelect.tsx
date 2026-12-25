"use client";
import React from "react";
import { Autocomplete, Checkbox, SxProps, TextField, Theme } from "@mui/material";

export type FilterSelectOption = {
  value: string | number;
  label: string;
  /** Extra text the search also matches (e.g. a user's trade name). */
  searchText?: string;
};

type FilterSelectProps = {
  label: string;
  options: FilterSelectOption[];
  /** Current value; "", null or undefined means nothing chosen ("All"). */
  value: string | number | null | undefined;
  /** Gets the chosen option's value, or `emptyValue` when cleared. */
  onChange: (value: any) => void;
  /** Value to send when the field is cleared. Default "". */
  emptyValue?: any;
  /** Text shown when nothing is chosen. Default "All". */
  placeholder?: string;
  disabled?: boolean;
  sx?: SxProps<Theme>;
};

/**
 * Searchable dropdown for filter popups. Type to search; the x clears it
 * back to "All". Use it instead of <TextField select> in filters so every
 * filter list can be searched.
 */
const FilterSelect = ({
  label,
  options,
  value,
  onChange,
  emptyValue = "",
  placeholder = "All",
  disabled,
  sx,
}: FilterSelectProps) => {
  // Same value twice (e.g. two suppliers with one name) would show twice
  // and repeat a React key: keep the first.
  const uniqueOptions = React.useMemo(() => {
    const seen = new Set<string>();
    return options.filter((o) => {
      const k = String(o.value);
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  }, [options]);

  const isEmpty = value === "" || value === null || value === undefined;
  const selected: FilterSelectOption | null = isEmpty
    ? null
    : (uniqueOptions.find((o) => String(o.value) === String(value)) ?? {
        value: value as string | number,
        label: String(value),
      });

  return (
    <Autocomplete
      size="small"
      fullWidth
      disabled={disabled}
      options={uniqueOptions}
      value={selected}
      onChange={(_, option) => onChange(option ? option.value : emptyValue)}
      getOptionLabel={(option) => option.label ?? ""}
      isOptionEqualToValue={(option, v) => String(option.value) === String(v.value)}
      renderOption={(props, option) => {
        const { key: _key, ...rest } = props as React.HTMLAttributes<HTMLLIElement> & {
          key?: React.Key;
        };
        return (
          <li key={String(option.value)} {...rest}>
            {option.label}
          </li>
        );
      }}
      noOptionsText="No matches"
      sx={sx}
      renderInput={(params) => (
        <TextField
          {...params}
          label={label}
          placeholder={selected ? undefined : placeholder}
          InputLabelProps={{ ...params.InputLabelProps, shrink: true }}
        />
      )}
    />
  );
};

export default FilterSelect;

type FilterMultiSelectProps = {
  label: string;
  options: FilterSelectOption[];
  /** Chosen values; an empty array means "All". */
  value: (string | number)[];
  onChange: (values: any[]) => void;
  placeholder?: string;
  disabled?: boolean;
  sx?: SxProps<Theme>;
};

/** Searchable pick-many dropdown for filter popups (chips for the chosen ones). */
export const FilterMultiSelect = ({
  label,
  options,
  value,
  onChange,
  placeholder = "All",
  disabled,
  sx,
}: FilterMultiSelectProps) => {
  const uniqueOptions = React.useMemo(() => {
    const seen = new Set<string>();
    return options.filter((o) => {
      const k = String(o.value);
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  }, [options]);

  const selected = (value || []).map(
    (v) =>
      uniqueOptions.find((o) => String(o.value) === String(v)) ?? {
        value: v,
        label: String(v),
      },
  );

  return (
    <Autocomplete
      multiple
      size="small"
      fullWidth
      disableCloseOnSelect
      limitTags={3}
      disabled={disabled}
      options={uniqueOptions}
      value={selected}
      onChange={(_, chosen) => onChange(chosen.map((o) => o.value))}
      getOptionLabel={(option) => option.label ?? ""}
      isOptionEqualToValue={(option, v) => String(option.value) === String(v.value)}
      renderOption={(props, option, { selected: isSelected }) => {
        const { key: _key, ...rest } = props as React.HTMLAttributes<HTMLLIElement> & {
          key?: React.Key;
        };
        return (
          <li key={String(option.value)} {...rest}>
            <Checkbox size="small" checked={isSelected} sx={{ p: 0.5, mr: 0.5 }} />
            {option.label}
          </li>
        );
      }}
      noOptionsText="No matches"
      sx={sx}
      renderInput={(params) => (
        <TextField
          {...params}
          label={label}
          placeholder={selected.length ? undefined : placeholder}
          InputLabelProps={{ ...params.InputLabelProps, shrink: true }}
        />
      )}
    />
  );
};
