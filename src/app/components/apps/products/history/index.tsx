"use client";
import React, { useEffect, useState } from "react";
import {
  Typography,
  Box,
  Button,
  CircularProgress,
} from "@mui/material";
import Drawer, { PopupHeader, popupBodySx } from "@/app/components/common/CenterDrawer";
import { useSession } from "next-auth/react";
import { User } from "next-auth";
import api from "@/utils/axios";
import ActivityCard from "@/app/components/common/ActivityCard";

interface ProductProps {
  open: boolean;
  onClose: () => void;
}

const ProductHistory: React.FC<ProductProps> = ({ open, onClose }) => {
  const [history, setHistory] = useState<any[]>([]);
  const [page, setPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  const limit = 20;
  const session = useSession();
  const user = session.data?.user as User & { company_id?: number | null };
  const [loading, setLoading] = useState<boolean>(false);

  const fetchHistories = async (currentPage: number) => {
    setLoading(true);
    try {
      const allowedTypes = "117, 119, 120, 125";
      const res = await api.get(
        `requests/get-history?company_id=${user.company_id}&type=${allowedTypes}&page=${currentPage}&limit=${limit}`,
      );
      if (res.data?.IsSuccess) {
        const newData = res.data.info || [];

        setHistory((prev) =>
          currentPage === 1 ? newData : [...prev, ...newData],
        );

        setTotalItems(res.data.data?.totalItems || 0);
      }
    } catch (err) {
      console.error("Failed to fetch history", err);
    }
    setLoading(false);
  };

  useEffect(() => {
    if (open == true) {
      fetchHistories(page);
    }
  }, [open]);

  const handleSeeMore = () => {
    const nextPage = page + 1;
    setPage(nextPage);
    fetchHistories(nextPage);
  };

  const hasMore = history.length < totalItems;

  return (
    <Box>
      <Drawer
        anchor="right"
        open={open}
        onClose={() => onClose()}
        PaperProps={{
          sx: {
            width: 500,
            maxWidth: "100%",
            "& .MuiDrawer-paper": {
              width: 500,
              backgroundColor: "#fff",
              display: "flex",
              flexDirection: "column",
            },
          },
        }}
      >
        <Box display="flex" flexDirection="column" height="100%" minHeight={0}>
          <PopupHeader title="Product Activities" onClose={() => onClose()} />

          {/* Activity History List */}
          <Box sx={popupBodySx}>
            {loading && history.length === 0 ? (
              <Box display="flex" justifyContent="center" mt={4}>
                <CircularProgress />
              </Box>
            ) : history.length > 0 ? (
              <Box sx={{ flex: 1, overflowY: "auto" }}>
                <Box
                  sx={{
                    maxHeight: history.length > 3 ? "auto" : "auto",
                    overflow: history.length > 3 ? "auto" : "visible",
                    pr: 0,
                  }}
                >
                  {history.map((addr, index) => {
                    let color = "";

                    switch (addr.request_type) {
                      case 120:
                        color = "#0066ffff";
                        break;
                      case 125:
                        color = "#A600FF";
                        break;
                      case 119:
                        color = "#FF7F00";
                        break;
                      case 117:
                        color = "#32A852";
                        break;
                      default:
                        color = "#949090ff";
                    }

                    return (
                      <ActivityCard
                        key={addr.id ?? index}
                        color={color}
                        label={addr.type_name}
                        userName={addr.user_name}
                        message={addr.message}
                        date={addr.date}
                      />
                    );
                  })}
                </Box>

                {hasMore && (
                  <Box display="flex" justifyContent="center" my={2}>
                    <Button
                      variant="outlined"
                      disabled={loading}
                      onClick={handleSeeMore}
                      startIcon={loading && <CircularProgress size={16} />}
                    >
                      See More
                    </Button>
                  </Box>
                )}
              </Box>
            ) : (
              <>
                <Typography mt={2} ml={2} className="f-14" color="text.secondary">
                  No activity found for products.
                </Typography>
              </>
            )}
          </Box>
        </Box>
      </Drawer>
    </Box>
  );
};

export default ProductHistory;
