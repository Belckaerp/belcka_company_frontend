import React from "react";
import {
  Box,
  Typography,
  Button,
} from "@mui/material";
import Drawer, { PopupFooter, PopupHeader, popupBodySx } from "@/app/components/common/CenterDrawer";
import CustomTextField from "@/app/components/forms/theme-elements/CustomTextField";

interface FormData {
  name: string;
  company_id: string | number;
}

interface CreateLocationProps {
  open: boolean;
  onClose: () => void;
  formData: FormData;
  setFormData: React.Dispatch<React.SetStateAction<FormData>>;
  handleSubmit: (e: React.FormEvent) => void;
  isSaving: boolean;
}

const CreateLocation: React.FC<CreateLocationProps> = ({
  open,
  onClose,
  formData,
  setFormData,
  handleSubmit,
  isSaving,
}) => {
  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;

    setFormData((prevData) => ({
      ...prevData,
      [name]: value,
    }));
  };

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={onClose}
      sx={{
        width: 350,
        flexShrink: 0,
        "& .MuiDrawer-paper": {
          width: 350,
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
        <PopupHeader title="Add Location" onClose={onClose} />

        <Box sx={popupBodySx}>
          <Typography variant="body2">
            Name
          </Typography>
          <CustomTextField
            id="name"
            name="name"
            className="custom_input"
            placeholder="Enter name.."
            value={formData.name}
            onChange={handleChange}
            variant="outlined"
            inputProps={{ maxLength: 50 }}
            fullWidth
          />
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

export default CreateLocation;
