"use client";
import React, { useEffect, useMemo, useState } from "react";
import {
  Avatar,
  Box,
  Divider,
  InputAdornment,
  LinearProgress,
  Paper,
  Stack,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tabs,
  TextField,
  Typography,
} from "@mui/material";
import {
  IconArrowsExchange,
  IconSearch,
  IconTrendingDown,
  IconTrendingUp,
  IconUsers,
} from "@tabler/icons-react";
import { format } from "date-fns";
import toast from "react-hot-toast";
import api from "@/utils/axios";
import Drawer, {
  PopupHeader,
  popupBodySx,
} from "@/app/components/common/CenterDrawer";
import DateRangePickerBox, {
  TOOLBAR_DATE_FIELD_SX,
} from "@/app/components/common/DateRangePickerBox";
import { PaginationFooter } from "@/app/components/common/TablePaginationFooter";
import FilterSelect from "@/app/components/common/FilterSelect";
import SkeletonLoader from "@/app/components/SkeletonLoader";
import { pillTabsSx, statusBadgeSx } from "@/utils/theme/compactTokens";

type Pair = {
  from_team: string;
  to_team: string;
  moves: number;
  people: number;
  last_moved_at: string;
};
type TeamRow = {
  team: string;
  moved_in: number;
  moved_out: number;
  current_members: number | null;
};
type Move = {
  id: number;
  user_id: number;
  user_name: string;
  user_image: string | null;
  from_team: string;
  to_team: string;
  moved_at: string;
  moved_by: string | null;
};
type Stats = {
  total_moves: number;
  people_moved: number;
  pairs: Pair[];
  teams: TeamRow[];
  moves: Move[];
};
type View = "pairs" | "teams" | "people";
type Sort = { key: string; dir: "asc" | "desc" } | null;

const TEAM_STATUSES = [
  { value: "active", label: "Active" },
  { value: "archived", label: "Archived" },
  { value: "deleted", label: "Deleted" },
];

const EMPTY: Stats = {
  total_moves: 0,
  people_moved: 0,
  pairs: [],
  teams: [],
  moves: [],
};

const dateText = (value: string) => format(new Date(value), "dd/MM/yyyy HH:mm");

const sortRows = <T extends Record<string, unknown>>(list: T[], sort: Sort) => {
  if (!sort) return list;
  const dir = sort.dir === "asc" ? 1 : -1;
  return [...list].sort((a, b) => {
    const x = a[sort.key];
    const y = b[sort.key];
    if (x == null || y == null) return x == null ? (y == null ? 0 : 1) : -1;
    return (
      dir *
      (typeof x === "number" && typeof y === "number"
        ? x - y
        : String(x).localeCompare(String(y), undefined, {
            numeric: true,
            sensitivity: "base",
          }))
    );
  });
};

const initials = (name: string) =>
  name
    .split(" ")
    .map((x) => x[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

const Tile = ({
  icon,
  label,
  value,
  sub,
}: {
  icon: React.ReactNode;
  label: string;
  value: React.ReactNode;
  sub: React.ReactNode;
}) => (
  <Paper variant="outlined" sx={{ p: 1.5, borderRadius: "12px", minWidth: 0 }}>
    <Stack
      direction="row"
      alignItems="center"
      gap={0.75}
      color="text.secondary"
    >
      {icon}
      <Typography
        variant="caption"
        sx={{ textTransform: "uppercase", letterSpacing: 0.6, fontWeight: 600 }}
      >
        {label}
      </Typography>
    </Stack>
    <Typography component="div" variant="h6" fontWeight={500} noWrap>
      {value}
    </Typography>
    <Typography component="div" variant="caption" color="textSecondary" noWrap>
      {sub}
    </Typography>
  </Paper>
);

const TeamAnalytics = ({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) => {
  const [range, setRange] = useState<{ from: Date | null; to: Date | null }>({
    from: null,
    to: null,
  });
  const [stats, setStats] = useState<Stats>(EMPTY);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<View>("pairs");
  const [search, setSearch] = useState("");
  const [teamStatus, setTeamStatus] = useState("");
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(50);
  const [sort, setSort] = useState<Sort>(null);

  useEffect(() => {
    setSort(null);
  }, [view]);

  useEffect(() => {
    setPage(0);
  }, [view, search, teamStatus, range.from, range.to, sort]);

  useEffect(() => {
    if (!open || Boolean(range.from) !== Boolean(range.to)) return;
    let ignore = false;
    setLoading(true);
    api
      .get("team/team-analytics", {
        params: {
          ...(range.from &&
            range.to && {
              from: format(range.from, "yyyy-MM-dd"),
              to: format(range.to, "yyyy-MM-dd"),
            }),
          ...(teamStatus && { team_status: teamStatus }),
        },
      })
      .then((res) => !ignore && setStats(res.data?.info ?? EMPTY))
      .catch(
        (error) =>
          !ignore &&
          toast.error(
            error?.response?.data?.message || "Could not load team analytics",
          ),
      )
      .finally(() => !ignore && setLoading(false));
    return () => {
      ignore = true;
    };
  }, [open, range.from, range.to, teamStatus]);

  const mostMovedIn = useMemo(
    () =>
      [...stats.teams]
        .filter((t) => t.moved_in > 0)
        .sort((a, b) => b.moved_in - a.moved_in)[0],
    [stats.teams],
  );
  const mostMovedOut = useMemo(
    () =>
      [...stats.teams]
        .filter((t) => t.moved_out > 0)
        .sort((a, b) => b.moved_out - a.moved_out)[0],
    [stats.teams],
  );
  const maxPairMoves = Math.max(1, ...stats.pairs.map((p) => p.moves));

  const q = search.trim().toLowerCase();
  const has = (...values: (string | null)[]) =>
    !q || values.some((v) => v?.toLowerCase().includes(q));
  const pairs = stats.pairs.filter((p) => has(p.from_team, p.to_team));
  const teams = stats.teams.filter((t) => has(t.team));
  const moves = stats.moves.filter((m) =>
    has(m.user_name, m.from_team, m.to_team, m.moved_by),
  );
  const total =
    view === "pairs"
      ? pairs.length
      : view === "teams"
        ? teams.length
        : moves.length;
  const paged = <T,>(list: T[]) =>
    list.slice(page * pageSize, (page + 1) * pageSize);

  const skeleton = (columns: number, hasAvatar = false) =>
    loading && (
      <SkeletonLoader
        columns={Array.from({ length: columns }, (_, i) => ({
          name: String(i),
        }))}
        rowCount={8}
        hasAvatar={hasAvatar}
      />
    );

  const sortHead = (label: string, key: string) => {
    const active = sort?.key === key;
    return (
      <TableCell>
        <Box
          onClick={() =>
            setSort((prev) =>
              prev?.key !== key
                ? { key, dir: "asc" }
                : prev.dir === "asc"
                  ? { key, dir: "desc" }
                  : null,
            )
          }
          sx={{
            cursor: "pointer",
            display: "inline-flex",
            alignItems: "center",
            userSelect: "none",
            "&:hover": { color: "#888" },
            "&:hover .hoverIcon": { opacity: 1 },
          }}
        >
          {label}
          <Box
            component="span"
            className="hoverIcon"
            ml={0.5}
            sx={{
              transition: "opacity 0.2s",
              opacity: active ? 1 : 0,
              fontSize: "0.9rem",
              color: active ? "#000" : "#888",
            }}
          >
            {active && sort?.dir === "desc" ? "↓" : "↑"}
          </Box>
        </Box>
      </TableCell>
    );
  };

  const empty = (colSpan: number, shown: number) =>
    !loading &&
    !shown && (
      <TableRow>
        <TableCell colSpan={colSpan} align="center" sx={{ py: 4 }}>
          No records found.
        </TableCell>
      </TableRow>
    );

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={onClose}
      PaperProps={{
        sx: { width: { xs: "100%", sm: 720, md: 880 }, bgcolor: "#fff" },
      }}
    >
      <Box display="flex" flexDirection="column" height="100%" minHeight={0}>
        <PopupHeader
          title="Team Analytics"
          subtitle="People moved from one team to another"
          onClose={onClose}
        />
        <Box
          sx={{
            ...popupBodySx,
            display: "flex",
            flexDirection: "column",
            gap: 2,
          }}
        >
          <Stack direction="row" gap={1} flexWrap="wrap" alignItems="center">
            <DateRangePickerBox
              from={range.from}
              to={range.to}
              onChange={setRange}
              buttonLabelAlign="left"
              buttonMinWidth={0}
              buttonSx={TOOLBAR_DATE_FIELD_SX}
              placeholder="All time"
              allowClear
            />
            <FilterSelect
              label="Team status"
              value={teamStatus}
              options={TEAM_STATUSES}
              onChange={(v) => setTeamStatus(v ? String(v) : "")}
              sx={{ width: 180 }}
            />
            <TextField
              size="small"
              placeholder="Search team or person"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <IconSearch size={16} />
                  </InputAdornment>
                ),
              }}
            />
          </Stack>

          <Box
            display="grid"
            gridTemplateColumns={{ xs: "1fr 1fr", md: "repeat(4, 1fr)" }}
            gap={1.5}
          >
            <Tile
              icon={<IconArrowsExchange size={16} />}
              label="Total moves"
              value={stats.total_moves}
              sub="Team changes"
            />
            <Tile
              icon={<IconUsers size={16} />}
              label="People moved"
              value={stats.people_moved}
              sub="Different people"
            />
            <Tile
              icon={<IconTrendingUp size={16} color="#267854" />}
              label="Most moved in"
              value={mostMovedIn?.team ?? "—"}
              sub={
                mostMovedIn ? `${mostMovedIn.moved_in} moves in` : "No moves"
              }
            />
            <Tile
              icon={<IconTrendingDown size={16} color="#b74653" />}
              label="Most moved out"
              value={mostMovedOut?.team ?? "—"}
              sub={
                mostMovedOut
                  ? `${mostMovedOut.moved_out} moves out`
                  : "No moves"
              }
            />
          </Box>

          <Tabs
            value={view}
            onChange={(_, v) => setView(v)}
            variant="scrollable"
            scrollButtons="auto"
            sx={[pillTabsSx, { flexShrink: 0 }]}
          >
            <Tab
              value="pairs"
              label={`Between teams (${pairs.length})`}
              disableRipple
            />
            <Tab
              value="teams"
              label={`By team (${teams.length})`}
              disableRipple
            />
            <Tab
              value="people"
              label={`People (${moves.length})`}
              disableRipple
            />
          </Tabs>

          <Box
            sx={{
              flex: 1,
              minHeight: 260,
              display: "flex",
              flexDirection: "column",
              border: "1px solid #e0e3e6",
              borderRadius: "8px",
              overflow: "hidden",
            }}
          >
            <TableContainer sx={{ flex: 1, minHeight: 0, overflow: "auto" }}>
              <Table size="small" stickyHeader>
                {view === "pairs" && (
                  <>
                    <TableHead>
                      <TableRow>
                        {sortHead("From team", "from_team")}
                        {sortHead("To team", "to_team")}
                        {sortHead("Moves", "moves")}
                        {sortHead("People", "people")}
                        {sortHead("Last moved on", "last_moved_at")}
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {skeleton(5)}
                      {!loading &&
                        paged(sortRows(pairs, sort)).map((p) => (
                          <TableRow key={`${p.from_team}→${p.to_team}`} hover>
                            <TableCell>{p.from_team}</TableCell>
                            <TableCell>{p.to_team}</TableCell>
                            <TableCell>
                              <Stack
                                direction="row"
                                alignItems="center"
                                gap={1}
                              >
                                <span>{p.moves}</span>
                                <LinearProgress
                                  variant="determinate"
                                  value={(p.moves / maxPairMoves) * 100}
                                  sx={{ width: 80, height: 6, borderRadius: 3 }}
                                />
                              </Stack>
                            </TableCell>
                            <TableCell>{p.people}</TableCell>
                            <TableCell>{dateText(p.last_moved_at)}</TableCell>
                          </TableRow>
                        ))}
                      {empty(5, pairs.length)}
                    </TableBody>
                  </>
                )}
                {view === "teams" && (
                  <>
                    <TableHead>
                      <TableRow>
                        {sortHead("Team", "team")}
                        {sortHead("Moved in", "moved_in")}
                        {sortHead("Moved out", "moved_out")}
                        {sortHead("Current members", "current_members")}
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {skeleton(4)}
                      {!loading &&
                        paged(sortRows(teams, sort)).map((t) => (
                          <TableRow key={t.team} hover>
                            <TableCell>{t.team}</TableCell>
                            <TableCell>
                              <Box
                                component="span"
                                sx={statusBadgeSx(
                                  t.moved_in ? "green" : "grey",
                                )}
                              >
                                {t.moved_in}
                              </Box>
                            </TableCell>
                            <TableCell>
                              <Box
                                component="span"
                                sx={statusBadgeSx(t.moved_out ? "red" : "grey")}
                              >
                                {t.moved_out}
                              </Box>
                            </TableCell>
                            <TableCell>{t.current_members ?? "—"}</TableCell>
                          </TableRow>
                        ))}
                      {empty(4, teams.length)}
                    </TableBody>
                  </>
                )}
                {view === "people" && (
                  <>
                    <TableHead>
                      <TableRow>
                        {sortHead("Name", "user_name")}
                        {sortHead("From team", "from_team")}
                        {sortHead("To team", "to_team")}
                        {sortHead("Moved on", "moved_at")}
                        {sortHead("Moved by", "moved_by")}
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {skeleton(5, true)}
                      {!loading &&
                        paged(sortRows(moves, sort)).map((m) => (
                          <TableRow key={m.id} hover>
                            <TableCell>
                              <Stack direction="row" alignItems="center">
                                <Avatar
                                  src={m.user_image ?? undefined}
                                  sx={{ width: 30, height: 30, fontSize: 12 }}
                                >
                                  {initials(m.user_name)}
                                </Avatar>
                                <Typography variant="body2" noWrap>
                                  {m.user_name}
                                </Typography>
                              </Stack>
                            </TableCell>
                            <TableCell>{m.from_team}</TableCell>
                            <TableCell>{m.to_team}</TableCell>
                            <TableCell>{dateText(m.moved_at)}</TableCell>
                            <TableCell>{m.moved_by ?? "—"}</TableCell>
                          </TableRow>
                        ))}
                      {empty(5, moves.length)}
                    </TableBody>
                  </>
                )}
              </Table>
            </TableContainer>
            <Divider />
            <PaginationFooter
              page={page}
              pageSize={pageSize}
              totalRows={total}
              onPageChange={setPage}
              onPageSizeChange={(size) => {
                setPageSize(size);
                setPage(0);
              }}
            />
          </Box>
        </Box>
      </Box>
    </Drawer>
  );
};

export default TeamAnalytics;
