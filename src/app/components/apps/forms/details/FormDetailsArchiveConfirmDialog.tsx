import React from 'react';
import { ConfirmModal } from '@/app/components/apps/surveys/shared/FormModal';

// Archive one form from its details page: the client's confirm modal (title, message, Close + Archive).
const FormDetailsArchiveConfirmDialog = ({
    open,
    formName,
    loading,
    onClose,
    onConfirm,
}: {
    open: boolean;
    formName: string;
    loading: boolean;
    onClose: () => void;
    onConfirm: () => void;
}) => (
    <ConfirmModal
        open={open}
        title="Archive form"
        confirmLabel="Archive"
        confirmColor="primary"
        busy={loading}
        onClose={onClose}
        onConfirm={onConfirm}
        message={`${formName || 'This form'} will be excluded from mobile app content. All the data will remain available.`}
    />
);

export default FormDetailsArchiveConfirmDialog;
