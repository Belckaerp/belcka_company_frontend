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
} from "@mui/material";
import api from "@/utils/axios";
import { useSession } from "next-auth/react";
import { User } from "next-auth";
import toast from "react-hot-toast";
import { Box } from "@mui/system";
import IOSSwitch from "@/app/components/common/IOSSwitch";
import Image from "next/image";
import SkeletonLoader from "@/app/components/SkeletonLoader";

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
  const [loading, setLoading] = useState<boolean>(false);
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
    // Fills the space it is given (System Administration card, Admin Panel tab); only the table scrolls.
    <Box sx={{ height: "100%", minHeight: 0, display: "flex", flexDirection: "column" }}>
      <Box
        display="flex"
        alignItems="center"
        justifyContent="space-between"
        gap={2}
        px={2}
        pt={2}
        pb={1.5}
      >
        <Box minWidth={0}>
          <Typography fontWeight={500}>Notification Settings</Typography>
          <Typography variant="body2" color="text.secondary">
            Choose which notifications are sent as a push message and shown in the feed.
          </Typography>
        </Box>
        {categories.length > 0 && (
          <Button
            variant="contained"
            onClick={saveNotifications}
            disabled={fetchNotification || loading}
            sx={{ flexShrink: 0 }}
          >
            {loading ? "Saving..." : "Save"}
          </Button>
        )}
      </Box>
      <TableContainer sx={{ px: 2, pb: 2, flex: 1, minHeight: 0 }}>
        <Table
          stickyHeader
          size="small"
          aria-label="Notification settings"
          className="keep-column-widths"
          sx={{
            border: 1,
            borderColor: "divider",
            borderRadius: 2,
            borderCollapse: "separate",
            "& .MuiTableCell-root": { px: 2, py: 1 },
          }}
        >
          <TableHead>
            <TableRow>
              <TableCell>Notification</TableCell>
              <TableCell align="center" sx={{ width: 120 }}>
                Push
              </TableCell>
              <TableCell align="center" sx={{ width: 120 }}>
                Feed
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
                    <TableRow sx={{ bgcolor: "grey.100" }}>
                      <TableCell>
                        <Typography variant="body2" fontWeight={500}>
                          {category.name}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          Turn on or off for the whole group
                        </Typography>
                      </TableCell>
                      <TableCell align="center">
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
                      <TableCell align="center">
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
                          <TableCell sx={{ pl: "32px !important" }}>
                            {notification.name}
                          </TableCell>
                          <TableCell align="center">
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
                          <TableCell align="center">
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
    </Box>
  );
}
