import React from 'react';
import {Avatar, Box, Stack, Typography} from '@mui/material';

export type FormUserIdentityValue = {
    id?: string | number;
    name?: string | null;
    first_name?: string | null;
    last_name?: string | null;
    email?: string | null;
    trade_name?: string | null;
    user_image?: string | null;
    user_thumb_image?: string | null;
    createdBy_thumb_image?: string | null;
    admin_thumb_image?: string | null;
};

export const getFormUserName = (user?: FormUserIdentityValue | null) => (
    user?.name || `${user?.first_name || ''} ${user?.last_name || ''}`.trim() || user?.email || '-'
);

export const getFormUserTradeName = (user?: FormUserIdentityValue | null) => (
    user?.trade_name || '-'
);

export const getFormUserImage = (user?: FormUserIdentityValue | null) => (
    user?.user_image || user?.user_thumb_image || user?.createdBy_thumb_image || user?.admin_thumb_image || '/images/users/user.png'
);

export const getFormUserInitials = (user?: FormUserIdentityValue | null) => (
    getFormUserName(user).split(/\s+/).filter(Boolean).slice(0, 2)
        .map((part) => part.charAt(0).toUpperCase()).join('') || 'U'
);

// A person in the client's look (.demo-person): 30px photo, the name, the trade on a grey second line.
const FormUserIdentity = ({user}: { user?: FormUserIdentityValue | null; }) =>
{
    const name = getFormUserName(user);
    const tradeName = getFormUserTradeName(user);
    const image = getFormUserImage(user);

    return (
        <Stack direction="row" alignItems="center" gap="12px" sx={{minWidth: 0}}>
            <Avatar
                src={image}
                alt={name}
                sx={{ width: 30, height: 30, m: '0 !important', flexShrink: 0 }}
            />

            <Box sx={{ minWidth: 0, ml: '0 !important' }}>
                <Typography
                    noWrap
                    title={name}
                    sx={{ fontSize: '0.875rem', fontWeight: 500, lineHeight: 1.45, color: '#11142d', maxWidth: 190 }}
                >
                    {name}
                </Typography>

                <Typography
                    noWrap
                    sx={{ fontSize: '0.78rem', lineHeight: 1.5, color: '#777e89', maxWidth: 190 }}
                >
                    {tradeName}
                </Typography>
            </Box>
        </Stack>
    );
};

export default FormUserIdentity;
