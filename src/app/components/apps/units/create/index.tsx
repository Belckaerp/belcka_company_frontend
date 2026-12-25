import React from "react";
import {
  Box,
  IconButton,
  Typography,
  Button,
  FormControl,
  Select,
  MenuItem,
  SelectChangeEvent,
  Dialog,
} from "@mui/material";
import { IconArrowLeft as ArrowBackIcon, IconX } from "@tabler/icons-react";
import CustomTextField from "@/app/components/forms/theme-elements/CustomTextField";
import { Stack } from "@mui/system";
import { modalFooterSx } from "@/utils/theme/compactTokens";

const typeMap: Record<string, string> = {
  1: "Length",
  2: "Weight",
  3: "Pack off",
};

interface FormData {
  name: string;
  company_id: string | number;
  type: string;
}

interface CreateUnitProps {
  open: boolean;
  onClose: () => void;
  formData: FormData;
  setFormData: React.Dispatch<React.SetStateAction<FormData>>;
  handleSubmit: (e: React.FormEvent) => void;
  isSaving: boolean;
}

const CreateUnit: React.FC<CreateUnitProps> = ({
  open,
  onClose,
  formData,
  setFormData,
  handleSubmit,
  isSaving,
}) => {
  const handleTextChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    const { name, value } = e.target;
    setFormData((prevData) => ({
      ...prevData,
      [name]: value,
    }));
  };

  const handleSelectChange = (e: SelectChangeEvent<string>) => {
    const { name, value } = e.target;
    setFormData((prevData) => ({
      ...prevData,
      [name]: value,
    }));
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth={false}
      PaperProps={{
        sx: {
          width: 450,
          maxWidth: "calc(100% - 32px)",
          borderRadius: 3,
        },
      }}
    >
      <Box display="flex" flexDirection="column" height="100%" minHeight={0}>
        <Box display="flex" alignItems="center" flexWrap="wrap" p={1}>
          <IconButton size="small" onClick={onClose} aria-label="close drawer">
            <ArrowBackIcon size={18} />
          </IconButton>
          <Typography variant="h6" fontWeight={500}>
            Add Unit
          </Typography>
          <IconButton
            size="small"
            aria-label="Close"
            onClick={onClose}
            sx={{ ml: "auto" }}
          >
            <IconX size={18} />
          </IconButton>
        </Box>

        <Box flex={1} minHeight={0} overflow="auto" p={2}>
          <form id="unit-create-form" onSubmit={handleSubmit} className="address-form">
            <Box>
              <Typography>Name</Typography>
              <CustomTextField
                id="name"
                name="name"
                className="custom_font"
                placeholder="Enter name..."
                value={formData.name}
                onChange={handleTextChange}
                variant="outlined"
                fullWidth
              />

              <Stack mt={2}>
                <Typography color="#1a1a1a" component="label" htmlFor="type">
                  Unit Type
                </Typography>
                <FormControl fullWidth>
                  <Select
                    id="type"
                    name="type"
                    value={formData.type || ""}
                    onChange={handleSelectChange}
                    displayEmpty
                    sx={{
                      "& .MuiOutlinedInput-notchedOutline": {
                        borderColor: "#e0e0e0",
                      },
                      "&:hover .MuiOutlinedInput-notchedOutline": {
                        borderColor: "#bdbdbd",
                      },
                      "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
                        borderColor: "#50ABFF",
                      },
                    }}
                    renderValue={(value) =>
                      value ? (
                        <Typography sx={{ fontSize: "0.875rem" }} component="span">
                          {typeMap[value] || "Select unit type"}
                        </Typography>
                      ) : (
                        <Typography color="#999" component="span">
                          Select unit type
                        </Typography>
                      )
                    }
                  >
                    {Object.entries(typeMap).map(([key, label]) => (
                      <MenuItem key={key} value={key}>
                        {label}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Stack>
            </Box>

          </form>
        </Box>
        <Box sx={modalFooterSx}>
          <Button variant="outlined" onClick={onClose}>
            Close
          </Button>
          <Button
            variant="contained"
            type="submit"
            form="unit-create-form"
            disabled={isSaving}
          >
            {isSaving ? "Saving..." : "Save"}
          </Button>
        </Box>
      </Box>
    </Dialog>
  );
};

export default CreateUnit;
