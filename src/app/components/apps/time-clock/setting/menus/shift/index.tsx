import React, { useState, useEffect } from "react";
import {
    Box,
    Button,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    Divider,
    Drawer,
    IconButton,
    InputAdornment,
    ListItemIcon,
    Menu,
    MenuItem,
    Stack,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    TextField,
    Tooltip,
    Typography,
} from "@mui/material";
import api from "@/utils/axios";
import ShiftSettings from "./shift-settings";
import {
    IconDotsVertical,
    IconEdit,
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
            {/* Toolbar: search left, actions right (same as the other settings tabs) */}
            <Stack direction="row" alignItems="center" justifyContent="space-between" gap={1} sx={{ mx: 2, mb: 2 }}>
                <TextField
                    placeholder="Search..."
                    size="small"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    sx={{ flex: { xs: 1, sm: "0 0 auto" } }}
                    InputProps={{
                        endAdornment: (
                            <InputAdornment position="end">
                                <IconSearch size={16} />
                            </InputAdornment>
                        ),
                    }}
                />
                <Stack direction="row" alignItems="center" gap={0.5}>
                    <Button
                        variant="contained"
                        color="primary"
                        onClick={handleAddShift}
                        startIcon={<IconPlus size={16} />}
                        sx={{ whiteSpace: "nowrap" }}
                    >
                        Add Shift
                    </Button>
                    <IconButton
                        id="basic-button"
                        aria-controls={openMenu ? "basic-menu" : undefined}
                        aria-haspopup="true"
                        aria-expanded={openMenu ? "true" : undefined}
                        onClick={handleClick}
                    >
                        <IconDotsVertical width={18} />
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
            <Divider />

            {/* Shifts */}
            <TableContainer sx={{ flex: 1, minHeight: 0 }}>
                <Table stickyHeader sx={{ "& td:first-of-type, & th:first-of-type": { pl: 2 } }}>
                    <TableHead>
                        <TableRow>
                            <TableCell sx={{ py: '10.5px' }}><Typography variant="subtitle2">Name</Typography></TableCell>
                            <TableCell sx={{ py: '10.5px' }}><Typography variant="subtitle2">Days</Typography></TableCell>
                            <TableCell sx={{ py: '10.5px' }}><Typography variant="subtitle2">Shift</Typography></TableCell>
                            <TableCell sx={{ py: '10.5px' }}><Typography variant="subtitle2">Break</Typography></TableCell>
                            <TableCell sx={{ py: "10.5px", width: 90 }}><Typography variant="subtitle2">Status</Typography></TableCell>
                            <TableCell sx={{ py: "10.5px", width: 100 }}><Typography variant="subtitle2">Actions</Typography></TableCell>
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {filteredShifts.map((shift) => (
                            <TableRow
                                key={shift.id}
                                hover
                                onClick={() => handleEditShiftSidebar(shift.id)}
                                sx={{ cursor: "pointer" }}
                            >
                                <TableCell sx={{ padding: "6px 10px", whiteSpace: "nowrap" }}>
                                    <Typography className="f-14" fontWeight={500} sx={{ textTransform: "capitalize" }}>
                                        {shift.name}
                                    </Typography>
                                </TableCell>
                                <TableCell sx={{ padding: "6px 10px", minWidth: 200, maxWidth: 320 }}>
                                    <Typography className="f-14" color="text.secondary">
                                        {String(shift.days ?? "").split(",").join(", ")}
                                    </Typography>
                                </TableCell>
                                <TableCell sx={{ padding: "6px 10px", whiteSpace: "nowrap" }}>
                                    <Typography className="f-14">
                                        {shift.time}
                                        {shift.earliestStart ? (
                                            <Box component="span" sx={{ color: "text.secondary", ml: 0.75 }}>
                                                (from {shift.earliestStart})
                                            </Box>
                                        ) : null}
                                    </Typography>
                                </TableCell>
                                <TableCell sx={{ padding: "6px 10px", whiteSpace: "nowrap" }}>
                                    <Typography className="f-14">{shift.break}</Typography>
                                </TableCell>
                                <TableCell sx={{ padding: "6px 10px" }} onClick={(e) => e.stopPropagation()}>
                                    <IOSSwitch
                                        checked={shift.enabled}
                                        onChange={() => toggleShift(shift.id)}
                                        color="primary"
                                        aria-label={`Toggle ${shift.name} shift`}
                                    />
                                </TableCell>
                                <TableCell sx={{ padding: "6px 10px" }}>
                                    <Stack direction="row" alignItems="center" gap={0.5}>
                                        <Tooltip title="Edit">
                                            <IconButton
                                                color="primary"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    handleEditShiftSidebar(shift.id);
                                                }}
                                            >
                                                <IconEdit size={18} />
                                            </IconButton>
                                        </Tooltip>
                                        <Tooltip title="Delete">
                                            <IconButton
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    setShiftId(shift.id);
                                                    setOpenDeleteModal(true);
                                                }}
                                                sx={{ color: "text.secondary", "&:hover": { color: "error.main" } }}
                                            >
                                                <IconTrash size={18} />
                                            </IconButton>
                                        </Tooltip>
                                    </Stack>
                                </TableCell>
                            </TableRow>
                        ))}

                        {filteredShifts.length === 0 && (
                            <TableRow>
                                <TableCell colSpan={6} align="center">
                                    <Typography variant="body2" color="text.secondary" py={4}>
                                        {searchQuery
                                            ? `No shifts found matching "${searchQuery}"`
                                            : 'No shifts available. Click "Add Shift" to create one.'}
                                    </Typography>
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </TableContainer>
            <Divider />
            <Box sx={{ px: 3, py: 1.25 }}>
                <Typography color="textSecondary" fontSize="0.75rem">
                    {filteredShifts.length} Rows
                </Typography>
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
                    <Typography color="GrayText" fontWeight={700}>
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
                        <IconX size={40} />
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
