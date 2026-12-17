"use client";
import React, { useEffect, useState } from "react";
import {
  Drawer,
  Box,
  IconButton,
  Typography,
  CircularProgress,
  Button,
} from "@mui/material";
import { IconX, IconArrowLeft } from "@tabler/icons-react";
import api from "@/utils/axios";
import ActivityCard from "@/app/components/common/ActivityCard";

interface ProductHistoryProps {
  open: boolean;
  onClose: () => void;
  productId: number | null;
}

const ProductHistory: React.FC<ProductHistoryProps> = ({
  open,
  onClose,
  productId,
}) => {
  const [history, setHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const limit = 50;

  useEffect(() => {
    if (open && productId) {
      setHistory([]);
      setPage(1);
      fetchHistory(1);
    } else {
      setHistory([]);
      setPage(1);
      setTotalItems(0);
    }
  }, [open, productId]);

  const fetchHistory = async (currentPage: number) => {
    setLoading(true);

    try {
      const res = await api.get(
        `product-tools/history?product_id=${productId}&page=${currentPage}&limit=${limit}`,
      );

      if (res.data?.IsSuccess) {
        const newData = res.data.info || [];
        setHistory((prev) =>
          currentPage === 1 ? newData : [...prev, ...newData],
        );
        setTotalItems(res.data.data?.totalItems || 0);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleSeeMore = () => {
    const nextPage = page + 1;
    setPage(nextPage);
    fetchHistory(nextPage);
  };

  const hasMore = history.length < totalItems;

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={onClose}
      PaperProps={{
        sx: {
          width: 500,
          maxWidth: "100%",
        },
      }}
    >
      <Box p={2}>
        <IconButton
          size="small"
          onClick={onClose}
          sx={{
            position: "absolute",
            right: 10,
            top: 10,
          }}
        >
          <IconX size={18} />
        </IconButton>

        <Box display="flex" alignItems="center">
          <IconButton size="small" onClick={onClose}>
            <IconArrowLeft size={18} />
          </IconButton>

          <Typography fontSize="1rem" fontWeight={500} color="text.primary">
            Tools Activities
          </Typography>
        </Box>

        {loading && history.length === 0 && (
          <Box display="flex" justifyContent="center" mt={4}>
            <CircularProgress />
          </Box>
        )}

        {/* Data */}
        {!loading && history.length > 0 && (
          <Box
            sx={{
              mt: 1,
              maxHeight: "80vh",
              overflow: "auto",
            }}
          >
            {history.map((addr, index) => {
              let color = "#0066ff";

              if (
                addr.module === "product_trades" ||
                addr.request_type === 129
              ) {
                color = "#FF7F00";
              }

              return (
                <ActivityCard
                  key={addr.id ?? index}
                  color={color}
                  label={addr.type_name || "Activity"}
                  userName={addr.user_name || "System"}
                  message={addr.message}
                  date={addr.date || "-"}
                />
              );
            })}

            {/* See More */}
            {hasMore && (
              <Box display="flex" justifyContent="center" my={2}>
                <Button
                  variant="outlined"
                  disabled={loading}
                  onClick={handleSeeMore}
                >
                  {loading ? <CircularProgress size={18} /> : "See More"}
                </Button>
              </Box>
            )}
          </Box>
        )}

        {!loading && history.length === 0 && (
          <Typography mt={3} textAlign="center" className="f-14" color="text.secondary">
            No activity found for this product.
          </Typography>
        )}
      </Box>
    </Drawer>
  );
};

export default ProductHistory;
