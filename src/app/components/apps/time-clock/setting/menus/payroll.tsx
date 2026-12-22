"use client";

import React, { useState, useCallback, useEffect } from "react";
import { Box, CircularProgress, MenuItem, Select } from "@mui/material";
import { IconAlertTriangle } from "@tabler/icons-react";
import api from "@/utils/axios";
import PolicyCard, { policyLabelSx, policyNoteSx, policySelectMenuProps, policySelectSx } from "@/app/components/common/PolicyCard";
import toast from "react-hot-toast";
import { useTranslation } from "react-i18next";

// System Administration › General › Payroll cycle (and Time Clock settings), in the client's settings card:
// one Pay period select, a note that changing it affects timesheets, Save changes (on only once it changed).
// Same API as before: setting/get-payroll-settings to read (with the options), setting/save-payroll-settings to save.

interface PayrollProps {
    onSaveSuccess?: () => void;
}

export default function Payroll({ onSaveSuccess }: PayrollProps) {
    const { t } = useTranslation();
    const [payrollCycle, setPayrollCycle] = useState("");
    // value as saved: Save stays off until the select differs from it
    const [savedCycle, setSavedCycle] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [justSaved, setJustSaved] = useState(false);
    const [payrollOptions, setPayrollOptions] = useState<{ label: string; value: string }[]>([]);

    useEffect(() => {
        let mounted = true;

        const fetchSettings = async () => {
            try {
                const response = await api.get("/setting/get-payroll-settings");
                if (!mounted) return;
                if (response.data?.IsSuccess) {
                    const { payroll_cycle, payroll_cycle_options } = response.data.data;
                    setPayrollCycle(payroll_cycle || "");
                    setSavedCycle(payroll_cycle || "");
                    setPayrollOptions(payroll_cycle_options || []);
                }
            } catch (error) {
                console.error("Error fetching payroll settings:", error);
                if (mounted) toast.error(t("Could not load payroll settings"));
            } finally {
                if (mounted) setIsLoading(false);
            }
        };

        fetchSettings();

        return () => {
            mounted = false;
        };
    }, []);

    const handleSave = useCallback(async () => {
        if (!payrollCycle) {
            toast.error(t("Please select a payroll cycle"));
            return;
        }

        setIsSaving(true);
        try {
            const response = await api.post("/setting/save-payroll-settings", { payroll_cycle: payrollCycle });
            if (response.data?.IsSuccess) {
                toast.success(response.data.message || t("Payroll settings saved successfully"));
                setSavedCycle(payrollCycle);
                setJustSaved(true);
                onSaveSuccess?.();
            } else {
                toast.error(response.data?.message || t("Failed to save settings"));
            }
        } catch (error) {
            console.error("Error saving payroll settings:", error);
            toast.error(t("Failed to save payroll settings"));
        } finally {
            setIsSaving(false);
        }
    }, [payrollCycle, onSaveSuccess]);

    const dirty = savedCycle !== null && payrollCycle !== savedCycle;

    return (
        <PolicyCard
            title={t("Payroll cycle")}
            description={t("How often employees are paid; timesheets are grouped by this period.")}
            dirty={dirty}
            saving={isSaving}
            justSaved={justSaved}
            onSave={handleSave}
            saveLabel={t("Save changes")}
            savingLabel={t("Saving...")}
            savedLabel={t("Saved")}
        >
            {isLoading ? (
                <Box sx={{ display: "flex", justifyContent: "center", py: 2 }}>
                    <CircularProgress size={26} />
                </Box>
            ) : (
                <>
                    <Box component="label" sx={policyLabelSx}>
                        {t("Pay period")}
                        <Select
                            value={payrollCycle}
                            onChange={(e) => {
                                setPayrollCycle(e.target.value as string);
                                setJustSaved(false);
                            }}
                            displayEmpty
                            disabled={isSaving}
                            sx={[policySelectSx, { width: "100%" }]}
                            MenuProps={policySelectMenuProps as any}
                            renderValue={(v) =>
                                v ? t(payrollOptions.find((o) => o.value === v)?.label ?? String(v)) : (
                                    <Box component="span" sx={{ color: "#a2a5aa" }}>{t("Select pay period")}</Box>
                                )
                            }
                        >
                            {payrollOptions.map((opt) => (
                                <MenuItem key={opt.value} value={opt.value}>
                                    {t(opt.label)}
                                </MenuItem>
                            ))}
                            {payrollOptions.length === 0 && (
                                <MenuItem disabled value="">
                                    {t("No options available")}
                                </MenuItem>
                            )}
                        </Select>
                    </Box>

                    <Box sx={policyNoteSx}>
                        <IconAlertTriangle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                        <span>{t("Changing the payroll period may impact the calculations of timesheet.")}</span>
                    </Box>
                </>
            )}
        </PolicyCard>
    );
}
