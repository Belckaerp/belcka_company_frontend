import React, {useEffect, useState} from 'react';
import {
    Box,
    Typography,
    Button,
    Autocomplete,
    Avatar,
    Chip,
    TextField,
} from '@mui/material';
import {ModalField, ModalShell, modalPrimaryBtnSx, modalTextBtnSx} from '@/app/components/apps/surveys/shared/FormModal';
import CustomTextField from '@/app/components/forms/theme-elements/CustomTextField';
import api from '@/utils/axios';

export interface GroupMember {
    id: number;
    name: string;
    image?: string | null;
    group_id?: number | null;
    group_name?: string | null;
    trade_name?: string | null;
}

export interface UserGroup {
    id: number;
    name: string;
    description: string | null;
    members_count: number;
    members: GroupMember[];
}

export interface GroupFormData {
    name: string;
    description: string;
    members: GroupMember[];
}

interface GroupDrawerProps {
    open: boolean;
    group: UserGroup | null;
    onClose: () => void;
    onSubmit: (data: GroupFormData) => void;
    isSaving: boolean;
}

const emptyForm: GroupFormData = {name: '', description: '', members: []};

const GroupDrawer: React.FC<GroupDrawerProps> = ({
                                                     open,
                                                     group,
                                                     onClose,
                                                     onSubmit,
                                                     isSaving,
                                                 }) => {
    const [formData, setFormData] = useState<GroupFormData>(emptyForm);
    const [users, setUsers] = useState<GroupMember[]>([]);

    useEffect(() => {
        if (!open) return;
        setFormData(
            group
                ? {
                    name: group.name,
                    description: group.description ?? '',
                    members: group.members,
                }
                : emptyForm,
        );

        const fetchUsers = async () => {
            try {
                const res = await api.get(`user/get-user-lists`);
                if (res.data?.info) {
                    setUsers(
                        res.data.info.map((u: any) => ({
                            id: u.id,
                            name: u.name,
                            image: u.user_thumb_image || u.user_image || null,
                            group_id: u.group_id ?? null,
                            group_name: u.group_name ?? null,
                            trade_name: u.trade_name ?? null,
                        })),
                    );
                }
            } catch (err) {
                console.error('Failed to fetch users', err);
            }
        };
        fetchUsers();
    }, [open, group]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.name.trim()) return;
        onSubmit(formData);
    };

    // Add / edit group as a modal (client's design, like the other Add / Edit forms).
    return (
        <ModalShell
            open={open}
            title={group ? 'Edit group' : 'Add group'}
            subtitle="Name the group and choose its users."
            onClose={onClose}
            busy={isSaving}
            onSubmit={handleSubmit}
            footer={
                <>
                    <Button onClick={onClose} sx={modalTextBtnSx}>
                        Close
                    </Button>
                    <Button
                        type="submit"
                        variant="contained"
                        disabled={isSaving || !formData.name.trim()}
                        sx={modalPrimaryBtnSx}
                    >
                        {isSaving ? 'Saving...' : 'Save'}
                    </Button>
                </>
            }
        >
            <ModalField label="Name">
                <CustomTextField
                    id="name"
                    name="name"
                    autoFocus
                    placeholder="Enter group name..."
                    value={formData.name}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                        setFormData({...formData, name: e.target.value})
                    }
                    inputProps={{maxLength: 100}}
                    fullWidth
                />
            </ModalField>

            <ModalField label="Description">
                <TextField
                    id="description"
                    name="description"
                    placeholder="Enter description..."
                    value={formData.description}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                        setFormData({...formData, description: e.target.value})
                    }
                    fullWidth
                    multiline
                    minRows={2}
                />
            </ModalField>

            <ModalField
                label="Users"
                hint="A user can be in only one group. Users already in another group can't be selected; remove them from that group first."
            >
                <Autocomplete
                    multiple
                    fullWidth
                    disableCloseOnSelect
                    filterSelectedOptions
                    options={users}
                    value={formData.members}
                    onChange={(_, newValue) =>
                        setFormData({...formData, members: newValue})
                    }
                    getOptionLabel={(option) => option.name || ''}
                    slotProps={{listbox: {sx: {maxHeight: 260}}}}
                    getOptionDisabled={(option) =>
                        !!option.group_id && option.group_id !== group?.id
                    }
                    isOptionEqualToValue={(option, value) =>
                        Number(option.id) === Number(value.id)
                    }
                    renderOption={({key, ...props}, option) => (
                        <Box component="li" key={option.id} {...props} sx={{display: 'flex', alignItems: 'center', gap: 1.5}}>
                            <Avatar
                                src={option.image ?? ''}
                                alt={option.name}
                                sx={{width: 28, height: 28, fontSize: '12px'}}
                            >
                                {option.name?.[0]?.toUpperCase()}
                            </Avatar>
                            <Typography component="span" variant="body2">
                                {option.name}
                            </Typography>
                            {option.group_id && option.group_id !== group?.id && (
                                <Typography
                                    variant="caption"
                                    color="textSecondary"
                                    sx={{ml: 'auto', pl: 1, whiteSpace: 'nowrap'}}
                                >
                                    In: {option.group_name}
                                </Typography>
                            )}
                        </Box>
                    )}
                    renderValue={(value, getItemProps) =>
                        value.map((option, index) => {
                            const {key, ...tagProps} = getItemProps({index});
                            return (
                                <Chip
                                    {...tagProps}
                                    key={option.id}
                                    avatar={<Avatar src={option.image ?? ''} alt={option.name}>{option.name?.[0]?.toUpperCase()}</Avatar>}
                                    label={option.name}
                                    sx={{maxWidth: '100%'}}
                                />
                            );
                        })
                    }
                    renderInput={(params) => (
                        <CustomTextField
                            {...params}
                            placeholder={formData.members.length ? '' : 'Select users'}
                            sx={{
                                // Many selected users scroll inside the box (max 160px) instead of growing the modal.
                                '& .MuiAutocomplete-inputRoot': {
                                    flexWrap: 'wrap',
                                    alignItems: 'center',
                                    height: 'auto',
                                    minHeight: 36,
                                    paddingTop: '4px',
                                    paddingBottom: '4px',
                                    paddingRight: '65px !important',
                                    position: 'static',
                                    maxHeight: 160,
                                    overflowY: 'auto',
                                },
                                '& .MuiAutocomplete-input': {
                                    minWidth: '80px !important',
                                    flexGrow: 1,
                                },
                                '& .MuiAutocomplete-tag': {margin: '3px', maxWidth: '100%'},
                                '& .MuiAutocomplete-endAdornment': {
                                    right: '8px',
                                    top: '20px',
                                    transform: 'translateY(-50%)',
                                },
                            }}
                        />
                    )}
                />
            </ModalField>
        </ModalShell>
    );
};

export default GroupDrawer;
