"use client";

import React, { useEffect, useState } from "react";
import { Box, Button, IconButton, Typography, Dialog } from "@mui/material";
import { IconArrowLeft as ArrowBackIcon } from "@tabler/icons-react";
import { IconX } from "@tabler/icons-react";
import api from "@/utils/axios";

interface Props {
  open: boolean;
  onClose: () => void;
  companyId: number | null;
}
import toast from "react-hot-toast";
import { AxiosResponse } from "axios";
import TiptapEditor from "@/app/(DashboardLayout)/forms/form-tiptap/TiptapEditor";
import { modalFooterSx } from "@/utils/theme/compactTokens";

const TermsAndConditions: React.FC<Props> = ({ open, onClose, companyId }) => {
  const [data, setData] = useState<any[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [description, setDescription] = useState("");
  const fetchConditions = async () => {
    try {
      const res = await api.get(
        `company/terms-conditions?company_id=${companyId}`,
      );

      if (res.data.IsSuccess) {
        if (res.data.IsSuccess) {
          setData(res.data.info.description || "");
          setDescription(res.data.info.description || "");
        }
      }
    } catch (error) {}
  };

  useEffect(() => {
    fetchConditions();
  }, [open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    try {
      const res: AxiosResponse<any> = await api.post(
        "company/terms-conditions",
        {
          company_id: Number(companyId),
          description: description,
        },
      );

      if (res.data.IsSuccess) {
        toast.success(res.data.message);
        onClose?.();
      } else {
        toast.error(res.data.message);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsSaving(false);
    }
  };
  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth={false}
      PaperProps={{
        sx: {
          width: 500,
          maxWidth: "calc(100% - 32px)",
          borderRadius: 3,
          p: 2,
        },
      }}
    >
      <Box
        display={"flex"}
        alignItems={"center"}
        justifyContent={"space-between"}
      >
        <Box display="flex" alignItems="center" gap={1}>
          <IconButton size="small" onClick={onClose}>
            <ArrowBackIcon size={18} />
          </IconButton>
          <Typography fontSize="1rem" fontWeight={500} color="text.primary">
            Terms and conditions
          </Typography>
        </Box>
        <IconButton size="small" onClick={onClose}>
          <IconX size={18} />
        </IconButton>
      </Box>
      <Box
        sx={{
          flex: 1,
          p: 1,
          overflowY: "auto",
          mt: 3,
        }}
      >
        <form
          className="task-form"
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
            }
          }}
        >
          <Box>
            <Box display={"flex"} alignItems={"center"}>
              <Box className="form_inputs">
                <TiptapEditor content={data} onChange={setDescription} />
              </Box>
            </Box>
          </Box>
        </form>
      </Box>
      <Box sx={{ ...modalFooterSx, mx: -2, mb: -2, mt: 2 }}>
        <Button variant="outlined" onClick={onClose}>
          Close
        </Button>
        <Button
          variant="contained"
          type="submit"
          onClick={handleSubmit}
          disabled={isSaving}
        >
          {isSaving ? "Saving..." : "Save"}
        </Button>
      </Box>
    </Dialog>
  );
};

export default TermsAndConditions;
