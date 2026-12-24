import React, { useEffect, useState, useMemo } from "react";
import {
  Typography,
  Button,
  TextField,
  InputAdornment,
  Avatar,
  Stack,
  Skeleton,
  MenuItem,
} from "@mui/material";
import { Box } from "@mui/system";
import api from "@/utils/axios";
import { userMatchesSearch } from "@/utils/userSearch";
import toast from "react-hot-toast";
import IOSSwitch from "@/app/components/common/IOSSwitch";
import { IconSearch } from "@tabler/icons-react";
import { useSession } from "next-auth/react";
import { User } from "next-auth";

interface UserItem {
  id: number;
  name: string;
  user_image?: string | null;
  enabled: boolean;
  is_admin: boolean;
}

type Props = {
  field?: "is_show_store" | "is_view_all_projects";
  saveUrl?: string;
  title?: string;
  description?: string;
  adminsAlwaysOn?: boolean;
  hideTitle?: boolean;
};

interface TeamItem {
  team_id: number;
  name: string;
  users: {
    id: number;
    name: string;
    image?: string | null;
    trade_name?: string | null;
  }[];
}

export default function StoreSettings({
  field = "is_show_store",
  saveUrl = "setting/change-bulk-user-store-status",
  title = "Store access",
  description = "Turn on the users who can see and use the Store.",
  adminsAlwaysOn = false,
  hideTitle = false,
}: Props) {
  const [users, setUsers] = useState<UserItem[]>([]);
  const [originalUsers, setOriginalUsers] = useState<UserItem[]>([]);
  const [teams, setTeams] = useState<TeamItem[]>([]);
  const [selectedTeam, setSelectedTeam] = useState<string>("All");
  const [fetchUser, setFetchUser] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [searchTerm, setSearchTerm] = useState<string>("");

  const session = useSession();
  const user = session.data?.user as User & { company_id?: number | null };

  const fetchData = async () => {
    setFetchUser(true);
    try {
      const teamsRes = await api.get("team/get-team-member-list");

      if (teamsRes.data?.info) {
        const uniqueUsersMap = new Map<number, UserItem>();
        const coreTeams = teamsRes.data.info.filter((t: any) => !t.subcontractor_company_id);
        const normalizedTeams = coreTeams.map((t: any) => {
          const teamUsers = Array.isArray(t.users)
            ? t.users.map((u: any) => {
              const uid = Number(u.id);
              const name = u.name || `${u.first_name || ""} ${u.last_name || ""}`.trim() || "-";
              const image = u.image || u.user_image || null;
              if (uid && !uniqueUsersMap.has(uid)) {
                uniqueUsersMap.set(uid, {
                  id: uid,
                  name,
                  user_image: image,
                  enabled: Boolean(u[field]),
                  is_admin: Boolean(u.is_company_admin),
                });
              }

              return {
                id: uid,
                name,
                image,
                trade_name: u.trade_name ?? null,
              };
            })
            : [];

          return {
            team_id: t.team_id || t.id,
            name: t.name || t.team_name || "Unnamed Team",
            users: teamUsers,
          };
        });

        const canonicalUsers = Array.from(uniqueUsersMap.values());

        setTeams(normalizedTeams);
        setUsers(canonicalUsers);
        setOriginalUsers(canonicalUsers.map((u) => ({ ...u })));
      }
    } catch (err) {
      console.error("Failed to fetch store settings data", err);
    } finally {
      setFetchUser(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [user?.company_id]);

  const filteredTeamsData = useMemo(() => {
    const s = searchTerm.toLowerCase().trim();

    return teams
      .filter((t) => selectedTeam === "All" || String(t.team_id) === selectedTeam)
      .map((t) => {
        const matchingUsers = t.users.filter((u) => {
          if (!s) return true;
          return userMatchesSearch(u, s);
        });
        return {
          ...t,
          matchingUsers,
        };
      })
      .filter((t) => t.matchingUsers.length > 0);
  }, [teams, selectedTeam, searchTerm]);

  const hasChanges = useMemo(() => {
    return users.some((u) => {
      const orig = originalUsers.find((o) => o.id === u.id);
      if (!orig) return false;
      return orig.enabled !== u.enabled;
    });
  }, [users, originalUsers]);

  const isLocked = (u?: UserItem) => adminsAlwaysOn && Boolean(u?.is_admin);

  const handleToggleUser = (id: number, checked: boolean) => {
    setUsers((prev) =>
      prev.map((u) => (u.id === id ? { ...u, enabled: checked } : u))
    );
  };

  // Determine if all matched users in a specific team have store settings enabled
  const isTeamFullySelected = (teamSection: typeof filteredTeamsData[0]) => {
    if (teamSection.matchingUsers.length === 0) return false;
    return teamSection.matchingUsers.every((u) => {
      const found = users.find((userObj) => userObj.id === u.id);
      return found ? found.enabled || isLocked(found) : false;
    });
  };

  // Bulk switch toggle handler for a specific team roster
  const handleTeamToggle = (teamSection: typeof filteredTeamsData[0], checked: boolean) => {
    const targetUserIds = teamSection.matchingUsers.map((u) => u.id);
    setUsers((prev) =>
      prev.map((u) => {
        if (targetUserIds.includes(u.id) && !isLocked(u)) {
          return { ...u, enabled: checked };
        }
        return u;
      })
    );
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const changedUsers = users.filter(
        (u) => originalUsers.find((o) => o.id === u.id)?.enabled !== u.enabled,
      );
      const payload = {
        company_id: user?.company_id,
        users: (field === "is_view_all_projects" ? changedUsers : users)
          .filter((u) => !isLocked(u))
          .map((u) => ({
            id: u.id,
            [field]: u.enabled,
          })),
      };

      const res = await api.post(saveUrl, payload);
      if (res.data?.IsSuccess) {
        toast.success(res.data.message);
        setOriginalUsers(users.map((u) => ({ ...u })));
      }
    } catch (err: any) {
      console.error(`Failed to save ${title}`, err);
    } finally {
      setSaving(false);
      await fetchData();
    }
  };

  const getUserState = (userId: number, fallbackName: string, fallbackImage?: string | null) => {
    const found = users.find((u) => u.id === userId);
    const locked = isLocked(found);
    return {
      name: found?.name || fallbackName,
      image: found?.user_image || fallbackImage || "",
      enabled: locked || Boolean(found?.enabled),
      locked,
    };
  };

  const isListViewEmpty = filteredTeamsData.length === 0;

  const changedCount = users.filter((u) => {
    const orig = originalUsers.find((o) => o.id === u.id);
    return orig && orig.enabled !== u.enabled;
  }).length;

  return (
    <Box sx={{ display: "flex", flexDirection: "column", height: "100%", minHeight: 0, flex: 1 }}>
      {/* Toolbar: title on the left; team filter, search and Update on the right */}
      <Box
        display="flex"
        alignItems="center"
        justifyContent={hideTitle ? "flex-end" : "space-between"}
        flexWrap="wrap"
        gap={2}
        px={3}
        pt={2.5}
        pb={2}
      >
        {!hideTitle && (
          <Box>
            <Typography sx={{ fontSize: "0.9375rem", fontWeight: 500 }}>{title}</Typography>
            <Typography variant="body2" color="text.secondary">
              {description}
            </Typography>
          </Box>
        )}

        <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
          <TextField
            select
            size="small"
            value={selectedTeam}
            onChange={(e) => setSelectedTeam(e.target.value)}
            sx={{ width: 200 }}
          >
            <MenuItem value="All">All teams</MenuItem>
            {teams.map((t) => (
              <MenuItem key={t.team_id} value={String(t.team_id)}>
                {t.name}
              </MenuItem>
            ))}
          </TextField>

          <TextField
            size="small"
            placeholder="Search users..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            InputProps={{
              endAdornment: (
                <InputAdornment position="end">
                  <IconSearch size={16} />
                </InputAdornment>
              ),
            }}
            sx={{ width: 220 }}
          />

          {users.length > 0 && (
            <Button
              onClick={handleSave}
              disabled={fetchUser || saving || !hasChanges}
              variant="contained"
              sx={{ minWidth: 120 }}
            >
              {saving ? "Saving..." : hasChanges ? `Save changes (${changedCount})` : "Save changes"}
            </Button>
          )}
        </Stack>
      </Box>

      {/* Teams */}
      <Box sx={{ flex: 1, minHeight: 0, overflowY: "auto", px: 3, pb: 3 }}>
        {fetchUser ? (
          <Box sx={{ columnCount: { xs: 1, md: 2, xl: 3 }, columnGap: "16px" }}>
            {Array.from(new Array(4)).map((_, idx) => (
              <Skeleton key={idx} variant="rounded" height={180} sx={{ mb: 2, breakInside: "avoid" }} />
            ))}
          </Box>
        ) : isListViewEmpty ? (
          <Box sx={{ py: 8, textAlign: "center" }}>
            <Typography sx={{ fontWeight: 500 }}>No users found</Typography>
            <Typography variant="body2" color="text.secondary">
              {searchTerm ? `Nobody matches "${searchTerm}".` : "There are no team members yet."}
            </Typography>
          </Box>
        ) : (
          <Box sx={{ columnCount: { xs: 1, md: 2, xl: 3 }, columnGap: "16px" }}>
            {filteredTeamsData.map((teamSection) => {
              const onCount = teamSection.matchingUsers.filter(
                (u) => getUserState(u.id, u.name, u.image).enabled,
              ).length;
              return (
                <Box
                  key={teamSection.team_id}
                  sx={{
                    breakInside: "avoid",
                    display: "inline-block",
                    width: "100%",
                    mb: 2,
                    border: 1,
                    borderColor: "divider",
                    borderRadius: 2,
                    overflow: "hidden",
                    bgcolor: "background.paper",
                  }}
                >
                  {/* Team header with a switch for everyone in the team */}
                  <Box
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 1,
                      px: 2,
                      py: 1,
                      bgcolor: "grey.50",
                      borderBottom: 1,
                      borderColor: "divider",
                    }}
                  >
                    <Box sx={{ minWidth: 0 }}>
                      <Typography variant="body2" sx={{ fontWeight: 500 }} noWrap>
                        {teamSection.name}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {onCount} of {teamSection.matchingUsers.length} users on
                      </Typography>
                    </Box>
                    <Stack direction="row" alignItems="center" spacing={0.5} flexShrink={0}>
                      <Typography variant="caption" color="text.secondary">
                        All
                      </Typography>
                      <IOSSwitch
                        checked={isTeamFullySelected(teamSection)}
                        onChange={(e) => handleTeamToggle(teamSection, e.target.checked)}
                        disabled={saving}
                      />
                    </Stack>
                  </Box>

                  {/* Team members */}
                  {teamSection.matchingUsers.map((targetUser, index) => {
                    const uState = getUserState(targetUser.id, targetUser.name, targetUser.image);
                    return (
                      <Box
                        key={targetUser.id}
                        sx={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          gap: 1,
                          px: 2,
                          py: 0.75,
                          borderTop: index === 0 ? 0 : 1,
                          borderColor: "divider",
                          "&:hover": { bgcolor: "action.hover" },
                        }}
                      >
                        <Stack direction="row" alignItems="center" spacing={1.25} sx={{ minWidth: 0 }}>
                          <Avatar src={uState.image} alt={uState.name} sx={{ width: 28, height: 28, fontSize: 12 }}>
                            {uState.name?.charAt(0)}
                          </Avatar>
                          <Typography variant="body2" noWrap>
                            {uState.name}
                          </Typography>
                          {uState.locked && (
                            <Typography variant="caption" color="text.secondary" flexShrink={0}>
                              Admin
                            </Typography>
                          )}
                        </Stack>
                        <IOSSwitch
                          checked={uState.enabled}
                          onChange={(e) => handleToggleUser(targetUser.id, e.target.checked)}
                          disabled={saving || uState.locked}
                        />
                      </Box>
                    );
                  })}
                </Box>
              );
            })}
          </Box>
        )}
      </Box>
    </Box>
  );
}
