"use client";

import React, { useEffect, useState } from "react";
import { Avatar, Box, Button, IconButton, MenuItem, Select, Tooltip, Typography } from "@mui/material";
import { IconPlus, IconTrash } from "@tabler/icons-react";
import { ModalField, ModalShell, modalPrimaryBtnSx, modalTextBtnSx } from "@/app/components/apps/surveys/shared/FormModal";
import { dangerActionSx, toolbarButtonSx } from "@/app/components/apps/surveys/shared/listStyle";
import { policySelectMenuProps, policySelectSx } from "@/app/components/common/PolicyCard";

// Other Permissions (Users Permissions / User Settings) in the look of System Administration › General:
// cards with a title and a help line, then the content. Shared by both screens.

const LINE = "1px solid #e0e3e6";

export type AccessPermission = "view" | "view_edit";
export type AccessUser = { id: number; user_id: number; name: string; user_image?: string | null; permission: AccessPermission };

export const PERMISSION_OPTIONS: { value: AccessPermission; label: string }[] = [
  { value: "view", label: "View only" },
  { value: "view_edit", label: "View & Edit" },
];

// Page layout: on a wide screen the settings card on the left and the access list beside it (top aligned, so the
// list starts at the top and uses the width); on a narrow screen one under the other. Scrolls inside the tab.
export const settingsColumnSx = {
  flex: 1,
  minHeight: 0,
  overflow: "auto",
  display: "grid",
  gridTemplateColumns: { xs: "minmax(0, 1fr)", lg: "minmax(300px, 380px) minmax(0, 1fr)" },
  alignItems: "start",
  alignContent: "start",
  gap: "18px",
  pb: "6px",
} as const;

// One card: title + help line (and an optional button) in the header, the content below, an optional footer.
export const SettingsCard: React.FC<{
  title: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
  footer?: React.ReactNode;
  bodySx?: object;
  children: React.ReactNode;
}> = ({ title, description, action, footer, bodySx, children }) => (
  <Box sx={{ width: "100%", minWidth: 0, border: LINE, borderRadius: "12px" }}>
    <Box
      component="header"
      sx={{ p: { xs: "14px", md: "20px" }, borderBottom: LINE, borderRadius: 0, display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: "12px" }}
    >
      <Box sx={{ minWidth: 0 }}>
        <Typography component="h3" sx={{ fontSize: "1.08rem", fontWeight: 500, lineHeight: 1.5, m: "0 0 5px", color: "#11142d" }}>
          {title}
        </Typography>
        {description && <Typography sx={{ fontSize: ".84rem", lineHeight: 1.5, color: "#777e89", m: 0 }}>{description}</Typography>}
      </Box>
      {action}
    </Box>
    <Box sx={{ p: { xs: "14px", md: "20px" }, display: "flex", flexDirection: "column", gap: "15px", ...bodySx }}>{children}</Box>
    {footer && (
      <Box
        component="footer"
        sx={{ borderTop: LINE, borderRadius: 0, p: "13px 20px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px" }}
      >
        {footer}
      </Box>
    )}
  </Box>
);

// Access list: who can open user details, view only or view & edit. Add opens the modal below.
export const AccessListCard: React.FC<{
  title?: string;
  description: string;
  users: AccessUser[];
  /** list locked (e.g. user management off) */
  disabled?: boolean;
  disabledNote?: string;
  addDisabled?: boolean;
  onAdd: () => void;
  onChange: (user: AccessUser, permission: AccessPermission) => void;
  onRemove: (user: AccessUser) => void;
}> = ({ title = "Access list", description, users, disabled, disabledNote, addDisabled, onAdd, onChange, onRemove }) => (
  <SettingsCard
    title={title}
    description={description}
    action={
      <Button variant="contained" startIcon={<IconPlus size={16} />} onClick={onAdd} disabled={disabled || addDisabled} sx={[toolbarButtonSx, { flexShrink: 0 }]}>
        Add user
      </Button>
    }
    bodySx={{ p: 0, gap: 0 }}
  >
    {disabled && disabledNote && (
      <Typography sx={{ px: "20px", py: "12px", fontSize: ".8rem", color: "#777e89", borderBottom: users.length ? LINE : 0 }}>{disabledNote}</Typography>
    )}
    {users.length === 0 ? (
      <Typography sx={{ px: "20px", py: "18px", fontSize: ".875rem", color: "#777e89" }}>No users yet. Use Add user to give someone access.</Typography>
    ) : (
      users.map((item, index) => (
        <Box
          key={item.id}
          sx={{ display: "flex", alignItems: "center", gap: "12px", px: "20px", py: "10px", borderTop: index ? LINE : 0, opacity: disabled ? 0.6 : 1 }}
        >
          <Avatar src={item.user_image || undefined} alt={item.name} sx={{ width: 30, height: 30, fontSize: "13px" }}>
            {item.name?.charAt(0)?.toUpperCase()}
          </Avatar>
          <Typography sx={{ flex: 1, minWidth: 0, fontSize: ".875rem", color: "#11142d" }} noWrap>
            {item.name}
          </Typography>
          <Select
            size="small"
            value={item.permission}
            disabled={disabled}
            onChange={(event) => onChange(item, event.target.value as AccessPermission)}
            MenuProps={policySelectMenuProps as any}
            sx={{ ...policySelectSx, height: 35, width: 150, flexShrink: 0 }}
          >
            {PERMISSION_OPTIONS.map((option) => (
              <MenuItem key={option.value} value={option.value}>
                {option.label}
              </MenuItem>
            ))}
          </Select>
          <Tooltip title="Remove">
            <span>
              <IconButton aria-label={`Remove ${item.name}`} disabled={disabled} onClick={() => onRemove(item)} sx={dangerActionSx}>
                <IconTrash size={17} />
              </IconButton>
            </span>
          </Tooltip>
        </Box>
      ))
    )}
  </SettingsCard>
);

// Add user to the access list: user + permission (shared modal look).
export const AddAccessModal: React.FC<{
  open: boolean;
  users: { id: number | string; name: string }[];
  busy?: boolean;
  onClose: () => void;
  onSave: (userId: string, permission: AccessPermission) => void;
}> = ({ open, users, busy, onClose, onSave }) => {
  const [userId, setUserId] = useState("");
  const [permission, setPermission] = useState<AccessPermission>("view");

  useEffect(() => {
    if (open) {
      setUserId("");
      setPermission("view");
    }
  }, [open]);

  return (
    <ModalShell
      open={open}
      title="Add user"
      subtitle="Choose a user and what they can do with user details."
      onClose={onClose}
      busy={busy}
      onSubmit={(e) => {
        e.preventDefault();
        if (userId) onSave(userId, permission);
      }}
      footer={
        <>
          <Button onClick={onClose} disabled={busy} sx={modalTextBtnSx}>
            Close
          </Button>
          <Button type="submit" variant="contained" disabled={busy || !userId} sx={modalPrimaryBtnSx}>
            {busy ? "Saving..." : "Save"}
          </Button>
        </>
      }
    >
      <ModalField label="User">
        <Select
          size="small"
          displayEmpty
          value={userId}
          onChange={(event) => setUserId(String(event.target.value))}
          MenuProps={{ ...(policySelectMenuProps as any), PaperProps: { ...(policySelectMenuProps as any).PaperProps, sx: { ...(policySelectMenuProps as any).PaperProps.sx, maxHeight: 320 } } }}
          sx={policySelectSx}
          renderValue={(value) =>
            value ? users.find((u) => String(u.id) === String(value))?.name : <Box component="span" sx={{ color: "#a2a5aa" }}>Select user</Box>
          }
        >
          {users.map((item) => (
            <MenuItem key={item.id} value={String(item.id)}>
              {item.name}
            </MenuItem>
          ))}
        </Select>
      </ModalField>
      <ModalField label="Permission">
        <Select
          size="small"
          value={permission}
          onChange={(event) => setPermission(event.target.value as AccessPermission)}
          MenuProps={policySelectMenuProps as any}
          sx={policySelectSx}
        >
          {PERMISSION_OPTIONS.map((option) => (
            <MenuItem key={option.value} value={option.value}>
              {option.label}
            </MenuItem>
          ))}
        </Select>
      </ModalField>
    </ModalShell>
  );
};
