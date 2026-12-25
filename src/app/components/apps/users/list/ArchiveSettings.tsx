"use client";

import React, { useEffect, useState } from "react";
import { Box, CircularProgress, Divider, InputAdornment, TextField, Typography } from "@mui/material";
import { useSession } from "next-auth/react";
import { User } from "next-auth";
import toast from "react-hot-toast";
import { useTranslation } from "react-i18next";
import api from "@/utils/axios";
import PolicyCard, { PolicyToggleRow, policyHintSx, policyInputSx, policyLabelSx } from "@/app/components/common/PolicyCard";

// System Administration › General › Archive settings, in the client's settings card: two switches, each with its
// number of days, then Save changes (on only once something changed). Same APIs as before: the values come with
// setting/permission-setting-users (archive_settings) and are saved with setting/user-archive-settings.

type Values = {
  archiveInactive: boolean;
  archiveDays: string;
  deleteArchived: boolean;
  deleteDays: string;
};

const DEFAULTS: Values = { archiveInactive: false, archiveDays: "60", deleteArchived: false, deleteDays: "180" };

const badDays = (on: boolean, days: string) => on && (!days.trim() || !Number.isInteger(Number(days)) || Number(days) < 1);

const ArchiveSettings: React.FC = () => {
  const { t } = useTranslation();
  const { data: session } = useSession();
  const companyId = (session?.user as User & { company_id?: string | number | null })?.company_id;

  const [values, setValues] = useState<Values>(DEFAULTS);
  // as saved: Save stays off until something differs from it
  const [saved, setSaved] = useState<Values | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [justSaved, setJustSaved] = useState(false);

  useEffect(() => {
    if (!companyId) return;
    setLoading(true);
    api
      .get(`setting/permission-setting-users?company_id=${companyId}&permission_for=users`)
      .then((res) => {
        if (!res.data?.IsSuccess) {
          toast.error(res.data?.message || t("Failed to load archive settings"));
          return;
        }
        const a = res.data.archive_settings;
        const v: Values = {
          archiveInactive: !!a?.auto_archive_inactive_users,
          archiveDays: String(Number(a?.inactive_archive_after_days) || 60),
          deleteArchived: !!a?.auto_delete_archived_users,
          deleteDays: String(Number(a?.archive_delete_after_days) || 180),
        };
        setValues(v);
        setSaved(v);
      })
      .catch((error) => {
        console.error("Failed to load archive settings", error);
        toast.error(t("Failed to load archive settings"));
      })
      .finally(() => setLoading(false));
  }, [companyId]);

  const set = <K extends keyof Values>(key: K, value: Values[K]) => {
    setValues((old) => ({ ...old, [key]: value }));
    setJustSaved(false);
  };

  const archiveDaysBad = badDays(values.archiveInactive, values.archiveDays);
  const deleteDaysBad = badDays(values.deleteArchived, values.deleteDays);
  const dirty = !!saved && (Object.keys(values) as (keyof Values)[]).some((k) => values[k] !== saved[k]);

  const save = async () => {
    if (archiveDaysBad || deleteDaysBad) {
      toast.error(t("Archive periods must be at least one day"));
      return;
    }
    setSaving(true);
    try {
      const res = await api.post("setting/user-archive-settings", {
        auto_archive_inactive_users: values.archiveInactive,
        inactive_archive_after_days: Number(values.archiveDays) || 60,
        auto_delete_archived_users: values.deleteArchived,
        archive_delete_after_days: Number(values.deleteDays) || 180,
      });
      if (res.data?.IsSuccess) {
        toast.success(res.data.message);
        setSaved(values);
        setJustSaved(true);
      } else {
        toast.error(res.data?.message || t("Failed to save archive settings"));
      }
    } catch (error) {
      console.error("Failed to save archive settings", error);
      toast.error(t("Failed to save archive settings"));
    } finally {
      setSaving(false);
    }
  };

  const daysField = (label: string, key: "archiveDays" | "deleteDays", on: boolean, bad: boolean) => (
    <Box component="label" sx={[policyLabelSx, { opacity: on ? 1 : 0.55 }]}>
      {label}
      <TextField
        type="number"
        value={values[key]}
        disabled={!on || saving}
        onChange={(e) => set(key, e.target.value)}
        error={bad}
        sx={[policyInputSx, { width: { xs: "100%", sm: 220 } }]}
        slotProps={{
          htmlInput: { min: 1 },
          input: {
            endAdornment: (
              <InputAdornment position="end" sx={{ "& .MuiTypography-root": { fontSize: ".8rem", color: "#777e89" } }}>
                {t("days")}
              </InputAdornment>
            ),
          },
        }}
      />
      {bad && (
        <Typography component="small" sx={policyHintSx(true)}>
          {t("Enter at least 1 day")}
        </Typography>
      )}
    </Box>
  );

  return (
    <PolicyCard
      title={t("Archive settings")}
      description={t("Automate archive cleanup. Payroll, payslip, salary, timesheet and worklog data is always kept.")}
      dirty={dirty && !archiveDaysBad && !deleteDaysBad}
      saving={saving}
      justSaved={justSaved}
      onSave={save}
    >
      {loading ? (
        <Box sx={{ display: "flex", justifyContent: "center", py: 2 }}>
          <CircularProgress size={26} />
        </Box>
      ) : (
        <>
          <PolicyToggleRow
            label={t("Archive inactive users")}
            description={t("Move eligible inactive users to the archive automatically.")}
            checked={values.archiveInactive}
            disabled={saving}
            onChange={(v) => set("archiveInactive", v)}
          />
          {daysField(t("Archive after days of inactivity"), "archiveDays", values.archiveInactive, archiveDaysBad)}

          <Divider sx={{ borderColor: "#e0e3e6" }} />

          <PolicyToggleRow
            label={t("Delete users from archive")}
            description={t("Remove archived company access after the selected period.")}
            checked={values.deleteArchived}
            disabled={saving}
            onChange={(v) => set("deleteArchived", v)}
          />
          {daysField(t("Delete from archive after days"), "deleteDays", values.deleteArchived, deleteDaysBad)}
        </>
      )}
    </PolicyCard>
  );
};

export default ArchiveSettings;
