'use client';
import React, {createContext, useCallback, useContext, useEffect, useState} from 'react';
import api from '@/utils/axios';
import BlankCard from '@/app/components/shared/BlankCard';
import {Access} from './lib';

type Ctx = {access: Access | null; reload: () => void};
const AccessContext = createContext<Ctx>({access: null, reload: () => undefined});

// Kept between visits so coming back to PayPilot opens at once; it is refreshed in the background.
let cachedAccess: Access | null = null;
let pendingAccess: Promise<Access> | null = null;

// Starts (or joins) the access request; the layout calls it early so it runs alongside the permission check.
export const prefetchPaypilotAccess = () => {
    if (!pendingAccess) {
        pendingAccess = api
            .get('paypilot/access/get')
            .then((res) => (cachedAccess = res.data.info as Access))
            .finally(() => {
                pendingAccess = null;
            });
    }
    return pendingAccess;
};

// What the signed-in user may do in PayPilot (the API checks every action too).
export const PaypilotAccessProvider = ({children}: {children: React.ReactNode}) => {
    const [access, setAccess] = useState<Access | null>(cachedAccess);
    const [failed, setFailed] = useState(false);

    const reload = useCallback(() => {
        prefetchPaypilotAccess()
            .then(setAccess)
            .catch(() => setFailed(true));
    }, []);

    useEffect(reload, [reload]);

    if (!access && !failed) {
        // Same empty card the other tabs show while loading, instead of a spinner.
        return <BlankCard sx={{height: 'calc(100vh - var(--page-offset, 100px))'}}>{null}</BlankCard>;
    }
    return <AccessContext.Provider value={{access, reload}}>{children}</AccessContext.Provider>;
};

export const usePaypilotAccess = () => useContext(AccessContext);

export const useCan = () => {
    const {access} = usePaypilotAccess();
    const p = access?.permissions;
    return {
        access,
        view: !!p?.view,
        customers: !!p?.customers,
        create: !!p?.create,
        send: !!p?.send,
        recordPayment: !!p?.record_payment,
        answerQueries: !!p?.answer_queries,
        settings: !!p?.settings,
        approve: !!p?.approve,
        approvalOn: access?.approval_route === 'single',
    };
};
