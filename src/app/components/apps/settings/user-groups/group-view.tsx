import React from 'react';
import {Avatar, Box, Button, Typography} from '@mui/material';
import {ModalShell, modalPrimaryBtnSx, modalTextBtnSx} from '@/app/components/apps/surveys/shared/FormModal';
import type {UserGroup} from './group-drawer';

// Groups › View: the group's description and its users, read only. Edit opens the Add / Edit group modal.
const labelSx = {fontSize: '0.78rem', lineHeight: 1.5, color: '#777e89', mb: '4px'};

const GroupView: React.FC<{
    group: UserGroup | null;
    onClose: () => void;
    onEdit: (group: UserGroup) => void;
}> = ({group, onClose, onEdit}) => (
    <ModalShell
        open={!!group}
        title={group?.name ?? ''}
        subtitle={`${group?.members_count ?? 0} ${group?.members_count === 1 ? 'user' : 'users'}`}
        onClose={onClose}
        footer={
            <>
                <Button onClick={onClose} sx={modalTextBtnSx}>
                    Close
                </Button>
                <Button variant="contained" onClick={() => group && onEdit(group)} sx={modalPrimaryBtnSx}>
                    Edit
                </Button>
            </>
        }
    >
        <Box>
            <Typography sx={labelSx}>Description</Typography>
            <Typography sx={{fontSize: '0.875rem', color: '#11142d', whiteSpace: 'pre-wrap'}}>
                {group?.description?.trim() || '-'}
            </Typography>
        </Box>

        <Box>
            <Typography sx={labelSx}>Users</Typography>
            {group && group.members.length > 0 ? (
                <Box sx={{border: '1px solid #e0e3e6', borderRadius: '8px', maxHeight: 320, overflowY: 'auto'}}>
                    {group.members.map((member, index) => (
                        <Box
                            key={member.id}
                            sx={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 1.5,
                                px: '12px',
                                py: '8px',
                                borderTop: index ? '1px solid #e0e3e6' : 0,
                            }}
                        >
                            <Avatar src={member.image ?? ''} alt={member.name} sx={{width: 28, height: 28, fontSize: '12px'}}>
                                {member.name?.[0]?.toUpperCase()}
                            </Avatar>
                            <Typography sx={{fontSize: '0.875rem', color: '#11142d'}}>{member.name}</Typography>
                        </Box>
                    ))}
                </Box>
            ) : (
                <Typography sx={{fontSize: '0.875rem', color: '#777e89'}}>No users in this group yet.</Typography>
            )}
        </Box>
    </ModalShell>
);

export default GroupView;
