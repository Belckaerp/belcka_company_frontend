"use client";

import React, { useEffect, useState } from "react";
import { Box, Button, CircularProgress, Stack, TextField, Typography } from "@mui/material";
import toast from "react-hot-toast";
import dayjs from "dayjs";
import customParseFormat from "dayjs/plugin/customParseFormat";
import api from "@/utils/axios";
import { ModalField, ModalShell, modalPrimaryBtnSx, modalTextBtnSx } from "@/app/components/apps/surveys/shared/FormModal";

dayjs.extend(customParseFormat);

// Add / edit a holiday in the client's centred modal: Title, Start date and End date (the date inputs of the new UI),
// with the total days shown. Same APIs as the old dialogs: holiday/get?history_id= to load, holiday/add and
// holiday/edit (POST) with { id?, title, start_date, end_date } as DD/MM/YYYY.

/** "DD/MM/YYYY" or an ISO date → dayjs (invalid when empty). */
export const parseHolidayDate = (value?: string | null) => {
  if (!value) return dayjs("");
  const dmy = dayjs(value, "DD/MM/YYYY", true);
  return dmy.isValid() ? dmy : dayjs(String(value).split("T")[0]);
};

/** As the list shows it: DD/MM/YYYY, or "-". */
export const formatHolidayDate = (value?: string | null) => {
  const d = parseHolidayDate(value);
  return d.isValid() ? d.format("DD/MM/YYYY") : "-";
};

type Props = {
  open: boolean;
  /** null: add a new holiday */
  holidayId: number | null;
  companyId?: number | string | null;
  onClose: () => void;
  onSaved: () => void;
};

const toInput = (value?: string | null) => {
  const d = parseHolidayDate(value);
  return d.isValid() ? d.format("YYYY-MM-DD") : "";
};

const HolidayForm: React.FC<Props> = ({ open, holidayId, companyId, onClose, onSaved }) => {
  const isEdit = !!holidayId;
  const [title, setTitle] = useState("");
  const [start, setStart] = useState(""); // YYYY-MM-DD (date input)
  const [end, setEnd] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [triedSave, setTriedSave] = useState(false);

  useEffect(() => {
    if (!open) return;
    setTriedSave(false);
    setTitle("");
    setStart("");
    setEnd("");
    if (!holidayId || !companyId) return;
    let cancelled = false;
    setLoading(true);
    api
      .get(`holiday/get?company_id=${companyId}&history_id=${holidayId}`)
      .then((res) => {
        const row = res.data?.info?.[0];
        if (cancelled || !row) return;
        setTitle(row.title ?? "");
        setStart(toInput(row.start_date));
        setEnd(toInput(row.end_date));
      })
      .catch((err) => console.error("Failed to fetch holiday", err))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [open, holidayId, companyId]);

  const startD = dayjs(start, "YYYY-MM-DD", true);
  const endD = dayjs(end, "YYYY-MM-DD", true);
  const endBeforeStart = startD.isValid() && endD.isValid() && endD.isBefore(startD, "day");
  const totalDays = startD.isValid() && endD.isValid() && !endBeforeStart ? endD.diff(startD, "day") + 1 : null;

  const errors = {
    title: triedSave && !title.trim() ? "Enter a title" : undefined,
    start: triedSave && !startD.isValid() ? "Select a start date" : undefined,
    end: endBeforeStart ? "End date is before the start date" : triedSave && !endD.isValid() ? "Select an end date" : undefined,
  };

  const save = async () => {
    setTriedSave(true);
    if (!title.trim() || !startD.isValid() || !endD.isValid() || endBeforeStart) return;
    setSaving(true);
    try {
      const payload = {
        ...(isEdit && { id: holidayId }),
        title: title.trim(),
        start_date: startD.format("DD/MM/YYYY"),
        end_date: endD.format("DD/MM/YYYY"),
      };
      const res = await api.post(isEdit ? "holiday/edit" : "holiday/add", payload);
      if (res.data?.IsSuccess) {
        toast.success(res.data.message);
        onSaved();
        onClose();
      } else {
        toast.error(res.data?.message || (isEdit ? "Failed to update holiday" : "Failed to add holiday"));
      }
    } catch (error) {
      console.error("Error saving holiday:", error);
      toast.error("Something went wrong!");
    } finally {
      setSaving(false);
    }
  };

  // New holidays start today or later (as before); an existing one keeps its dates.
  const today = dayjs().format("YYYY-MM-DD");

  return (
    <ModalShell
      open={open}
      title={isEdit ? "Edit holiday" : "Add holiday"}
      subtitle="The holiday title and the days it covers."
      onClose={onClose}
      busy={saving}
      width={520}
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
      footer={
        <>
          <Button onClick={onClose} sx={modalTextBtnSx}>
            Close
          </Button>
          <Button type="submit" variant="contained" disabled={saving || loading} sx={modalPrimaryBtnSx}>
            {saving ? "Saving..." : "Save"}
          </Button>
        </>
      }
    >
      {loading ? (
        <Box sx={{ display: "flex", justifyContent: "center", py: 4 }}>
          <CircularProgress size={24} />
        </Box>
      ) : (
        <>
          <ModalField label="Title">
            <TextField
              fullWidth
              autoFocus
              placeholder="e.g. Christmas Day"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              error={!!errors.title}
              helperText={errors.title}
              slotProps={{ htmlInput: { maxLength: 100 } }}
            />
          </ModalField>
          <Stack direction={{ xs: "column", sm: "row" }} gap="16px">
            <Box sx={{ flex: 1 }}>
              <ModalField label="Start date">
                <TextField
                  type="date"
                  fullWidth
                  value={start}
                  onChange={(e) => setStart(e.target.value)}
                  error={!!errors.start}
                  helperText={errors.start}
                  slotProps={{ htmlInput: { min: isEdit ? undefined : today, "aria-label": "Start date" } }}
                />
              </ModalField>
            </Box>
            <Box sx={{ flex: 1 }}>
              <ModalField label="End date">
                <TextField
                  type="date"
                  fullWidth
                  value={end}
                  onChange={(e) => setEnd(e.target.value)}
                  error={!!errors.end}
                  helperText={errors.end}
                  slotProps={{ htmlInput: { min: start || (isEdit ? undefined : today), "aria-label": "End date" } }}
                />
              </ModalField>
            </Box>
          </Stack>
          {totalDays !== null && (
            <Typography sx={{ fontSize: ".8rem", color: "#777e89" }}>
              Total days: <Box component="b" sx={{ color: "#11142d", fontWeight: 600 }}>{totalDays}</Box>
            </Typography>
          )}
        </>
      )}
    </ModalShell>
  );
};

export default HolidayForm;
