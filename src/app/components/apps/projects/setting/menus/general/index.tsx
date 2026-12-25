import React, { useState, useEffect } from "react";
import { Box, CircularProgress, InputAdornment, TextField, Typography } from "@mui/material";
import toast from "react-hot-toast";
import api from "@/utils/axios";
import PolicyCard, { policyInputSx, policyLabelSx } from "@/app/components/common/PolicyCard";

// Location radius (System Administration › General, and Project settings › General) in the client's settings card.
// Same API as before: setting/general-settings to read, setting/save-general-setting to save; 1 to 200 meters.

interface GeneralSettingsProps {
  onSaveSuccess: () => void;
}

const MAX_RADIUS = 200;

const GeneralSettings: React.FC<GeneralSettingsProps> = ({ onSaveSuccess }) => {
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [locationRadius, setLocationRadius] = useState<number | string>(200);
  // value as saved: Save stays off until the field differs from it
  const [savedRadius, setSavedRadius] = useState<string | null>(null);
  const [justSaved, setJustSaved] = useState(false);

  const fetchSettings = async () => {
    setLoading(true);
    try {
      const res = await api.get("setting/general-settings");
      if (res.data?.IsSuccess) {
        const value = res.data.data?.location_radius ?? 200;
        setLocationRadius(value);
        setSavedRadius(String(value));
      }
    } catch (err) {
      console.error("Failed to fetch settings", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const handleSave = async () => {
    const radiusNum = Number(locationRadius);
    if (isNaN(radiusNum) || radiusNum < 1 || radiusNum > MAX_RADIUS) {
      toast.error(`Location radius must be between 1 and ${MAX_RADIUS} meters.`);
      return;
    }

    setSaving(true);
    try {
      const res = await api.post("setting/save-general-setting", {
        locationRadius: radiusNum,
      });
      if (res.data?.IsSuccess) {
        onSaveSuccess();
        toast.success("Location radius added successfully");
        setSavedRadius(String(radiusNum));
        setJustSaved(true);
      }
    } catch (err) {
      console.error("Failed to save settings", err);
    } finally {
      setSaving(false);
    }
  };

  const dirty = savedRadius !== null && String(locationRadius) !== savedRadius;
  const outOfRange = locationRadius !== "" && (Number(locationRadius) < 1 || Number(locationRadius) > MAX_RADIUS);

  return (
    <PolicyCard
      title="Location radius"
      description={`How far from a project's address, in meters, still counts as on site (1 to ${MAX_RADIUS}).`}
      dirty={dirty}
      saving={saving}
      justSaved={justSaved}
      onSave={handleSave}
    >
      {loading ? (
        <Box sx={{ display: "flex", justifyContent: "center", py: 2 }}>
          <CircularProgress size={26} />
        </Box>
      ) : (
        <Box component="label" sx={policyLabelSx}>
          Location radius
          <TextField
            type="number"
            value={locationRadius}
            onChange={(e) => setLocationRadius(e.target.value)}
            error={outOfRange}
            sx={[policyInputSx, { width: { xs: "100%", sm: 220 } }]}
            slotProps={{
              htmlInput: { min: 1, max: MAX_RADIUS },
              input: { endAdornment: <InputAdornment position="end" sx={{ "& .MuiTypography-root": { fontSize: ".8rem", color: "#777e89" } }}>meters</InputAdornment> },
            }}
          />
          <Typography component="small" sx={{ fontSize: ".74rem", fontWeight: 400, lineHeight: 1.4, color: outOfRange ? "error.main" : "#777e89" }}>
            Maximum {MAX_RADIUS} meters
          </Typography>
        </Box>
      )}
    </PolicyCard>
  );
};

export default GeneralSettings;
