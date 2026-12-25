import React, { useEffect, useState } from "react";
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
import api from "@/utils/axios";
import { Stack } from "@mui/system";
import { modalFooterSx } from "@/utils/theme/compactTokens";

const typeMap: Record<string, string> = {
  1: "Length",
  2: "Weight",
  3: "Pack off",
};

interface FormData {
  id: number;
  name: string;
  company_id: string | number;
  type: string;
}

interface EditUnitProps {
  id: number | null;
  companyId: number | null;
  open: boolean;
  onClose: () => void;
  formData: FormData;
  setFormData: React.Dispatch<React.SetStateAction<FormData>>;
  EditUnit: (e: React.FormEvent) => void;
  isSaving: boolean;
}

const EditUnit: React.FC<EditUnitProps> = ({
  id,
  companyId,
  open,
  onClose,
  formData,
  setFormData,
  EditUnit,
  isSaving,
}) => {
  const handleChange = (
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

  // Fetch data
  const fetchTasks = async () => {
    try {
      const res = await api.get(`units/get?id=${id}&company_id=${companyId}`);
      if (res.data && res.data.info) {
        const task = res.data.info[0];
        setFormData({
          id: task.id,
          name: task.name || "",
          company_id: task.company_id || "",
          type: task.type || "",
        });
      }
    } catch (err) {
      console.error("Failed to fetch unit", err);
    }
  };

  useEffect(() => {
    if (open && id) {
      fetchTasks();
    }
  }, [id, open]);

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
            Edit Unit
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
          <form id="unit-edit-form" onSubmit={EditUnit} className="address-form">
            <Box>
              <Typography>Name</Typography>
              <CustomTextField
                id="name"
                name="name"
                placeholder="Enter name..."
                className="custom_font"
                value={formData.name}
                onChange={handleChange}
                variant="outlined"
                fullWidth
              />
              <Stack mt={2}>
                <Typography>Unit Type</Typography>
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
                        <Typography
                          sx={{ fontSize: "0.875rem" }}
                          component="span"
                        >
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
            form="unit-edit-form"
            disabled={isSaving}
          >
            {isSaving ? "Saving..." : "Save"}
          </Button>
        </Box>
      </Box>
    </Dialog>
  );
};

export default EditUnit;
