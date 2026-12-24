"use client";
import api from "@/utils/axios";
import { Box, Divider, MenuItem, Select, Stack, Typography } from "@mui/material";
import { User } from "next-auth";
import { useSession } from "next-auth/react";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { useTranslation } from "react-i18next";
import { PolicyToggleRow, policySelectMenuProps, policySelectSx } from "@/app/components/common/PolicyCard";

// System Administration › General › Pay rates: one settings row (the on/off switch and the currency).
// Saves straight away (setting/save-general-setting, company/edit-company). Only admins see pay rates, so there is no access list.

const LINE = "1px solid #e0e3e6";

const RateSetting = () => {
  const { t } = useTranslation();
  const [currency, setCurrency] = useState<number>();
  const [loading, setLoading] = useState<boolean>(false);
  const [enabled, setEnabled] = useState<boolean>(true);

  const [timeZone, setTimeZone] = useState<any>(0);
  const { data: session } = useSession();
  const user = session?.user as User & { company_id?: string | null } & {
    currency_id?: number | null;
  };

  const handleCurrencyChange = async (
    e: React.ChangeEvent<{ value: unknown }>
  ) => {
    const selectedCurrency = e.target.value as string;
    setCurrency(Number(selectedCurrency));
    setLoading(true);
    const payload = {
      id: Number(user.company_id),
      currency_id: Number(selectedCurrency),
    };
    try {
      const response = await api.post("company/edit-company", payload);

      if (response.data.IsSuccess == true) {
        toast.success(response.data.message);
        setCurrency(Number(response.data.info.currency));
      }
    } catch (error) {
      console.error("API call failed:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleToggle = async () => {
    const newStatus = !enabled;
    setEnabled(newStatus);
    setLoading(true);
    const payload = {
      pay_rate_permission: newStatus,
      timeZone: timeZone,
    };

    try {
      const res = await api.post("setting/save-general-setting", payload);

      if (res.data.IsSuccess) {
        toast.success(res.data.message);
        // the API sends the saved value in data (not info); keep the new value if it is missing
        setEnabled(res.data.data?.pay_rate_permission ?? res.data.info?.pay_rate_permission ?? newStatus);
      }
    } catch (error) {
      console.error("Error updating status:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchGeneralSetting = async () => {
    try {
      const res = await api.get(`setting/general-settings`);
      if (res.data.IsSuccess && res.data.data) {
        setEnabled(!!res.data.data.pay_rate_permission);
        setTimeZone(res.data.data.timezone_id);
      }
    } catch (error) {
      console.error("Error fetching general setting:", error);
    }
  };

  useEffect(() => {
    if (user?.company_id) {
      fetchGeneralSetting();
    }
  }, [user?.company_id]);

  useEffect(() => {
    if (user?.company_id) {
      (async () => {
        try {
          const res = await api.get(
            `company/get-company?company_id=${user.company_id}`
          );
          if (res.data.IsSuccess && res.data.info.currency_id) {
            setCurrency(Number(res.data.info.currency_id));
          }
        } catch (err) {
          console.error("Failed to fetch company currency", err);
        }
      })();
    }
  }, [user?.company_id]);

  const off = { opacity: enabled ? 1 : 0.55, pointerEvents: enabled ? "auto" : "none" } as const;

  return (
    <>
      <Box>
        {/* Settings, full width in one row: the on/off switch, then the currency */}
        <Stack
          direction={{ xs: "column", md: "row" }}
          alignItems={{ xs: "stretch", md: "center" }}
          gap={{ xs: "12px", md: "32px" }}
          sx={{ px: "17px", py: "12px" }}
        >
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <PolicyToggleRow
              label={t("Enable pay rates")}
              description={t("Turn on to record pay rates for employees and use them in payroll.")}
              checked={!!enabled}
              disabled={loading}
              onChange={handleToggle}
            />
          </Box>
          <Box sx={[{ display: "flex", alignItems: "center", gap: "12px", pl: { md: "32px" }, borderLeft: { md: LINE } }, off]}>
            <Typography component="label" htmlFor="pay-rate-currency" sx={{ fontSize: ".85rem", fontWeight: 500, color: "#11142d", whiteSpace: "nowrap" }}>
              {t("Pay rate currency")}
            </Typography>
            <Select
              id="pay-rate-currency"
              value={currency ?? ""}
              onChange={(e: any) => handleCurrencyChange(e)}
              disabled={loading}
              sx={[policySelectSx, { width: { xs: "100%", md: 260 } }]}
              MenuProps={policySelectMenuProps as any}
              title={t("Select the currency in which you pay your employees")}
            >
              <MenuItem value={1}>{t("£ - British Pound Sterling")}</MenuItem>
              <MenuItem value={2}>{t("$ - USD Dollar")}</MenuItem>
            </Select>
          </Box>
        </Stack>
        <Divider />
      </Box>
    </>
  );
};

export default RateSetting;
