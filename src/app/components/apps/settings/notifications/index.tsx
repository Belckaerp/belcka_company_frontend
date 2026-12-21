import React, { useEffect, useMemo, useState } from "react";
import { Box, Button, ButtonBase, Skeleton, Typography } from "@mui/material";
import {
  IconBell,
  IconBriefcase,
  IconBuilding,
  IconCalendarEvent,
  IconCar,
  IconCheck,
  IconChevronDown,
  IconChevronRight,
  IconClock,
  IconFileText,
  IconSettings,
  IconShieldCheck,
  IconShoppingCart,
  IconUsers,
  IconUsersGroup,
} from "@tabler/icons-react";
import api from "@/utils/axios";
import { useSession } from "next-auth/react";
import { User } from "next-auth";
import toast from "react-hot-toast";
import CustomCheckbox from "@/app/components/forms/theme-elements/CustomCheckbox";
import SearchField from "@/app/components/apps/surveys/shared/SearchField";
import { modalOutlinedBtnSx, modalPrimaryBtnSx } from "@/app/components/apps/surveys/shared/FormModal";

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

type Channel = "is_push" | "is_feed";

const LINE = "#e0e3e6";
const MUTED = "#777e89";
const TEXT = "#11142d";
const PAPER = "#fafbfb";

// A group's icon from its name (the client's groups each have one).
const ICONS: [RegExp, React.ElementType][] = [
  [/registration|company|client/i, IconBuilding],
  [/team/i, IconUsersGroup],
  [/user|employee|people|hr\b/i, IconUsers],
  [/leave|holiday/i, IconCalendarEvent],
  [/time|sheet|shift|payroll|payment|expense|pricework|clock|bookkeep/i, IconClock],
  [/project|task|commercial|survey|case|address/i, IconBriefcase],
  [/safety|incident|hazard|h&s/i, IconShieldCheck],
  [/store|product|order|stock|procure|supplier|tool|collect/i, IconShoppingCart],
  [/vehicle|fleet|driver/i, IconCar],
  [/document|contract|certificate|form/i, IconFileText],
  [/system|setting|permission|account/i, IconSettings],
];
const iconFor = (name: string) => ICONS.find(([re]) => re.test(name))?.[1] ?? IconBell;

// Disabled blue button (client's .button.primary:disabled): the same blue, faded, white text.
const disabledPrimarySx = { "&.Mui-disabled": { bgcolor: "primary.main", color: "#fff", opacity: 0.4 } };
// Group heading and rows share the client's grid: name, then a 70px Push and a 70px Feed column.
const gridSx = { display: "grid", gridTemplateColumns: { xs: "minmax(0,1fr) 52px 52px", md: "minmax(0,1fr) 70px 70px" }, alignItems: "center", gap: "5px" };
// 15px box like the client's native checkbox (CustomCheckbox's icon has a 4px left margin of its own)
const checkboxSx = { p: 0, "& > span": { ml: 0 } };

const snapshot = (cats: NotificationCategory[]) =>
  JSON.stringify(cats.map((c) => c.notifications.map((n) => [n.id, !!n.is_push, !!n.is_feed])));

// System Administration › General › Notifications (client's design): heading with Save changes (and Discard once
// something changed), totals, search / Enabled only / Expand all, then one card per group with Push and Feed for
// the whole group; open a group to set each notification. Same API and bulk save as before.
export default function NotificationSettings() {
  const [categories, setCategories] = useState<NotificationCategory[]>([]);
  const [saved, setSaved] = useState<NotificationCategory[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [fetchNotification, setFetchNotification] = useState<boolean>(true);
  const [justSaved, setJustSaved] = useState(false);
  const [query, setQuery] = useState("");
  const [enabledOnly, setEnabledOnly] = useState(false);
  const [open, setOpen] = useState<number[]>([]);

  const session = useSession();
  const user = session.data?.user as User & { company_id?: number | null };

  const fetchNotifications = async () => {
    setFetchNotification(true);
    try {
      const res = await api.get(`notifications/company-notifications?company_id=${user.company_id}`);
      if (res.data?.info) {
        setCategories(res.data.info);
        setSaved(res.data.info);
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.company_id]);

  const update = (categoryId: number, notificationId: number | "all", field: Channel, value: boolean) => {
    setJustSaved(false);
    setCategories((prev) =>
      prev.map((cat) =>
        cat.id !== categoryId
          ? cat
          : {
              ...cat,
              notifications: cat.notifications.map((n) => (notificationId === "all" || n.id === notificationId ? { ...n, [field]: value } : n)),
            },
      ),
    );
  };

  const saveNotifications = async () => {
    setLoading(true);
    try {
      const response = await api.post(`notifications/change-company-bulk-notifications`, {
        company_id: user.company_id,
        notifications: categories.flatMap((cat) =>
          cat.notifications.map((n) => ({
            notification_id: n.id,
            is_push: n.is_push,
            is_feed: n.is_feed,
          })),
        ),
      });

      if (response.data.IsSuccess) {
        toast.success(response.data.message);
        setSaved(categories);
        setJustSaved(true);
      } else {
        fetchNotifications();
      }
    } catch (err) {
      console.error("Failed to update notification", err);
      fetchNotifications();
    }
    setLoading(false);
  };

  const changed = useMemo(() => snapshot(categories) !== snapshot(saved), [categories, saved]);
  const all = categories.flatMap((c) => c.notifications);
  const activeCount = all.filter((n) => n.is_push || n.is_feed).length;
  const pushCount = all.filter((n) => n.is_push).length;
  const feedCount = all.filter((n) => n.is_feed).length;

  const q = query.trim().toLowerCase();
  const shown = categories
    .map((cat) => ({
      cat,
      items: cat.notifications.filter(
        (n) => (!enabledOnly || n.is_push || n.is_feed) && `${cat.name} ${n.name}`.toLowerCase().includes(q),
      ),
    }))
    .filter(({ cat, items }) => items.length > 0 || (!q && !enabledOnly && cat.notifications.length === 0));
  const allOpen = categories.length > 0 && open.length === categories.length;

  return (
    <Box sx={{ display: "flex", flexDirection: "column", flex: 1, minHeight: 0, overflow: "hidden" }}>
      {/* Heading: title, line, Discard (once changed) and Save changes */}
      <Box sx={{ p: "17px 19px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px", flexWrap: "wrap", borderBottom: `1px solid ${LINE}`, flexShrink: 0 }}>
        <Box>
          <Typography component="h2" sx={{ m: "0 0 7px", fontSize: "1.25rem", lineHeight: 1.5, fontWeight: 600, letterSpacing: "-0.25px", color: TEXT }}>
            Notifications
          </Typography>
          <Typography sx={{ fontSize: "0.8rem", lineHeight: 1.5, color: MUTED }}>
            Choose the alerts delivered through push notifications and the in-app feed.
          </Typography>
        </Box>
        <Box sx={{ display: "flex", alignItems: "center", gap: "8px" }}>
          {changed && (
            <Button
              variant="outlined"
              disabled={loading}
              onClick={() => {
                setCategories(saved);
                setJustSaved(false);
              }}
              sx={[modalOutlinedBtnSx, { "&&&": { py: "8px" } }]}
            >
              Discard changes
            </Button>
          )}
          <Button
            variant="contained"
            onClick={saveNotifications}
            disabled={!changed || fetchNotification || loading}
            startIcon={justSaved && !changed ? <IconCheck size={16} /> : undefined}
            sx={[modalPrimaryBtnSx, disabledPrimarySx]}
          >
            {loading ? "Saving..." : justSaved && !changed ? "Saved" : "Save changes"}
          </Button>
        </Box>
      </Box>

      <Box sx={{ flex: 1, minHeight: 0, overflow: "auto", p: { xs: "12px", md: "19px" } }}>
        {/* Totals */}
        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr 1fr", md: "2fr 1fr 1fr" }, gap: "10px", mb: "16px" }}>
          {[
            { big: `${activeCount} of ${all.length}`, small: "Alert types enabled", icon: true },
            { big: String(pushCount), small: "Push" },
            { big: String(feedCount), small: "Feed" },
          ].map((card, i) => (
            <Box
              key={card.small}
              sx={{
                display: "flex",
                alignItems: card.icon ? "center" : "flex-start",
                flexDirection: card.icon ? "row" : "column",
                gap: card.icon ? "10px" : "4px",
                p: "14px",
                border: `1px solid ${LINE}`,
                borderRadius: "9px",
                bgcolor: PAPER,
                minWidth: 0,
                gridColumn: { xs: i === 0 ? "span 2" : "auto", md: "auto" },
              }}
            >
              {card.icon && <Box component={IconBell} size={19} sx={{ color: "primary.main", flexShrink: 0 }} />}
              <Box sx={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                <Box component="strong" sx={{ fontSize: "1.06rem", fontWeight: "650 !important", lineHeight: 1.5, color: TEXT }}>
                  {fetchNotification ? <Skeleton width={50} /> : card.big}
                </Box>
                <Box component="small" sx={{ fontSize: "0.73rem", lineHeight: 1.5, color: MUTED }}>
                  {card.small}
                </Box>
              </Box>
            </Box>
          ))}
        </Box>

        {/* Search, Enabled only, Expand all */}
        <Box sx={{ display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap", mb: "14px" }}>
          <SearchField
            iconStart
            placeholder="Search notifications..."
            value={query}
            onChange={setQuery}
            sx={{
              flex: 1,
              minWidth: 170,
              "& .MuiInputBase-root": { height: 36, pl: "10px", borderRadius: "9px" },
              "&& .MuiOutlinedInput-notchedOutline": { borderColor: LINE },
              "&& .MuiInputBase-input": { fontSize: "14px", lineHeight: 1.5, letterSpacing: "normal", py: "6px", px: "2px" },
              "&& .MuiInputBase-input::placeholder": { color: "#a2a5aa", opacity: 1 },
            }}
          />
          <Box component="label" sx={{ display: "flex", alignItems: "center", gap: "6px", whiteSpace: "nowrap", fontSize: "0.8rem", color: TEXT, cursor: "pointer", mb: "0 !important", fontWeight: "400 !important" }}>
            <CustomCheckbox checked={enabledOnly} onChange={(e) => setEnabledOnly(e.target.checked)} sx={checkboxSx} />
            Enabled only
          </Box>
          <Button
            onClick={() => setOpen(allOpen ? [] : categories.map((c) => c.id))}
            sx={{ "&&&": { minHeight: 34, px: "16px", py: "8px", lineHeight: 1.5 }, borderRadius: "9px", fontWeight: 600, color: TEXT, bgcolor: "transparent", "&:hover": { bgcolor: "primary.light", color: "primary.main" } }}
          >
            {allOpen ? "Collapse all" : "Expand all"}
          </Button>
        </Box>

        {/* Groups */}
        <Box sx={{ display: "flex", flexDirection: "column", gap: "9px" }}>
          {fetchNotification
            ? [0, 1, 2, 3].map((i) => <Skeleton key={i} variant="rounded" height={62} sx={{ borderRadius: "9px" }} />)
            : shown.map(({ cat, items }) => {
                const Icon = iconFor(cat.name);
                const expanded = open.includes(cat.id) || !!q;
                const enabled = cat.notifications.filter((n) => n.is_push || n.is_feed).length;
                const toggle = () => setOpen((old) => (old.includes(cat.id) ? old.filter((id) => id !== cat.id) : [...old, cat.id]));
                return (
                  <Box key={cat.id} component="section" sx={{ border: `1px solid ${LINE}`, borderRadius: "9px", overflow: "hidden", bgcolor: PAPER }}>
                    <Box sx={[gridSx, { p: "11px 14px" }]}>
                      <ButtonBase
                        aria-expanded={expanded}
                        onClick={toggle}
                        sx={{ display: "flex", alignItems: "center", gap: "10px", justifyContent: "flex-start", textAlign: "left", minWidth: 0 }}
                      >
                        <Box sx={{ display: { xs: "none", sm: "grid" }, placeItems: "center", width: 34, height: 34, bgcolor: "primary.light", color: "primary.main", borderRadius: "8px", flexShrink: 0 }}>
                          <Icon size={18} />
                        </Box>
                        <Box sx={{ display: "flex", flex: 1, minWidth: 0, flexDirection: "column", gap: "4px" }}>
                          <Box component="strong" sx={{ fontWeight: "600 !important", fontSize: "0.87rem", lineHeight: 1.5, color: TEXT }}>
                            {cat.name}
                          </Box>
                          <Box component="small" sx={{ fontSize: "0.73rem", lineHeight: 1.5, color: MUTED }}>
                            {enabled} of {cat.notifications.length} enabled
                          </Box>
                        </Box>
                        <Box component={expanded ? IconChevronDown : IconChevronRight} size={17} sx={{ color: MUTED, flexShrink: 0 }} />
                      </ButtonBase>
                      {(["is_push", "is_feed"] as const).map((channel) => (
                        <Box
                          component="label"
                          key={channel}
                          sx={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "5px", fontSize: "0.73rem", color: MUTED, whiteSpace: "nowrap", cursor: "pointer", mb: "0 !important", fontWeight: "400 !important" }}
                        >
                          <CustomCheckbox
                            checked={cat.notifications.length > 0 && cat.notifications.every((n) => n[channel])}
                            disabled={!cat.notifications.length}
                            onChange={(e) => update(cat.id, "all", channel, e.target.checked)}
                            inputProps={{ "aria-label": `${cat.name} all ${channel === "is_push" ? "push" : "feed"}` }}
                            sx={checkboxSx}
                          />
                          <span>{channel === "is_push" ? "Push" : "Feed"}</span>
                        </Box>
                      ))}
                    </Box>
                    {expanded &&
                      items.map((n) => (
                        <Box
                          key={n.id}
                          sx={[
                            gridSx,
                            { borderTop: `1px solid ${LINE}`, minHeight: 44, fontSize: "0.84rem", color: TEXT, bgcolor: "#f3f5f6", p: { xs: "10px 10px 10px 16px", md: "11px 14px 11px 60px" } },
                          ]}
                        >
                          <Box component="span" sx={{ overflowWrap: "anywhere" }}>
                            {n.name}
                          </Box>
                          {(["is_push", "is_feed"] as const).map((channel) => (
                            <Box key={channel} sx={{ display: "flex", justifyContent: "center" }}>
                              <CustomCheckbox
                                checked={!!n[channel]}
                                onChange={(e) => update(cat.id, n.id, channel, e.target.checked)}
                                inputProps={{ "aria-label": `${n.name} ${channel === "is_push" ? "push" : "feed"}` }}
                                sx={checkboxSx}
                              />
                            </Box>
                          ))}
                        </Box>
                      ))}
                  </Box>
                );
              })}
          {!fetchNotification && !shown.length && (
            <Typography sx={{ py: 4, textAlign: "center", fontSize: "0.85rem", color: MUTED }}>
              {categories.length ? "No matching notifications." : "No notifications yet."}
            </Typography>
          )}
        </Box>
      </Box>
    </Box>
  );
}
