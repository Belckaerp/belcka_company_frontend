"use client";
import React, { useEffect, useState } from "react";
import {
  Typography,
  Box,
  Button,
  IconButton,
  Drawer,
  CircularProgress,
} from "@mui/material";
import { IconX, IconArrowLeft } from "@tabler/icons-react";
import { useSession } from "next-auth/react";
import { User } from "next-auth";
import api from "@/utils/axios";
import ActivityCard from "@/app/components/common/ActivityCard";

interface ProductProps {
  open: boolean;
  onClose: () => void;
}

const HireOrderHistory: React.FC<ProductProps> = ({ open, onClose }) => {
  const [history, setHistory] = useState<any[]>([]);
  const [page, setPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  const limit = 20;
  const session = useSession();
  const user = session.data?.user as User & { company_id?: number | null };
  const [loading, setLoading] = useState<boolean>(true);

  const fetchHistories = async (currentPage: number) => {
    setLoading(true);
    try {
      const res = await api.get(
        `requests/get-history?company_id=${user.company_id}&type=131&page=${currentPage}&limit=${limit}`,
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
    } else {
      setLoading(true);
      setHistory([]);
      setPage(1);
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
              padding: 2,
              backgroundColor: "#f9f9f9",
              display: "flex",
              flexDirection: "column",
            },
          },
        }}
      >
        <Box
          sx={{
            p: 2,
            display: "flex",
            flexDirection: "column",
            height: "100%",
            overflow: "hidden",
          }}
        >
          {/* Close Button */}
          <IconButton
            aria-label="close"
            onClick={() => onClose()}
            size="small"
            sx={{
              position: "absolute",
              right: 0,
              top: 8,
              color: (theme) => theme.palette.grey[900],
              backgroundColor: "transparent",
              zIndex: 10,
            }}
          >
            <IconX size={18} />
          </IconButton>

          {/* Activity History List */}

          <Box
            display="flex"
            flexDirection="column"
            flex={1}
            overflow="hidden"
            className="address-form"
          >
            <Box
              display={"flex"}
              alignContent={"center"}
              alignItems={"center"}
              flexWrap={"wrap"}
              pb={1}
            >
              <IconButton size="small" onClick={() => onClose()}>
                <IconArrowLeft size={18} />
              </IconButton>
              <Typography fontSize="1rem" fontWeight={500} color="text.primary">
                Hire History
              </Typography>
            </Box>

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
                      case 131:
                        color = "#0066ffff";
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
                  No activity found for hire history.
                </Typography>
              </>
            )}
          </Box>
        </Box>
      </Drawer>
    </Box>
  );
};

export default HireOrderHistory;
