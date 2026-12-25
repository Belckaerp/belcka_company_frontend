"use client";

import React, { useEffect, useState } from "react";
import {
  Box,
  Typography,
  TextField,
  CircularProgress,
  FormControlLabel,
  InputAdornment,
  Radio,
  RadioGroup,
  Stack,
} from "@mui/material";
import api from "@/utils/axios";
import toast from "react-hot-toast";
import { useSession } from "next-auth/react";
import { User } from "next-auth";
import { useTranslation } from "react-i18next";
import PhoneInput from "react-phone-input-2";
import "react-phone-input-2/lib/material.css";
import { Footer } from "@/app/components/apps/hr-employee-drawer/edit-forms";

interface ProjectListingProps {
  userId: number;
  active: boolean;
  canEdit?: boolean;
  readOnly?: boolean;
  editing?: boolean;
  onCancel?: () => void;
  onSaved?: () => void;
}

interface EmergencyContact {
  emergency_id?: number;
  first_name: string;
  last_name: string;
  email: string;
  post_code: string;
  address: string;
  extension: string;
  phone: string;
}

interface HealthIssue {
  heath_id: number;
  health_issue_id: number;
  is_check: boolean;
  comment?: string | null;
  name?: string;
}

interface CommonHealthIssue {
  id: number;
  name: string;
}

interface HealthInfoData {
  user_id: number;
  emergency_contact: EmergencyContact;
  user_other_info_id?: number;
  height: string;
  weight: string;
  health_issues: HealthIssue[];
}

const clone = (info: HealthInfoData): HealthInfoData => JSON.parse(JSON.stringify(info));

const ANSWER_TONE = {
  yes: { bg: "#fff0d4", color: "#956208" },
  no: { bg: "#e3f2e9", color: "#30775b" },
};

const Field = ({ label, value }: { label: string; value: React.ReactNode }) => (
  <Box sx={{ minWidth: 0 }}>
    <Typography sx={{ fontSize: "0.75rem", color: "text.secondary" }}>{label}</Typography>
    <Typography noWrap sx={{ fontSize: "0.88rem", fontWeight: 500 }}>
      {value || "—"}
    </Typography>
  </Box>
);

const AnswerBadge = ({ yes, label }: { yes: boolean; label: string }) => {
  const tone = yes ? ANSWER_TONE.yes : ANSWER_TONE.no;
  return (
    <Box
      component="span"
      sx={{
        display: "inline-flex",
        borderRadius: "5px",
        px: 1,
        py: 0.5,
        fontSize: "0.75rem",
        fontWeight: 600,
        whiteSpace: "nowrap",
        bgcolor: tone.bg,
        color: tone.color,
      }}
    >
      {label}
    </Box>
  );
};

const HealthInfoComponent: React.FC<ProjectListingProps> = ({
  userId,
  active,
  canEdit,
  readOnly = false,
  editing = false,
  onCancel,
  onSaved,
}) => {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [healthInfo, setHealthInfo] = useState<HealthInfoData | null>(null);
  const [savedInfo, setSavedInfo] = useState<HealthInfoData | null>(null);
  const [hasExistingInfo, setHasExistingInfo] = useState(false);
  const session = useSession();
  const user = session.data?.user as User & { user_role_id?: number | null } & {
    id: number;
  };
  const hasStandardEditAccess = user.id === userId || user.user_role_id === 1;
  const canEditHealthInfo = !readOnly && (canEdit ?? hasStandardEditAccess);
  const canViewHealthInfo = readOnly || canEditHealthInfo;
  const isEditing = editing && canEditHealthInfo;

  useEffect(() => {
    const fetchHealthInfo = async () => {
      if (!userId || !active) return;
      setLoading(true);
      try {
        const resInfo = await api.get(
          `user-health-info/get-health-info?user_id=${Number(userId)}`,
        );
        const infoData = resInfo.data.info;
        const resOptions = await api.get(`user-health-info/get-health-issues`);
        const optionsData: CommonHealthIssue[] = resOptions.data.info;
        const existingIssues = infoData?.health_info ?? [];
        setHasExistingInfo(existingIssues.length > 0);

        const mappedIssues: HealthIssue[] = optionsData.map((option) => {
          const existing = existingIssues.find(
            (h: any) => h.health_issue_id === option.id,
          );
          return {
            heath_id: existing?.heath_id ?? 0,
            health_issue_id: option.id,
            is_check: existing?.is_check ?? false,
            comment: existing?.comment ?? "",
            name: option.name,
          };
        });

        const formatted: HealthInfoData = {
          user_id: infoData?.user_id ?? Number(userId),
          emergency_contact: {
            emergency_id: infoData?.emergency_id,
            first_name: infoData?.first_name || "",
            last_name: infoData?.last_name || "",
            email: infoData?.email || "",
            post_code: infoData?.post_code || "",
            address: infoData?.address || "",
            extension: infoData?.extention || "",
            phone: infoData?.phone || "",
          },
          user_other_info_id: infoData?.user_other_info_id,
          height: infoData?.height || "",
          weight: infoData?.weight || "",
          health_issues: mappedIssues,
        };
        setHealthInfo(formatted);
        setSavedInfo(clone(formatted));
      } catch (error) {
        console.error("Failed to fetch health info or options", error);
      } finally {
        setLoading(false);
      }
    };
    fetchHealthInfo();
  }, [userId, active]);

  const handleCancel = () => {
    if (savedInfo) setHealthInfo(clone(savedInfo));
    onCancel?.();
  };

  const handleFieldChange = (field: keyof EmergencyContact, value: string) => {
    if (!canEditHealthInfo) return;
    setHealthInfo((prev) =>
      prev ? { ...prev, emergency_contact: { ...prev.emergency_contact, [field]: value } } : null,
    );
  };

  const handlePhoneInputChange = (value: string, country: any) => {
    if (!canEditHealthInfo) return;
    handleFieldChange("extension", "+" + country.dialCode);
    handleFieldChange("phone", value.replace(country.dialCode, ""));
  };

  const handleOtherInfoChange = (field: "height" | "weight", value: string) => {
    if (!canEditHealthInfo) return;
    setHealthInfo((prev) => (prev ? { ...prev, [field]: value } : null));
  };

  const handleHealthIssueChange = (
    index: number,
    key: "is_check" | "comment",
    value: any,
  ) => {
    if (!canEditHealthInfo) return;
    setHealthInfo((prev) =>
      prev
        ? {
            ...prev,
            health_issues: prev.health_issues.map((issue, i) =>
              i !== index
                ? issue
                : key === "is_check"
                  ? { ...issue, is_check: value, comment: value ? issue.comment : "" }
                  : { ...issue, comment: value },
            ),
          }
        : null,
    );
  };

  const handleSaveOrUpdate = async () => {
    if (!healthInfo || !canEditHealthInfo) return;

    const payload = {
      user_id: Number(userId),
      emergency_contact: {
        ...healthInfo.emergency_contact,
        emergency_id: healthInfo.emergency_contact.emergency_id,
      },
      health_info: {
        user_other_info_id: healthInfo.user_other_info_id,
        height: healthInfo.height,
        weight: healthInfo.weight,
        health_issues: healthInfo.health_issues.map((issue) => ({
          heath_id: issue.heath_id,
          health_issue_id: issue.health_issue_id,
          is_check: issue.is_check ? 1 : 0,
          ...(issue.comment ? { comment: issue.comment } : {}),
        })),
      },
    };

    setSaving(true);
    try {
      const res = hasExistingInfo
        ? await api.put("user-health-info/update-health-info", payload)
        : await api.post("user-health-info/store-health-info", payload);
      if (res.data.IsSuccess == true) {
        toast.success(res.data.message);
        onSaved?.();
      }
    } catch (error) {
      console.error("Error saving or updating:", error);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" py={4}>
        <CircularProgress size={24} />
      </Box>
    );
  }

  if (!canViewHealthInfo) {
    return (
      <Typography sx={{ px: 2, py: 2, fontSize: "0.82rem", color: "text.secondary" }}>
        {t("You do not have permission to view this information.")}
      </Typography>
    );
  }

  if (!healthInfo) {
    return (
      <Typography sx={{ px: 2, py: 2, fontSize: "0.82rem", color: "text.secondary" }}>
        {t("Health Info not found!")}
      </Typography>
    );
  }

  const answeredYes = healthInfo.health_issues.filter((issue) => issue.is_check).length;
  const contact = healthInfo.emergency_contact;
  const contactFields: { key: keyof EmergencyContact; label: string }[] = [
    { key: "first_name", label: "First Name" },
    { key: "last_name", label: "Last Name" },
    { key: "email", label: "Email" },
    { key: "address", label: "Address" },
    { key: "post_code", label: "Post Code" },
  ];

  return (
    <Box>
      <Box sx={{ px: 2, py: 1.75, borderBottom: 1, borderColor: "divider" }}>
        <Typography sx={{ fontSize: "0.82rem", fontWeight: 500, mb: 1.25 }}>{t("Emergency Contact")}</Typography>
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr", md: "repeat(3, 1fr)" },
            gap: 1.75,
          }}
        >
          {isEditing ? (
            <>
              {contactFields.map(({ key, label }) => (
                <TextField
                  key={key}
                  size="small"
                  label={t(label)}
                  value={contact[key] || ""}
                  onChange={(e) => handleFieldChange(key, e.target.value)}
                />
              ))}
              <PhoneInput
                inputClass="phone-input"
                country="gb"
                specialLabel={t("Phone")}
                value={contact.phone ? `${contact.extension.replace("+", "")}${contact.phone}` : ""}
                onChange={handlePhoneInputChange}
                inputStyle={{ width: "100%", height: 40, borderColor: "#c0d1dc9c" }}
                enableSearch
              />
            </>
          ) : (
            <>
              {contactFields.map(({ key, label }) => (
                <Field key={key} label={t(label)} value={contact[key]} />
              ))}
              <Field label={t("Phone")} value={contact.phone ? `${contact.extension} ${contact.phone}`.trim() : ""} />
            </>
          )}
        </Box>
      </Box>

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr 1fr", md: "repeat(4, 1fr)" },
          gap: 1.75,
          px: 2,
          py: 1.75,
          borderBottom: 1,
          borderColor: "divider",
        }}
      >
        {isEditing ? (
          <>
            <TextField
              size="small"
              label={t("Height (cm)")}
              value={healthInfo.height}
              inputProps={{ inputMode: "numeric", pattern: "[0-9]*" }}
              InputProps={{ endAdornment: <InputAdornment position="end">cm</InputAdornment> }}
              onChange={(e) => handleOtherInfoChange("height", e.target.value.replace(/[^0-9]/g, ""))}
            />
            <TextField
              size="small"
              label={t("Weight (kg)")}
              value={healthInfo.weight}
              inputProps={{ inputMode: "numeric", pattern: "[0-9]*" }}
              InputProps={{ endAdornment: <InputAdornment position="end">kg</InputAdornment> }}
              onChange={(e) => handleOtherInfoChange("weight", e.target.value.replace(/[^0-9]/g, ""))}
            />
          </>
        ) : (
          <>
            <Field label={t("Height (cm)")} value={healthInfo.height} />
            <Field label={t("Weight (kg)")} value={healthInfo.weight} />
          </>
        )}
      </Box>

      <Box sx={{ px: 2, py: 1.75 }}>
        <Stack direction="row" alignItems="center" gap={1} sx={{ mb: 1 }}>
          <Typography sx={{ fontSize: "0.82rem", fontWeight: 500 }}>{t("Questions")}</Typography>
          <Box component="span" sx={{ fontSize: "0.72rem", bgcolor: "action.hover", borderRadius: "10px", px: 0.8 }}>
            {healthInfo.health_issues.length}
          </Box>
          <Box sx={{ flex: 1 }} />
          {answeredYes > 0 && (
            <Typography sx={{ fontSize: "0.75rem", color: ANSWER_TONE.yes.color }}>
              {answeredYes} answered {t("Yes").toLowerCase()}
            </Typography>
          )}
        </Stack>

        {healthInfo.health_issues.length === 0 ? (
          <Typography sx={{ fontSize: "0.82rem", color: "text.secondary" }}>No health questions.</Typography>
        ) : (
          healthInfo.health_issues.map((issue, index) => (
            <Box key={issue.health_issue_id} sx={{ py: 1, borderTop: 1, borderColor: "divider" }}>
              <Stack direction="row" alignItems="center" gap={1.25}>
                <Typography sx={{ flex: 1, minWidth: 0, fontSize: "0.85rem" }}>
                  {issue.name ? t(issue.name.trim()) : ""}
                </Typography>
                {isEditing ? (
                  <RadioGroup
                    row
                    value={issue.is_check ? "yes" : "no"}
                    onChange={(e) => handleHealthIssueChange(index, "is_check", e.target.value === "yes")}
                  >
                    <FormControlLabel
                      value="yes"
                      control={<Radio size="small" />}
                      label={t("Yes")}
                      sx={{ mr: 1.5, "& .MuiFormControlLabel-label": { fontSize: "0.82rem" } }}
                    />
                    <FormControlLabel
                      value="no"
                      control={<Radio size="small" />}
                      label={t("No")}
                      sx={{ mr: 0, "& .MuiFormControlLabel-label": { fontSize: "0.82rem" } }}
                    />
                  </RadioGroup>
                ) : (
                  <AnswerBadge yes={issue.is_check} label={issue.is_check ? t("Yes") : t("No")} />
                )}
              </Stack>
              {issue.is_check &&
                (isEditing ? (
                  <TextField
                    fullWidth
                    multiline
                    minRows={2}
                    size="small"
                    label={t("Detail")}
                    value={issue.comment || ""}
                    required
                    onChange={(e) => handleHealthIssueChange(index, "comment", e.target.value)}
                    sx={{ mt: 1 }}
                  />
                ) : (
                  issue.comment && (
                    <Typography sx={{ mt: 0.5, fontSize: "0.75rem", color: "text.secondary", whiteSpace: "pre-wrap" }}>
                      {issue.comment}
                    </Typography>
                  )
                ))}
            </Box>
          ))
        )}

        {isEditing && <Footer onCancel={handleCancel} onSave={handleSaveOrUpdate} busy={saving} />}
      </Box>
    </Box>
  );
};

const HealthInfo = React.memo(HealthInfoComponent);

export default HealthInfo;
