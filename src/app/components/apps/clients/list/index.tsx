"use client";
import React, { useState } from "react";
import { Avatar, Box, Button, Divider, IconButton, ListItemIcon, Menu, MenuItem, Stack, TextField, Tooltip } from "@mui/material";
import { createColumnHelper } from "@tanstack/react-table";
import { IconArchive, IconCopy, IconDotsVertical, IconPencil, IconPlus } from "@tabler/icons-react";
import dayjs from "dayjs";
import { useSession } from "next-auth/react";
import { User } from "next-auth";
import toast from "react-hot-toast";
import { AxiosResponse } from "axios";
import api from "@/utils/axios";
import { useServerTable } from "@/hooks/useServerTable";
import { usePersistentColumnVisibility } from "@/hooks/usePersistentColumnVisibility";
import TablePaginationFooter from "@/app/components/common/TablePaginationFooter";
import InventoryTable from "@/app/components/apps/inventory-new/shared/InventoryTable";
import ColumnVisibilityButton from "@/app/components/apps/inventory-new/shared/ColumnVisibilityButton";
import { selectColumn } from "@/app/components/apps/inventory-new/shared/selectColumn";
import SearchField from "@/app/components/apps/surveys/shared/SearchField";
import {
  ConfirmModal,
  ModalField,
  ModalShell,
  modalDangerBtnSx,
  modalOutlinedBtnSx,
  modalPrimaryBtnSx,
  modalTextBtnSx,
  modalTextSx,
} from "@/app/components/apps/surveys/shared/FormModal";
import {
  actionSx,
  ddmmyyyy,
  pillSx,
  tableHeadSx,
  toolbarButtonSx,
  toolbarRowSx,
  toolbarSearchSx,
} from "@/app/components/apps/surveys/shared/listStyle";
import ArchiveClient from "../archive";
import ClientForm from "../form";

// System Administration › General › Clients, in the client's list look (admin/Clients): a toolbar with search,
// Columns and More (Add client, Archived clients), a table (Name | Email | Invite Link | Status | Project |
// Invite Date | Expires In | Actions) and the paging footer. Add, edit, archive and re-invite open the client's
// centred modals. Same APIs and behaviour as before.

export type ClientList = {
  id: number;
  company_id?: number;
  name?: string;
  email: string;
  status: string;
  invite_date: string;
  expired_on: string;
  projects: string;
  company_name: string;
  phone: number;
  invite_link: string;
  logged_in_at: Date;
  expire_date: string;
};

// Red pill for an expired invite (client's danger colours), next to the shared soft pills.
const expiredPillSx = { ...pillSx("grey"), bgcolor: "#fbeff1", color: "#b74653" };
// Small outlined buttons inside a row (Copy link, Re-invite): 30px, as tall as the row's icon buttons.
const rowButtonSx = [modalOutlinedBtnSx, { "&&&": { minHeight: 30, height: 30, px: "10px", py: 0, fontSize: "0.8rem" } }];
// "More" in the toolbar: a 35px square outlined button with ⋮ (client's .demo-more).
const moreBtnSx = [toolbarButtonSx, { "&&&": { minWidth: 35, width: 35, px: 0 }, "&& > svg": { width: 19, height: 19, maxWidth: "none", maxHeight: "none" } }];
// Disabled blue button (client's .button.primary:disabled): the same blue, faded, white text.
const disabledPrimarySx = { "&.Mui-disabled": { bgcolor: "primary.main", color: "#fff", opacity: 0.4 } };

const columnHelper = createColumnHelper<ClientList>();

const ClientList = () => {
  const [data, setData] = useState<ClientList[]>([]);
  const [fetchClient, setFetchClient] = useState<boolean>(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedRowIds, setSelectedRowIds] = useState<Set<number>>(new Set());

  // Toolbar ⋮ menu, archived list
  const [moreAnchor, setMoreAnchor] = useState<null | HTMLElement>(null);
  const [archiveDrawerOpen, setArchiveDrawerOpen] = useState(false);

  // Add / edit (formFor: null = closed, 0 = add, id = edit), then the new client's invite link
  const [formFor, setFormFor] = useState<number | null>(null);
  const [inviteLink, setInviteLink] = useState<string | null>(null);

  // Archive (selected rows)
  const [usersToArchive, setUsersToArchive] = useState<number[]>([]);
  const [archiving, setArchiving] = useState(false);

  // Re-invite an expired client
  const [reinviteId, setReinviteId] = useState<number | null>(null);
  const [expireDate, setExpireDate] = useState("");
  const [reinviting, setReinviting] = useState(false);

  const session = useSession();
  const id = session.data?.user as User & { company_id?: number | null; id?: string };
  const { columnVisibility, onColumnVisibilityChange } = usePersistentColumnVisibility({
    storageKey: `cv_${id?.company_id}_${id?.id}_clients`,
    enabled: !!id?.id,
  });

  const fetchClients = async () => {
    setFetchClient(true);
    try {
      let url = `company-clients/get?company_id=${id.company_id}&page=${pagination.pageIndex + 1}&limit=${pagination.pageSize}`;
      if (searchTerm) url += `&search=${encodeURIComponent(searchTerm)}`;
      const res: AxiosResponse<any> = await api.get(url);
      if (res.data) {
        setData(res.data.info);
        setPageCount(res.data.data.totalPages || 0);
        setTotalRows(res.data.data.totalItems || 0);
      }
    } catch (err) {
      console.error("Failed to fetch clients", err);
    } finally {
      setFetchClient(false);
    }
  };

  const copyText = (text: string, done?: () => void) => {
    const ok = () => {
      toast.success("Invitation link copied!");
      done?.();
    };
    const fallback = () => {
      const textArea = document.createElement("textarea");
      textArea.value = text;
      document.body.appendChild(textArea);
      textArea.select();
      try {
        document.execCommand("copy");
        ok();
      } catch (err) {
        console.error("Fallback failed:", err);
        toast.error("Failed to copy invitation link!");
      } finally {
        document.body.removeChild(textArea);
      }
    };
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text).then(ok).catch((err) => {
        console.error("Clipboard API failed:", err);
        fallback();
      });
    } else {
      fallback();
    }
  };

  const handleArchive = async () => {
    setArchiving(true);
    try {
      const response: AxiosResponse<any> = await api.post("company-clients/archive", { client_ids: usersToArchive.join(",") });
      toast.success(response.data.message);
      setSelectedRowIds(new Set());
      await fetchClients();
    } catch {
      // the API interceptor shows the error
    } finally {
      setArchiving(false);
      setUsersToArchive([]);
    }
  };

  const handleReinvite = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setReinviting(true);
    try {
      const response: AxiosResponse<any> = await api.post("company-clients/reactivate-invitation", { id: reinviteId, expire_date: expireDate });
      toast.success(response.data.message);
      setReinviteId(null);
      await fetchClients();
    } catch {
      // stays open; the API interceptor shows the error
    } finally {
      setReinviting(false);
    }
  };

  const columns = [
    selectColumn(data, selectedRowIds, setSelectedRowIds),
    columnHelper.accessor("name", {
      id: "name",
      header: "Name",
      enableSorting: true,
      cell: ({ row }) => {
        const name = row.original.name ?? "";
        return (
          // client's .demo-person: 30px grey avatar with the first letter, 12px gap
          <Stack direction="row" alignItems="center" gap="12px" sx={{ minWidth: 0 }}>
            <Avatar sx={{ width: 30, height: 30, m: "0 !important", fontSize: "17px !important", bgcolor: "#777e89 !important", color: "#fff !important" }}>
              {name.charAt(0).toUpperCase()}
            </Avatar>
            <Box component="span" sx={{ ml: "0 !important", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {name || "-"}
            </Box>
          </Stack>
        );
      },
    }),
    columnHelper.accessor((row) => row?.email, {
      id: "email",
      header: "Email",
      cell: (info) => info.getValue() || "-",
    }),
    columnHelper.accessor((row) => row?.invite_link, {
      id: "inviteLink",
      header: "Invite Link",
      cell: (info) => {
        const link = info.getValue();
        if (!link) return "-";
        return (
          <Button variant="outlined" startIcon={<IconCopy size={15} />} onClick={() => copyText(link)} sx={rowButtonSx}>
            Copy link
          </Button>
        );
      },
    }),
    columnHelper.accessor("status", {
      header: "Status",
      cell: (info) => {
        const status = info.getValue();
        if (!status) return "-";
        return (
          <Box component="span" sx={pillSx(status === "Active" ? "green" : "grey")}>
            {status}
          </Box>
        );
      },
    }),
    columnHelper.accessor((row) => row?.projects, {
      id: "projects",
      header: "Project",
      cell: (info) => {
        const value = info.getValue();
        return (
          <Box component="span" title={value || ""} sx={{ display: "block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {value && value.length > 0 ? value : "-"}
          </Box>
        );
      },
    }),
    columnHelper.accessor((row) => row?.invite_date, {
      id: "inviteDate",
      header: "Invite Date",
      cell: (info) => ddmmyyyy(info.getValue()),
    }),
    columnHelper.accessor((row) => row?.expire_date, {
      id: "expireDate",
      header: "Expires In",
      cell: (info) => ddmmyyyy(info.getValue()?.split("T")[0]),
    }),
    columnHelper.display({
      id: "actions",
      header: "Actions",
      meta: { width: 230 },
      cell: ({ row }) => {
        const item = row.original;
        const isExpired = item.expired_on === "expired";
        return (
          <Stack direction="row" alignItems="center" gap="6px">
            <Tooltip title="Edit">
              <IconButton aria-label={`Edit ${item.name ?? "client"}`} onClick={() => setFormFor(item.id)} sx={actionSx}>
                <IconPencil size={15} />
              </IconButton>
            </Tooltip>
            {item.logged_in_at ? (
              <Box component="span" sx={pillSx("green")}>
                Logged in {dayjs(item.logged_in_at).format("DD/MM/YYYY")}
              </Box>
            ) : isExpired ? (
              <>
                <Box component="span" sx={expiredPillSx}>
                  Expired
                </Box>
                <Button
                  variant="outlined"
                  onClick={() => {
                    setExpireDate("");
                    setReinviteId(item.id);
                  }}
                  sx={rowButtonSx}
                >
                  Re-invite
                </Button>
              </>
            ) : (
              <Box component="span" sx={pillSx("blue")}>
                Invited
              </Box>
            )}
          </Stack>
        );
      },
    }),
  ];

  const { table, pagination, setPageCount, totalRows, setTotalRows } = useServerTable({
    data,
    columns,
    fetchData: fetchClients,
    debounceDependencies: [searchTerm],
    state: { columnVisibility },
    onColumnVisibilityChange,
  });

  return (
    <Box sx={{ height: "calc(100vh - var(--page-offset, 100px))", display: "flex", flexDirection: "column" }}>
      {/* Toolbar: search (and Archive while rows are selected); Columns and More on the right (client's toolbar) */}
      <Stack direction={{ xs: "column", sm: "row" }} alignItems={{ xs: "stretch", sm: "center" }} justifyContent="space-between" gap={1} sx={toolbarRowSx}>
        <Stack direction="row" alignItems="center" gap="7px" flexWrap="wrap">
          <SearchField iconStart placeholder="Search..." value={searchTerm} onChange={setSearchTerm} sx={toolbarSearchSx} />
          {selectedRowIds.size > 0 && (
            <Button
              variant="outlined"
              startIcon={<IconArchive size={16} />}
              onClick={() => setUsersToArchive(Array.from(selectedRowIds))}
              sx={[modalDangerBtnSx, { "&&&": { height: 35, minHeight: 35, py: 0 } }]}
            >
              Archive {selectedRowIds.size}
            </Button>
          )}
        </Stack>
        <Stack direction="row" alignItems="center" justifyContent="end" gap="7px">
          <ColumnVisibilityButton table={table} label="Columns" sx={toolbarButtonSx} />
          <Tooltip title="More">
            <Button variant="outlined" aria-label="More" onClick={(e) => setMoreAnchor(e.currentTarget)} sx={moreBtnSx}>
              <IconDotsVertical size={19} />
            </Button>
          </Tooltip>
          <Menu
            anchorEl={moreAnchor}
            open={Boolean(moreAnchor)}
            onClose={() => setMoreAnchor(null)}
            anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
            transformOrigin={{ vertical: "top", horizontal: "right" }}
            slotProps={{ paper: { sx: { minWidth: 180, mt: "6px" } } }}
          >
            <MenuItem
              onClick={() => {
                setMoreAnchor(null);
                setFormFor(0);
              }}
            >
              <ListItemIcon>
                <IconPlus size={16} />
              </ListItemIcon>
              Add client
            </MenuItem>
            <MenuItem
              onClick={() => {
                setMoreAnchor(null);
                setArchiveDrawerOpen(true);
              }}
            >
              <ListItemIcon>
                <IconArchive size={16} />
              </ListItemIcon>
              Archived clients
            </MenuItem>
          </Menu>
        </Stack>
      </Stack>
      <Divider />

      <Box
        sx={{
          display: "flex",
          flexDirection: "column",
          flex: 1,
          minHeight: 130,
          "& .MuiTableCell-root": { px: "12px" },
          // the heading row stays 47px (the client's): the header checkbox is not the global 34px one
          "&& thead .header-checkbox": { height: "auto !important", width: "auto !important", p: "0 !important" },
          // all columns keep their room; on a narrow screen the table scrolls sideways (Actions stays pinned)
          "& table": { minWidth: 1180 },
          ...tableHeadSx,
        }}
      >
        <InventoryTable table={table} loading={fetchClient} rowCount={data.length} onRowClick={(row: ClientList) => setFormFor(row.id)} />
      </Box>
      <Divider />
      <TablePaginationFooter selectedCount={selectedRowIds.size} table={table} totalRows={totalRows} />

      {/* Archived clients */}
      <ArchiveClient open={archiveDrawerOpen} onClose={() => setArchiveDrawerOpen(false)} onWorkUpdated={fetchClients} />

      {/* Add / edit client */}
      <ClientForm
        open={formFor !== null}
        clientId={formFor || null}
        onClose={() => setFormFor(null)}
        onSaved={(link) => {
          setFormFor(null);
          fetchClients();
          if (link) setInviteLink(link);
        }}
      />

      {/* The new client's invite link */}
      <ModalShell
        open={!!inviteLink}
        title="Invitation link"
        subtitle="Send this link to the client to sign in"
        onClose={() => setInviteLink(null)}
        width={520}
        footer={
          <>
            <Button onClick={() => setInviteLink(null)} sx={modalTextBtnSx}>
              Close
            </Button>
            <Button variant="contained" startIcon={<IconCopy size={16} />} onClick={() => copyText(inviteLink ?? "", () => setInviteLink(null))} sx={modalPrimaryBtnSx}>
              Copy link
            </Button>
          </>
        }
      >
        <TextField fullWidth value={inviteLink ?? ""} slotProps={{ input: { readOnly: true } }} onFocus={(e) => e.target.select()} />
      </ModalShell>

      {/* Archive the selected clients */}
      <ConfirmModal
        open={usersToArchive.length > 0}
        title={usersToArchive.length > 1 ? "Archive clients" : "Archive client"}
        confirmLabel="Archive"
        busy={archiving}
        onClose={() => setUsersToArchive([])}
        onConfirm={handleArchive}
        message={
          usersToArchive.length > 1
            ? `Are you sure you want to archive ${usersToArchive.length} clients from the company?`
            : "Are you sure you want to archive this client from the company?"
        }
      />

      {/* Re-invite an expired client */}
      <ModalShell
        open={reinviteId !== null}
        title="Re-invite client"
        onClose={() => setReinviteId(null)}
        onSubmit={handleReinvite}
        busy={reinviting}
        width={450}
        footer={
          <>
            <Button onClick={() => setReinviteId(null)} disabled={reinviting} sx={modalTextBtnSx}>
              Close
            </Button>
            <Button type="submit" variant="contained" disabled={reinviting || !expireDate} sx={[modalPrimaryBtnSx, disabledPrimarySx]}>
              {reinviting ? "Please wait..." : "Re-invite"}
            </Button>
          </>
        }
      >
        <Box component="p" sx={{ ...modalTextSx, m: 0 }}>
          The client&apos;s invite link works again until the new date.
        </Box>
        <ModalField label="Login expires on">
          <TextField type="date" fullWidth required value={expireDate} onChange={(e) => setExpireDate(e.target.value)} />
        </ModalField>
      </ModalShell>
    </Box>
  );
};

export default ClientList;
