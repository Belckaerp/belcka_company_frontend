import React from "react";
import {
  Box,
  Grid,
  Typography,
  Button,
  Autocomplete,
  Tabs,
  Tab,
} from "@mui/material";
import Drawer, { PopupFooter, PopupHeader, popupBodySx } from "@/app/components/common/CenterDrawer";
import CustomTextField from "@/app/components/forms/theme-elements/CustomTextField";
import { pillTabsSx } from "@/utils/theme/compactTokens";

interface Trade {
  id: string | number | null;
  name: string;
}

interface FormData {
  name: string;
  trade_id: string | number | null;
  company_id: string | number;
  duration: number;
  rate: number;
  units: string;
  is_pricework: boolean;
  repeatable_job: boolean;
}

interface CreateTaskProps {
  open: boolean;
  onClose: () => void;
  formData: FormData;
  setFormData: React.Dispatch<React.SetStateAction<FormData>>;
  handleSubmit: (e: React.FormEvent) => void;
  trade: Trade[];
  isSaving: boolean;
}

const CreateTask: React.FC<CreateTaskProps> = ({
  open,
  onClose,
  formData,
  setFormData,
  handleSubmit,
  trade,
  isSaving,
}) => {
  const activeTab = formData.is_pricework ? 1 : 0;

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    const { name, value } = e.target;

    if (name === "duration") {
      if (value === "" || /^\d+$/.test(value)) {
        setFormData((prev: any) => ({ ...prev, duration: value }));
      }
      return;
    }

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    if (newValue === 0) {
      setFormData((prev) => ({
        ...prev,
        repeatable_job: true,
        is_pricework: false,
      }));
    } else {
      setFormData((prev) => ({
        ...prev,
        is_pricework: true,
        repeatable_job: false,
      }));
    }
  };

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={onClose}
      sx={{
        width: 400,
        flexShrink: 0,
        "& .MuiDrawer-paper": {
          width: 400,
          backgroundColor: "#fff",
        },
      }}
    >
      <Box
        component="form"
        onSubmit={handleSubmit}
        className="address-form"
        sx={{ display: "flex", flexDirection: "column", height: "100%", minHeight: 0 }}
      >
        <PopupHeader title="Add Template" onClose={onClose} />

        <Box sx={popupBodySx}>
          <Grid container>
            <Grid size={{ lg: 12, xs: 12 }}>
              <Tabs
                className="address-sidebar-tabs"
                value={activeTab}
                onChange={handleTabChange}
                aria-label="Sidebar Tabs"
                TabIndicatorProps={{ style: { display: "none" } }}
                sx={[pillTabsSx, { mt: 1, mb: 2 }]}
              >
                {["Daywork", "Pricework"].map((label, index) => (
                  <Tab
                    key={label}
                    label={label}
                  />
                ))}
              </Tabs>

              <Typography variant="body2" mt={2}>
                Name
              </Typography>
              <CustomTextField
                id="name"
                name="name"
                className="custom_input"
                placeholder="Enter address name.."
                value={formData.name}
                onChange={handleChange}
                variant="outlined"
                inputProps={{ maxLength: 60 }}
                fullWidth
              />

              {activeTab === 1 && (
                <>
                  <Typography variant="body2" mt={2}>
                    Units
                  </Typography>
                  <CustomTextField
                    id="units"
                    name="units"
                    className="custom_input"
                    placeholder="Enter units.."
                    value={formData.units}
                    onChange={handleChange}
                    variant="outlined"
                    fullWidth
                  />
                </>
              )}

              <Typography variant="body2" mt={2}>
                Recommended duration
              </Typography>
              <CustomTextField
                id="duration"
                name="duration"
                type="text"
                className="custom_input"
                placeholder="Enter minutes.."
                value={formData.duration === 0 ? "" : formData.duration}
                onChange={handleChange}
                inputProps={{
                  inputMode: "numeric",
                  pattern: "[0-9]*",
                }}
                variant="outlined"
                fullWidth
              />

              {/* Show rate input only on Pricework tab */}
              {activeTab === 1 && (
                <>
                  <Typography variant="body2" mt={2}>
                    Rate
                  </Typography>
                  <CustomTextField
                    id="rate"
                    name="rate"
                    type="text"
                    className="custom_input"
                    placeholder="Enter rate.."
                    value={formData.rate === 0 ? "" : formData.rate}
                    onChange={(e: any) => {
                      const value = e.target.value;
                      if (/^\d*\.?\d{0,2}$/.test(value)) {
                        const numericValue = Number(value);

                        if (
                          value === "" ||
                          numericValue < 1000 ||
                          (numericValue === 1000 && !value.includes("."))
                        ) {
                          setFormData((prev) => ({
                            ...prev,
                            rate: value,
                          }));
                        }
                      }
                    }}
                    variant="outlined"
                    fullWidth
                  />
                </>
              )}

              <Typography variant="body2" mt={2}>
                Select Trade
              </Typography>
              <Autocomplete
                fullWidth
                id="trade_id"
                options={trade}
                value={
                  trade.find((user) => user.id === formData.trade_id) ?? null
                }
                onChange={(event, newValue) => {
                  setFormData({
                    ...formData,
                    trade_id: newValue ? newValue.id : null,
                  });
                }}
                getOptionLabel={(option) => option.name}
                isOptionEqualToValue={(option, value) =>
                  option.id === value.id
                }
                renderInput={(params) => (
                  <CustomTextField {...params} placeholder="Trades" />
                )}
              />
              <Typography variant="body1" mt={1}>
                You can choose only one trade
              </Typography>
            </Grid>
          </Grid>
        </Box>

        <PopupFooter>
          <Button
            color="inherit"
            variant="outlined"
            onClick={onClose}
          >
            Close
          </Button>
          <Button
            color="primary"
            variant="contained"
            type="submit"
            disabled={isSaving}
            className="drawer_buttons"
          >
            {isSaving ? "Saving..." : "Save"}
          </Button>
        </PopupFooter>
      </Box>
    </Drawer>
  );
};

export default CreateTask;
