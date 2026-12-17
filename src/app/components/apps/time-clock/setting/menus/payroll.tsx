"use client";

import React, { useState, useCallback, useEffect } from "react";
import {
    Box,
    Typography,
    Select,
    MenuItem,
    Alert,
    CircularProgress,
} from "@mui/material";
import { IconRefresh, IconInfoCircle } from "@tabler/icons-react";
import api from "@/utils/axios";
import { SettingsPage, SettingsSection, SettingsRow, SettingsSaveButton } from "@/app/components/common/SettingsLayout";
import toast from "react-hot-toast";
import { useTranslation } from "react-i18next";

interface PayrollSettings {
    payrollCycle: string;
}

interface PayrollState extends PayrollSettings {
    isSaving: boolean;
    isLoading: boolean;
}

interface PayrollProps {
    onSaveSuccess?: () => void;
}

const dropdownMenuProps = {
    PaperProps: {
        sx: {
            borderRadius: "10px",
            boxShadow: "0 8px 24px rgba(0,0,0,0.10)",
            border: "1.5px solid #e5e7eb",
            mt: 0.5,
            "& .MuiMenuItem-root": {
                fontSize: "0.875rem",
                color: "#374151",
                "&.Mui-selected": {
                    backgroundColor: "#eaf5ff",
                    color: "#1976d2",
                    fontWeight: 500,
                    "&:hover": { backgroundColor: "#eaf5ff" },
                },
                "&:hover": { backgroundColor: "#f9fafb" },
            },
        },
    },
};

export default function Payroll({ onSaveSuccess }: PayrollProps) {
    const { t } = useTranslation();
    const [state, setState] = useState<PayrollState>({
        payrollCycle: "",
        isSaving: false,
        isLoading: true,
    });

    const [payrollOptions, setPayrollOptions] = useState<
        { label: string; value: string }[]
    >([]);

    useEffect(() => {
        let mounted = true;

        const fetchSettings = async () => {
            try {
                const response = await api.get("/setting/get-payroll-settings");

                if (response.data?.IsSuccess && mounted) {
                    const { payroll_cycle, payroll_cycle_options } = response.data.data;

                    setState((prev) => ({
                        ...prev,
                        payrollCycle: payroll_cycle || "",
                        isLoading: false,
                    }));

                    setPayrollOptions(payroll_cycle_options || []);
                } else if (mounted) {
                    setState((prev) => ({ ...prev, isLoading: false }));
                }
            } catch (error) {
                console.error("Error fetching payroll settings:", error);
                if (mounted) {
                    toast.error(t("Could not load payroll settings"));
                    setState((prev) => ({ ...prev, isLoading: false }));
                }
            }
        };

        fetchSettings();

        return () => {
            mounted = false;
        };
    }, []);

    const handleSave = useCallback(async () => {
        if (!state.payrollCycle) {
            toast.error(t("Please select a payroll cycle"));
            return;
        }

        setState((prev) => ({ ...prev, isSaving: true }));

        try {
            const payload = {
                payroll_cycle: state.payrollCycle,
            };

            const response = await api.post("/setting/save-payroll-settings", payload);

            if (response.data?.IsSuccess) {
                toast.success(response.data.message || t("Payroll settings saved successfully"));
                onSaveSuccess?.();
            } else {
                toast.error(response.data?.message || t("Failed to save settings"));
            }
        } catch (error) {
            console.error("Error saving payroll settings:", error);
            toast.error(t("Failed to save payroll settings"));
        } finally {
            setState((prev) => ({ ...prev, isSaving: false }));
        }
    }, [state.payrollCycle, onSaveSuccess]);

    if (state.isLoading) {
        return (
            <Box
                display="flex"
                justifyContent="center"
                alignItems="center"
                height="100%"
            >
                <CircularProgress />
            </Box>
        );
    }

    return (
        <SettingsPage
            footer={
                <SettingsSaveButton
                    onClick={handleSave}
                    saving={state.isSaving}
                    label={t('Save changes')}
                    savingLabel={t('Saving...')}
                />
            }
        >
            <SettingsSection>
                <SettingsRow
                    control={<IconRefresh size={20} color="#1976d2" stroke={1.8} />}
                    title={t('Payroll cycle')}
                    description={t('How often employees are paid; timesheets are grouped by this period.')}
                    action={
                        <Select
                            size="small"
                            value={state.payrollCycle}
                            onChange={(e) =>
                                setState((prev) => ({
                                    ...prev,
                                    payrollCycle: e.target.value as string,
                                }))
                            }
                            sx={{ width: 200 }}
                            MenuProps={dropdownMenuProps}
                            disabled={state.isSaving}
                        >
                            {payrollOptions.map((opt) => (
                                <MenuItem key={opt.value} value={opt.value}>
                                    {t(opt.label)}
                                </MenuItem>
                            ))}
                            {payrollOptions.length === 0 && (
                                <MenuItem disabled value="">
                                    {t('No options available')}
                                </MenuItem>
                            )}
                        </Select>
                    }
                />
            </SettingsSection>

            <Alert severity="warning" icon={<IconInfoCircle size={18} />}>
                {t('Changing the payroll period may impact the calculations of timesheet.')}
            </Alert>
        </SettingsPage>
    );
}
