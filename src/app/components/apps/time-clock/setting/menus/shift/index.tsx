import React, { useState, useEffect } from "react";
import {
    Box,
    TextField,
    InputAdornment,
    Stack,
    Tooltip,
    Typography,
    Drawer,
    Button,
    IconButton,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Menu,
    MenuItem,
    ListItemIcon,
} from "@mui/material";
import api from "@/utils/axios";
import ShiftSettings from "./shift-settings";
import {
    IconDotsVertical,
    IconNotes,
    IconPlus,
    IconSearch,
    IconTrash,
    IconX,
} from "@tabler/icons-react";
import IOSSwitch from "@/app/components/common/IOSSwitch";
import toast from "react-hot-toast";
import Link from "next/link";
import ArchiveShifts from "./archive";
import {normalizeStartWorkAllowedFrom} from "@/app/components/apps/time-tracking/startWorkWindow";

interface Shift {
    id: number;
    name: string;
    days: string;
    time: string;
    break: string;
    earliestStart: string | null;
    enabled: boolean;
    assignedUserCount?: number;
}

interface User {
    id: number;
    name: string;
    email?: string;
    avatar?: string;
    role?: string;
    assigned?: boolean;
}

interface ShiftListsProps {
    onClose?: () => void;
}

// Main ShiftLists
const ShiftLists: React.FC<ShiftListsProps> = ({ onClose }) => {
    const [shifts, setShifts] = useState<Shift[]>([]);
    const [searchQuery, setSearchQuery] = useState("");
    const [shiftSidebar, setShiftSidebar] = useState(false);
    const [shiftId, setShiftId] = useState<number | undefined>(undefined);
    const [openDeleteModal, setOpenDeleteModal] = useState(false);
    const [anchorEl, setAnchorEl] = React.useState<null | HTMLElement>(null);
    const openMenu = Boolean(anchorEl);
    const [archiveDrawerOpen, setarchiveDrawerOpen] = useState(false);

    const fetchShifts = async () => {
        try {
            const response = await api.get("/setting/get-shift-settings");
            if (response.data?.IsSuccess) {
                const transformedShifts: Shift[] = response.data.info.map(
                    (shift: any) => ({
                        id: shift.id,
                        name: shift.name,
                        days:
                            shift.days
                                .filter((day: any) => day.status)
                                .map(
                                    (day: any) =>
                                        day.name.charAt(0).toUpperCase() + day.name.slice(1)
                                )
                                .join(",") || "Every weekday",
                        time: `${shift.start_time} - ${shift.end_time}`,
                        earliestStart: normalizeStartWorkAllowedFrom(shift.start_work_allowed_from),
                        break:
                            shift.shift_breaks.length > 0
                                ? `${shift.shift_breaks[0].break_start_time} - ${shift.shift_breaks[0].break_end_time}`
                                : "No break",
                        enabled: shift.status,
                        assignedUserCount: shift.assigned_users_count ?? shift.users?.length ?? 0,
                    })
                );
                setShifts(transformedShifts);
            }
        } catch (error) {
            console.error("Error fetching shifts:", error);
        }
    };

    useEffect(() => {
        fetchShifts();
    }, []);

    const toggleShift = async (id: number) => {
        const updatedShifts = shifts.map((shift) =>
            shift.id === id ? { ...shift, enabled: !shift.enabled } : shift
        );
        setShifts(updatedShifts);
        const enabled = updatedShifts.find((shift) => shift.id === id)?.enabled;
        try {
            await api.post("/setting/change-shift-status", {
                shift_id: id,
                status: enabled,
            });
        } catch (error) {
            console.error("Error toggling shift status:", error);
            setShifts(shifts);
        }
    };

    const filteredShifts = shifts.filter((shift) =>
        shift.name.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const handleEditShiftSidebar = (shiftId: number) => {
        setShiftId(shiftId);
        setShiftSidebar(true);
    };

    const handleCloseSidebar = () => {
        setShiftSidebar(false);
        setShiftId(undefined);
        fetchShifts();
    };

    const handleAddShift = () => {
        setShiftId(undefined);
        setShiftSidebar(true);
    };

    const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
        setAnchorEl(event.currentTarget);
    };

    const handleClose = () => {
        setAnchorEl(null);
    };

    const handleArchive = async () => {
        try {
            const response = await api.post(`shift/archive`, { shift_id: shiftId });
            if (response.data.IsSuccess) {
                toast.success(response.data.message);
            }
            setOpenDeleteModal(false);
            fetchShifts();
        } catch (error) {
            console.error(error);
        }
    };

    return (
        <Box
            sx={{
                display: "flex",
                flexDirection: "column",
                height: "100%",
                overflow: "hidden",
            }}
        >
            {/* Toolbar: search on the left, Add Shift and more actions on the right */}
            <Stack direction="row" alignItems="center" justifyContent="space-between" gap={1} px={2} pt={2} pb={2}>
                <TextField
                    size="small"
                    placeholder="Search..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    InputProps={{
                        endAdornment: (
                            <InputAdornment position="end">
                                <IconSearch size={16} />
                            </InputAdornment>
                        ),
                    }}
                />
                <Stack direction="row" alignItems="center" gap={1}>
                    <Button variant="contained" startIcon={<IconPlus size={16} />} onClick={handleAddShift}>
                        Add Shift
                    </Button>
                    <IconButton
                        id="basic-button"
                        aria-controls={openMenu ? "basic-menu" : undefined}
                        aria-haspopup="true"
                        aria-expanded={openMenu ? "true" : undefined}
                        onClick={handleClick}
                    >
                        <IconDotsVertical size={18} />
                    </IconButton>
                <Menu
                    id="basic-menu"
                    anchorEl={anchorEl}
                    open={openMenu}
                    onClose={handleClose}
                    slotProps={{ list: { "aria-labelledby": "basic-button" } }}
                >
                    <MenuItem onClick={handleClose}>
                        <Link
                            color="body1"
                            href="#"
                            onClick={(e) => {
                                e.preventDefault();
                                setarchiveDrawerOpen(true);
                            }}
                            style={{
                                width: "100%",
                                color: "#11142D",
                                textTransform: "none",
                                display: "flex",
                                alignItems: "center",
                                justifyItems: "center",
                            }}
                        >
                            <ListItemIcon>
                                <IconNotes width={18} />
                            </ListItemIcon>
                            Archived List
                        </Link>
                    </MenuItem>
                </Menu>
                </Stack>
            </Stack>

            {/* Shift cards */}
            <Box sx={{ flex: 1, minHeight: 0, overflowY: "auto", px: 2, pb: 2 }}>
                {filteredShifts.length === 0 ? (
                    <Typography variant="body2" sx={{ textAlign: "center", color: "text.secondary", py: 6 }}>
                        {searchQuery
                            ? <>No shifts found matching &quot;{searchQuery}&quot;</>
                            : <>No shifts available. Click &quot;Add Shift&quot; to create one.</>}
                    </Typography>
                ) : (
                    <Box
                        sx={{
                            display: "grid",
                            gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))",
                            gap: 1.5,
                        }}
                    >
                        {filteredShifts.map((shift) => (
                            <Box
                                key={shift.id}
                                onClick={() => handleEditShiftSidebar(shift.id)}
                                sx={{
                                    p: 2,
                                    border: 1,
                                    borderColor: "divider",
                                    borderRadius: 2,
                                    bgcolor: "background.paper",
                                    cursor: "pointer",
                                    transition: "border-color 120ms",
                                    "&:hover": { borderColor: "primary.main" },
                                    opacity: shift.enabled ? 1 : 0.7,
                                }}
                            >
                                <Box display="flex" alignItems="flex-start" justifyContent="space-between" gap={1}>
                                    <Box sx={{ minWidth: 0 }}>
                                        <Typography
                                            variant="body1"
                                            fontWeight={500}
                                            noWrap
                                            sx={{ textTransform: "capitalize" }}
                                        >
                                            {shift.name}
                                        </Typography>
                                        <Typography variant="body2" color="text.secondary" noWrap>
                                            {shift.days}
                                        </Typography>
                                    </Box>
                                    <Box display="flex" alignItems="center" gap={0.5} flexShrink={0}>
                                        <IOSSwitch
                                            checked={shift.enabled}
                                            onChange={() => toggleShift(shift.id)}
                                            onClick={(e) => e.stopPropagation()}
                                            color="primary"
                                            aria-label={`Toggle ${shift.name} shift`}
                                        />
                                        <Tooltip title="Archive">
                                            <IconButton
                                                color="error"
                                                size="small"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    setShiftId(shift.id);
                                                    setOpenDeleteModal(true);
                                                }}
                                            >
                                                <IconTrash size={16} />
                                            </IconButton>
                                        </Tooltip>
                                    </Box>
                                </Box>
                                <Stack direction="row" gap={3} mt={1.5}>
                                    <Box>
                                        <Typography variant="caption" color="text.secondary">Shift</Typography>
                                        <Typography variant="body2">
                                            {shift.time}
                                            {shift.earliestStart ? (
                                                <Box component="span" sx={{ color: "text.secondary", ml: 0.5 }}>
                                                    (from {shift.earliestStart})
                                                </Box>
                                            ) : null}
                                        </Typography>
                                    </Box>
                                    <Box>
                                        <Typography variant="caption" color="text.secondary">Break</Typography>
                                        <Typography variant="body2">{shift.break}</Typography>
                                    </Box>
                                </Stack>
                            </Box>
                        ))}
                    </Box>
                )}
            </Box>

            {/* Shift Settings Drawer */}
            <Drawer
                anchor="right"
                open={shiftSidebar}
                onClose={handleCloseSidebar}
                sx={{
                    "& .MuiDrawer-paper": {
                        width: 500,
                        boxShadow: "-4px 0 12px rgba(0,0,0,0.1)",
                    },
                }}
            >
                <ShiftSettings
                    shiftId={shiftId}
                    onSaveSuccess={handleCloseSidebar}
                    onClose={handleCloseSidebar}
                />
            </Drawer>

            {/* Archive Confirmation Dialog */}
            <Dialog open={openDeleteModal} onClose={() => setOpenDeleteModal(false)}>
                <DialogTitle>
                    <Typography color="text.primary" fontWeight={500} fontSize="1rem">
                        Archive Confirmation
                    </Typography>
                    <IconButton
                        onClick={() => setOpenDeleteModal(false)}
                        sx={{
                            position: "absolute",
                            right: 12,
                            top: 8,
                            backgroundColor: "transparent",
                        }}
                    >
                        <IconX size={18} />
                    </IconButton>
                </DialogTitle>
                <DialogContent>
                    <Typography>Are you sure you want to archive this shift?</Typography>
                </DialogContent>
                <DialogActions>
                    <Button
                        onClick={() => setOpenDeleteModal(false)}
                        variant="outlined"
                        color="primary"
                    >
                        Cancel
                    </Button>
                    <Button variant="outlined" color="error" onClick={handleArchive}>
                        Archive
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Archive List Drawer */}
            <ArchiveShifts
                open={archiveDrawerOpen}
                onClose={() => setarchiveDrawerOpen(false)}
                onWorkUpdated={fetchShifts}
            />
        </Box>
    );
};

export default ShiftLists;
