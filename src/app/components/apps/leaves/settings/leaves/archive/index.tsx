import React, {useEffect, useState} from 'react';
import ArchiveDrawer from "@/app/components/common/ArchiveDrawer";
import {
  Typography,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from "@mui/material";

import api from '@/utils/axios';
import {useSession} from 'next-auth/react';
import {User} from 'next-auth';

import toast from 'react-hot-toast';

interface ArchiveLeaveProps {
    open: boolean;
    onClose: () => void;
    onWorkUpdated?: () => void;
}

export type LeaveList = {
    id: number;
    name: string;
    type: string;
};

const ArchiveLeave: React.FC<ArchiveLeaveProps> = ({
                                                       open,
                                                       onClose,
                                                       onWorkUpdated,
                                                   }) => {
    const [loading, setLoading] = useState<boolean>(true);
    const [data, setData] = useState<LeaveList[]>([]);
    const session = useSession();
    const user = session.data?.user as User & { company_id?: number | null };
    const [openDialog, setOpenDialog] = useState(false);
    const [selectedItem, setSelectedItem] = useState<{
        id: number;
        action: 'restore' | 'delete';
    } | null>(null);

    // Fetch data
    const fetchArchiveAddress = async () => {
        try {
            setLoading(true);
            const res = await api.get(
                `company-leaves/archive-list?company_id=${user.company_id}`
            );
            if (res.data?.info) {
                setData(res.data.info);
            }
        } catch (err) {
            console.error('Failed to fetch archive addresses', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if(open == true){
            fetchArchiveAddress();
        }
    }, [open]);

    const handleConfirmAction = async () => {
        if (!selectedItem) return;

        try {
            const payload = {
                id: selectedItem.id,
            };
            if (selectedItem.action === 'restore') {
                let response = await api.post('company-leaves/unarchive', payload);
                if (response.data.IsSuccess == true) {
                    toast.success(response.data.message);
                    onWorkUpdated?.();
                }
            } else if (selectedItem.action === 'delete') {
                let response = await api.post(`/company-leaves/delete`, payload);
                if (response.data.IsSuccess == true) {
                    toast.success(response.data.message);
                }
            }

            fetchArchiveAddress();
        } catch (err) {
            console.error('Action failed', err);
        }
    };

    return (
        <ArchiveDrawer
            open={open}
            onClose={onClose}
            title="Archived Leave List"
            loading={loading}
            emptyText="No archived leave types"
            items={data.map((item) => ({ id: item.id, name: item.name, subtitle: item.type }))}
            onRestore={(id) => {
                setSelectedItem({ id: Number(id), action: "restore" });
                setOpenDialog(true);
            }}
            onDelete={(id) => {
                setSelectedItem({ id: Number(id), action: "delete" });
                setOpenDialog(true);
            }}
        >
            <Dialog open={openDialog} onClose={() => setOpenDialog(false)}>
                <DialogTitle>
                    {selectedItem?.action === 'restore'
                        ? 'Restore Leave'
                        : 'Confirm Deletion'}
                </DialogTitle>
                <DialogContent>
                    <Typography color="textSecondary">
                        Are you sure you want to <strong>{selectedItem?.action}</strong>{' '}
                        this leave?
                    </Typography>
                </DialogContent>
                <DialogActions>
                    <Button
                        onClick={() => setOpenDialog(false)}
                        variant="outlined"
                        color="inherit"
                    >
                        Cancel
                    </Button>
                    <Button
                        color="error"
                        variant="contained"
                        onClick={() => {
                            handleConfirmAction();
                            setOpenDialog(false);
                        }}
                    >
                        Confirm
                    </Button>
                </DialogActions>
            </Dialog>
        </ArchiveDrawer>
    );
};

export default ArchiveLeave;
