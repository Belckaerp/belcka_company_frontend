import React, { useState, useEffect } from "react";
import {
  Box,
  Typography,
  TextField,
  Button,
  CircularProgress,
  InputAdornment,
  Stack,
} from "@mui/material";
import toast from "react-hot-toast";
import api from "@/utils/axios";

interface GeneralSettingsProps {
  onSaveSuccess: () => void;
}

const GeneralSettings: React.FC<GeneralSettingsProps> = ({ onSaveSuccess }) => {
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [locationRadius, setLocationRadius] = useState<number | string>(1200);

  const fetchSettings = async () => {
    setLoading(true);
    try {
      const res = await api.get("setting/general-settings");
      if (res.data?.IsSuccess) {
        setLocationRadius(res.data.data?.location_radius ?? 200);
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
    if (isNaN(radiusNum) || radiusNum < 1 || radiusNum > 200) {
      toast.error("Location radius must be between 1 and 150 meters.");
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
      } else {
      }
    } catch (err) {
      console.error("Failed to save settings", err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Box sx={{ height: "100%", display: "flex", flexDirection: "column" }}>
      <Box sx={{ flex: 1, overflow: "auto", p: { xs: 2, md: 3 } }}>
        <Box
          sx={{
            maxWidth: 860,
            mx: "auto",
            border: 1,
            borderColor: "divider",
            borderRadius: 2,
            bgcolor: "background.paper",
          }}
        >
          <Box sx={{ p: 2.5, pb: 2 }}>
            <Typography variant="h6" fontWeight={600}>
              General Settings
            </Typography>
          </Box>
          <Stack
            direction={{ xs: "column", sm: "row" }}
            alignItems={{ xs: "flex-start", sm: "center" }}
            justifyContent="space-between"
            gap={1.5}
            sx={{ px: 2.5, py: 2, borderTop: 1, borderColor: "divider" }}
          >
            <Box>
              <Typography variant="body2" fontWeight={600}>
                Location radius
              </Typography>
              <Typography variant="body2" color="text.secondary" mt={0.25}>
                How far from a project location a user can be. Maximum 200
                meters.
              </Typography>
            </Box>
            {loading ? (
              <CircularProgress size={24} />
            ) : (
              <TextField
                size="small"
                type="number"
                value={locationRadius}
                onChange={(e) => setLocationRadius(e.target.value)}
                sx={{ width: 140, flexShrink: 0 }}
                inputProps={{
                  min: 1,
                  max: 200,
                  "aria-label": "Location radius in meters",
                }}
                InputProps={{
                  endAdornment: (
                    <InputAdornment position="end">m</InputAdornment>
                  ),
                }}
              />
            )}
          </Stack>
        </Box>
      </Box>

      {/* Save bar, same as the other General tabs */}
      <Box
        sx={{
          borderTop: 1,
          borderColor: "divider",
          p: 2,
          bgcolor: "background.paper",
          textAlign: "right",
        }}
      >
        <Button
          variant="contained"
          color="primary"
          onClick={handleSave}
          disabled={saving || loading}
        >
          {saving ? "Saving..." : "Save changes"}
        </Button>
      </Box>
    </Box>
  );
};

export default GeneralSettings;
