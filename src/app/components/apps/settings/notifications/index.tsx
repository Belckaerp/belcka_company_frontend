import React, { useEffect, useState } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Switch,
  Typography,
  CircularProgress,
  Button,
  Skeleton,
    Divider,
    Stack,
} from "@mui/material";
import api from "@/utils/axios";
import { useSession } from "next-auth/react";
import { User } from "next-auth";
import toast from "react-hot-toast";
import { Box } from "@mui/system";
import IOSSwitch from "@/app/components/common/IOSSwitch";
import Image from "next/image";
import SkeletonLoader from "@/app/components/SkeletonLoader";

// Header cells padded like the rows (the same look as the History tab).
const HEAD_CELL_SX = { py: "10.5px", px: "10px" } as const;

interface NotificationItem {
  id: number;
  name: string;
  trade_category_id: number;
  is_push: boolean;
  is_feed: boolean;
}

interface NotificationCategory {
  id: number;
  name: string;
  notifications: NotificationItem[];
}

export default function NotificationSettings() {
  const [categories, setCategories] = useState<NotificationCategory[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [fetchNotification, setFetchNotification] = useState<boolean>(true);

  const session = useSession();
  const user = session.data?.user as User & { company_id?: number | null };

  const fetchNotifications = async () => {
    setFetchNotification(true);
    try {
      const res = await api.get(
        `notifications/company-notifications?company_id=${user.company_id}`
      );
      if (res.data?.info) {
        setCategories(res.data.info);
      }
    } catch (err) {
      console.error("Failed to fetch notifications", err);
    }
    setFetchNotification(false);
  };
  useEffect(() => {
    if (user?.company_id) {
      fetchNotifications();
    }
  }, [user?.company_id]);

  const updateNotificationState = (
    categoryId: number,
    notificationId: number | "all",
    field: "is_push" | "is_feed",
    value: boolean
  ) => {
    setCategories((prev) =>
      prev.map((cat) => {
        if (cat.id === categoryId) {
          return {
            ...cat,
            notifications: cat.notifications.map((n) =>
              notificationId === "all"
                ? { ...n, [field]: value }
                : n.id === notificationId
                ? { ...n, [field]: value }
                : n
            ),
          };
        }
        return cat;
      })
    );
  };

  const saveNotifications = async () => {
    setLoading(true);
    try {
      const response = await api.post(
        `notifications/change-company-bulk-notifications`,
        {
          company_id: user.company_id,
          notifications: categories.flatMap((cat) =>
            cat.notifications.map((n) => ({
              notification_id: n.id,
              is_push: n.is_push,
              is_feed: n.is_feed,
            }))
          ),
        }
      );

      if (response.data.IsSuccess) {
        toast.success(response.data.message);
      } else {
        // toast.error("Update failed");
        fetchNotifications();
      }
    } catch (err) {
      console.error("Failed to update notification", err);
      fetchNotifications();
    }
    setLoading(false);
  };

  const getCategorySwitchState = (
    category: NotificationCategory,
    field: "is_push" | "is_feed"
  ) => {
    const allOn = category.notifications.every((n) => n[field]);
    const allOff = category.notifications.every((n) => !n[field]);

    if (allOn) return "on";
    if (allOff) return "off";
    return "indeterminate";
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', maxHeight: '100%' }}>
      {/* Toolbar like the History tab: short note on the left, action on the right */}
      <Stack direction="row" alignItems="center" justifyContent="space-between" gap={1} flexWrap="wrap" mx={2} mb={1.5} mt={0.5} minHeight={31}>
        <Typography variant="body2" color="text.secondary">
          Choose which notifications are sent as push and shown in the feed.
        </Typography>
        {categories.length > 0 && (
          <Button variant="contained" onClick={saveNotifications} disabled={fetchNotification}>
            {fetchNotification ? "Updating..." : "Update"}
          </Button>
        )}
      </Stack>
      <Divider />
      <TableContainer sx={{ flex: 1, minHeight: 0, maxHeight: "calc(93vh - 100px)" }}>
        <Table stickyHeader aria-label="sticky table" sx={{ "& td:first-of-type, & th:first-of-type": { pl: 2 } }}>
          <TableHead>
            <TableRow>
              <TableCell sx={HEAD_CELL_SX}>
                <Typography variant="subtitle2">Titles</Typography>
              </TableCell>
              <TableCell align="center" sx={HEAD_CELL_SX}>
                <Typography variant="subtitle2">Push</Typography>
              </TableCell>
              <TableCell align="center" sx={HEAD_CELL_SX}>
                <Typography variant="subtitle2">Feed</Typography>
              </TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {fetchNotification ? (
              <SkeletonLoader
                columns={[
                  { name: "Title" },
                  { name: "Push" },
                  { name: "Feed" },
                ]}
                rowCount={5}
              />
            ) : categories.length === 0 ? (
              <TableRow>
                <TableCell colSpan={3}>
                  <Box
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      height: "calc(50vh - 100px)",
                    }}
                  >
                    <Image
                      src="/images/no-data.png"
                      alt="No data"
                      style={{
                        maxWidth: "100%",
                        maxHeight: "100%",
                      }}
                      width={200}
                      height={200}
                    />
                  </Box>
                </TableCell>
              </TableRow>
            ) : (
              <>
                {categories.map((category) => (
                  <React.Fragment key={category.id}>
                    <TableRow sx={{ background: "#f8f9fa" }}>
                      <TableCell colSpan={1} sx={{ padding: "6px 10px" }}>
                        <Typography fontWeight="bold" color="#7D92A9">
                          {category.name}
                        </Typography>
                      </TableCell>
                      <TableCell align="center" sx={{ padding: "6px 10px" }}>
                        <IOSSwitch
                          checked={
                            getCategorySwitchState(category, "is_push") === "on"
                          }
                          onChange={(e) =>
                            updateNotificationState(
                              category.id,
                              "all",
                              "is_push",
                              e.target.checked
                            )
                          }
                        />
                      </TableCell>
                      <TableCell align="center" sx={{ padding: "6px 10px" }}>
                        <IOSSwitch
                          checked={
                            getCategorySwitchState(category, "is_feed") === "on"
                          }
                          onChange={(e) =>
                            updateNotificationState(
                              category.id,
                              "all",
                              "is_feed",
                              e.target.checked
                            )
                          }
                        />
                      </TableCell>
                    </TableRow>

                    {category.notifications.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={3}>
                          <Skeleton
                            variant="rectangular"
                            height={50}
                            sx={{ borderRadius: 1 }}
                          />
                        </TableCell>
                      </TableRow>
                    ) : (
                      category.notifications.map((notification) => (
                        <TableRow key={notification.id}>
                          <TableCell sx={{ padding: "6px 10px" }}>
                            {notification.name}
                          </TableCell>
                          <TableCell align="center" sx={{ padding: "6px 10px" }}>
                            <IOSSwitch
                              checked={notification.is_push}
                              onChange={(e) =>
                                updateNotificationState(
                                  category.id,
                                  notification.id,
                                  "is_push",
                                  e.target.checked
                                )
                              }
                            />
                          </TableCell>
                          <TableCell align="center" sx={{ padding: "6px 10px" }}>
                            <IOSSwitch
                              checked={notification.is_feed}
                              onChange={(e) =>
                                updateNotificationState(
                                  category.id,
                                  notification.id,
                                  "is_feed",
                                  e.target.checked
                                )
                              }
                            />
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </React.Fragment>
                ))}
              </>
            )}
          </TableBody>
        </Table>
      </TableContainer>
      <Divider />
      <Box sx={{ px: 3, py: 1.25 }}>
          <Typography color="textSecondary" fontSize="0.75rem">{categories.reduce((n, c) => n + c.notifications.length, 0)} Rows</Typography>
      </Box>
    </Box>
  );
}
