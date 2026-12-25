"use client";

import React, { useEffect, useState } from "react";
import {
  Box,
  Button,
  IconButton,
  Typography,
} from "@mui/material";
import Drawer, { PopupFooter, PopupHeader, popupBodySx } from "@/app/components/common/CenterDrawer";
import { IconDownload } from "@tabler/icons-react";
import api from "@/utils/axios";

interface Props {
  open: boolean;
  onClose: () => void;
  companyId: number | null;
  id: any;
}

const CancelOrder: React.FC<Props> = ({ open, onClose, companyId, id }) => {
  const [product, setProduct] = useState<any>([]);
  const [loading, setLoading] = useState<boolean>(false);

  useEffect(() => {
    if (id > 0) {
      fetchOrderDetail();
    }
  }, [id]);

  const fetchOrderDetail = async () => {
    setLoading(true);
    try {
      const res = await api.get(
        `purchase-orders/detail?company_id=${companyId}&id=${id}&is_web=true`,
      );
      if (res.data?.IsSuccess) {
        setProduct(res.data.info || null);
      }
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  };

  const groupedCancelOrders = Object.values(
    (product?.purchase_orders || [])
      .flatMap((po: any) => po.cancel_orders || [])
      .reduce((acc: any, item: any) => {
        const date = item?.date_formate || "No Date";

        if (!acc[date]) {
          acc[date] = {
            date,
            items: [],
          };
        }

        acc[date].items.push(item);

        return acc;
      }, {}),
  );
  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={onClose}
      sx={{
        width: 450,
        "& .MuiDrawer-paper": {
          width: 450,
          backgroundColor: "#fff",
          display: "flex",
          flexDirection: "column",
        },
      }}
    >
      <PopupHeader
        title="Cancel Order"
        subtitle={product?.order_id}
        onClose={onClose}
      />
      <Box sx={popupBodySx}>
        <Typography
          color="textSecondary"
          variant="body1"
          fontWeight={500}
          className="f-14"
          sx={{
            display: "-webkit-box",
            WebkitBoxOrient: "vertical",
            WebkitLineClamp: 3,
            overflow: "hidden",
            textOverflow: "ellipsis",
            lineHeight: 1.25,
            maxWidth: 180,
            wordBreak: "break-word",
            mt: 2
          }}
        >
          {product?.supplier_name}
        </Typography>
        {groupedCancelOrders.map((group: any, index: number) => (
          <Box
            key={index}
            mt={2}
            position="relative"
            display="flex"
            alignItems="center"
            justifyContent="space-between"
          >
            <Box
              display="flex"
              justifyContent="space-between"
              alignItems="center"
              width="100%"
            >
              <Box display={"flex"} alignItems={"center"} gap={1}>
                <Typography
                  color="textSecondary"
                  variant="body1"
                  fontWeight={500}
                  className="f-14"
                >
                  {group.date}
                </Typography>
              </Box>

              <Box display={"flex"} fontSize="10px">
                <IconButton
                  color="primary"
                  onClick={async (e) => {
                    e.stopPropagation();

                    try {
                      setLoading(true);

                      const res = await api.post(
                        `purchase-orders/invoice?company_id=${companyId}&id=${id}&type=cancel`,
                      );

                      if (res.data.IsSuccess) {
                        const invoiceUrl = res.data.invoice;

                        if (!invoiceUrl) return;

                        window.open(
                          invoiceUrl,
                          "_blank",
                          "noopener,noreferrer",
                        );
                      }
                    } catch (error) {
                      console.error("Failed to open invoice:", error);
                    } finally {
                      setLoading(false);
                    }
                  }}
                >
                  <IconDownload />
                </IconButton>
              </Box>
            </Box>
          </Box>
        ))}
      </Box>
      <PopupFooter>
        <Button
          color="inherit"
          onClick={onClose}
          variant="outlined"
        >
          Close
        </Button>
      </PopupFooter>
    </Drawer>
  );
};

export default CancelOrder;
