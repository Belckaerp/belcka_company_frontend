"use client";
import React, { useCallback, useEffect, useState } from "react";
import {
  Drawer,
  Box,
  Grid,
  IconButton,
  Typography,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Stack,
  Tooltip,
} from "@mui/material";
import api from "@/utils/axios";
import { IconArrowBackUp, IconArrowLeft, IconTrash } from "@tabler/icons-react";
import toast from "react-hot-toast";

interface ArchivePurchaseOrderProps {
  open: boolean;
  onClose: () => void;
  onWorkUpdated?: () => void;
  companyId?: number | null;
}

const ArchivePurchaseOrder: React.FC<ArchivePurchaseOrderProps> = ({
  open,
  onClose,
  onWorkUpdated,
  companyId,
}) => {
  const [data, setData] = useState<any[]>([]);
  const [openDialog, setOpenDialog] = useState(false);
  const [selectedItem, setSelectedItem] = useState<{
    id: number;
    action: "restore" | "delete";
  } | null>(null);
  // Fetch data
  const fetchProjects = useCallback(async () => {
    if (!companyId) return;

    try {
      const res = await api.get(
        `purchase-orders/archive-list?company_id=${companyId}`,
      );

      if (res.data) {
        setData(res.data.info);
      }
    } catch (err) {
      console.error("Failed to fetch archive products", err);
    }
  }, [companyId]);

  useEffect(() => {
    if (open == true) {
      fetchProjects();
    }
  }, [open]);

  const handleConfirmAction = async () => {
    if (!selectedItem) return;

    try {
      const payload = {
        id: selectedItem.id,
      };

      if (selectedItem.action === "restore") {
        const response = await api.post("purchase-orders/unarchive", payload);
        if (response.data.IsSuccess) {
          toast.success(response.data.message);
          fetchProjects();
          onWorkUpdated?.();
          onClose?.();
        }
      } else if (selectedItem.action === "delete") {
        const response = await api.post(`purchase-orders/delete`, payload);
        if (response.data.IsSuccess) {
          toast.success(response.data.message);
          fetchProjects();
          onWorkUpdated?.();
          onClose?.();
        }
      }
    } catch (err) {
      console.error("Action failed", err);
    }
  };

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={onClose}
      sx={{
        width: 380,
        flexShrink: 0,
        "& .MuiDrawer-paper": {
          width: 380,
          padding: 2,
          backgroundColor: "#f9f9f9",
          display: "flex",
          flexDirection: "column",
        },
      }}
    >
      <Box
        sx={{
          flex: 1,
          overflowY: "auto",
          paddingRight: 1,
        }}
      >
        <Box className="task-form">
          <Grid container>
            <Grid size={{ xs: 12, lg: 12 }}>
              <Box display="flex" alignItems="center" gap={1} mb={1.5}>
                <IconButton size="small" onClick={onClose} aria-label="Back">
                  <IconArrowLeft size={18} />
                </IconButton>
                <Typography fontSize="1rem" fontWeight={500} color="text.primary">
                  Archived purchase orders
                </Typography>
                {data.length > 0 && (
                  <Typography fontSize="0.8125rem" color="text.secondary">
                    ({data.length})
                  </Typography>
                )}
              </Box>

              {data.length === 0 ? (
                <Box
                  p={3}
                  textAlign="center"
                  sx={{ border: "1px dashed", borderColor: "divider", borderRadius: "8px" }}
                >
                  <Typography className="f-14" color="textSecondary">
                    No archived purchase orders.
                  </Typography>
                </Box>
              ) : (
                <Stack spacing={1}>
                  {data.map((item, index) => (
                    <Box
                      key={item.id ?? index}
                      display="flex"
                      alignItems="center"
                      justifyContent="space-between"
                      gap={1}
                      sx={{
                        px: 1.5,
                        py: 1,
                        bgcolor: "background.paper",
                        border: "1px solid",
                        borderColor: "divider",
                        borderRadius: "8px",
                        transition: "border-color 0.15s",
                        "&:hover": { borderColor: "primary.main" },
                      }}
                    >
                      <Box minWidth={0}>
                        <Typography fontSize="0.75rem" color="text.secondary" lineHeight={1.3}>
                          Order ID
                        </Typography>
                        <Typography
                          className="f-14"
                          fontWeight={500}
                          color="text.primary"
                          noWrap
                          title={item.order_id || ""}
                        >
                          {item.order_id || "-"}
                        </Typography>
                      </Box>
                      <Box display="flex" flexShrink={0}>
                        <Tooltip title="Restore">
                          <IconButton
                            color="primary"
                            size="small"
                            onClick={() => {
                              setSelectedItem({ id: item.id, action: "restore" });
                              setOpenDialog(true);
                            }}
                          >
                            <IconArrowBackUp size={18} />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Delete">
                          <IconButton
                            color="error"
                            size="small"
                            onClick={() => {
                              setSelectedItem({ id: item.id, action: "delete" });
                              setOpenDialog(true);
                            }}
                          >
                            <IconTrash size={18} />
                          </IconButton>
                        </Tooltip>
                      </Box>
                    </Box>
                  ))}
                </Stack>
              )}
            </Grid>
          </Grid>
        </Box>
      </Box>

      <Box pt={1.5} display="flex" justifyContent="flex-end">
        <Button color="inherit" variant="outlined" onClick={onClose}>
          Close
        </Button>
      </Box>

      <Dialog open={openDialog} onClose={() => setOpenDialog(false)}>
        <DialogTitle>
          {selectedItem?.action === "restore"
            ? "Restore purchase order"
            : "Confirm Deletion"}
        </DialogTitle>
        <DialogContent>
          <Typography color="textSecondary">
            Are you sure you want to <strong>{selectedItem?.action}</strong>{" "}
            this purchase order?
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() => setOpenDialog(false)}
            variant="outlined"
            color="primary"
          >
            Cancel
          </Button>
          <Button
            color="error"
            variant="contained"
            onClick={() => {
              handleConfirmAction();
              setOpenDialog(false);
            }}
          >
            {selectedItem?.action === "restore" ? "Confirm" : "Delete"}
          </Button>
        </DialogActions>
      </Dialog>
    </Drawer>
  );
};

export default ArchivePurchaseOrder;
