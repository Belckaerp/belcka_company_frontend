'use client';
import React, {useEffect, useState} from 'react';
import dynamic from 'next/dynamic';
import {Alert, Box, Button, Chip, Dialog, DialogContent, DialogTitle, IconButton, Stack, Typography} from '@mui/material';
import {useTheme} from '@mui/material/styles';
import {IconChevronRight, IconFileText, IconX} from '@tabler/icons-react';
import {useRouter} from 'next/navigation';
import api from '@/utils/axios';
import PageShell, {StatCard} from '../shared/page-shell';
import {useCan} from '../shared/access';
import {money} from '../shared/lib';

const Chart = dynamic(() => import('react-apexcharts'), {ssr: false});

type Point = {label: string; pence: number};

type Overview = {
    outstanding_pence: number;
    overdue_pence: number;
    overdue_count: number;
    received_pence: number;
    unallocated_pence: number;
    unallocated_count: number;
    draft_count: number;
    awaiting_approval_count: number;
    open_queries: number;
    answered_queries: number;
    uncertain_sends: number;
    failed_sends: number;
    paid_this_month_pence: number;
    ready_count: number;
    invoiced_by_month: Point[];
    paid_by_day: Point[];
    today: string;
};

const cardSx = {border: 1, borderColor: 'divider', borderRadius: 1.75, bgcolor: 'background.paper'} as const;

// Action card from the new design: icon, label and a chevron.
const ActionCard = ({label, count, onClick}: {label: string; count?: number; onClick: () => void}) => (
    <Box
        onClick={onClick}
        sx={{...cardSx, p: 2, display: 'flex', alignItems: 'center', gap: 1.5, cursor: 'pointer', '&:hover': {bgcolor: 'primary.light'}}}
    >
        <Box sx={{width: 42, height: 42, borderRadius: 1.25, bgcolor: 'primary.light', color: 'primary.main', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0}}>
            <IconFileText size={22} />
        </Box>
        <Typography sx={{flex: 1, fontSize: '0.95rem'}}>{label}</Typography>
        {!!count && <Chip size="small" color="primary" label={count} />}
        <IconChevronRight size={18} />
    </Box>
);

const BarCard = ({title, points, empty}: {title: string; points: Point[]; empty: string}) => {
    const theme = useTheme();
    const hasData = points.some((p) => p.pence > 0);
    return (
        <Box sx={{...cardSx, p: 2.5, minWidth: 0}}>
            <Typography sx={{fontWeight: 600, mb: 1}}>{title}</Typography>
            {hasData ? (
                <Chart
                    type="bar"
                    height={220}
                    series={[{name: title, data: points.map((p) => p.pence / 100)}]}
                    options={{
                        chart: {toolbar: {show: false}, fontFamily: 'inherit'},
                        colors: [theme.palette.primary.main],
                        plotOptions: {bar: {columnWidth: '55%', borderRadius: 2}},
                        dataLabels: {enabled: false},
                        grid: {borderColor: theme.palette.divider, strokeDashArray: 0},
                        xaxis: {categories: points.map((p) => p.label), axisBorder: {show: false}, axisTicks: {show: false}},
                        yaxis: {labels: {formatter: (v: number) => money(Math.round(v * 100)).replace(/\.00$/, '')}},
                        tooltip: {y: {formatter: (v: number) => money(Math.round(v * 100))}},
                    }}
                />
            ) : (
                <Box sx={{height: 220, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
                    <Typography variant="body2" color="text.secondary">
                        {empty}
                    </Typography>
                </Box>
            )}
        </Box>
    );
};

const PaypilotOverview = () => {
    const can = useCan();
    const router = useRouter();
    const [o, setO] = useState<Overview | null>(null);
    const [todoOpen, setTodoOpen] = useState(false);

    useEffect(() => {
        api.get('paypilot/overview/get')
            .then((res) => setO(res.data.info))
            .catch(() => undefined);
    }, []);

    const go = (href: string) => () => router.push(href);

    const todos = o
        ? [
              {n: o.draft_count, text: 'draft invoices to send', href: '/apps/paypilot/invoices?status=draft', show: can.create || can.send},
              {n: o.awaiting_approval_count, text: 'invoices awaiting approval', href: '/apps/paypilot/invoices?status=awaiting_approval', show: can.approve || can.send},
              {n: o.open_queries, text: 'payment queries waiting for QS', href: '/apps/paypilot/queries', show: true},
              {n: o.answered_queries, text: 'answered queries to allocate', href: '/apps/paypilot/queries', show: can.recordPayment},
          ].filter((t) => t.show)
        : [];

    return (
        <PageShell title="PayPilot">
            {o && (
                <>
                    {(o.uncertain_sends > 0 || o.failed_sends > 0) && (
                        <Alert severity="warning" sx={{mb: 2}} action={<Button onClick={go('/apps/paypilot/invoices')}>Check</Button>}>
                            {o.uncertain_sends > 0 && `${o.uncertain_sends} send${o.uncertain_sends === 1 ? ' is' : 's are'} uncertain and need${o.uncertain_sends === 1 ? 's' : ''} checking. `}
                            {o.failed_sends > 0 && `${o.failed_sends} invoice${o.failed_sends === 1 ? '' : 's'} failed to send.`}
                        </Alert>
                    )}
                    <Box sx={{display: 'grid', gap: 1.25, gridTemplateColumns: {xs: '1fr', sm: '1fr 1fr', lg: 'repeat(4, 1fr)'}, mb: 2.5}}>
                        <StatCard label="Outstanding" value={money(o.outstanding_pence)} onClick={go('/apps/paypilot/invoices?status=outstanding')} />
                        <StatCard label="Overdue" value={money(o.overdue_pence)} tone="error" onClick={go('/apps/paypilot/invoices?status=overdue')} />
                        <StatCard label="Paid this month" value={money(o.paid_this_month_pence)} onClick={go('/apps/paypilot/payments')} />
                        <StatCard label="Ready to invoice" value={String(o.ready_count)} onClick={can.create ? go('/apps/paypilot/ready') : undefined} />
                    </Box>
                    <Box sx={{display: 'grid', gap: 1.5, gridTemplateColumns: {xs: '1fr', md: 'repeat(3, 1fr)'}, mb: 2.5}}>
                        <ActionCard label="To do" count={todos.reduce((a, t) => a + t.n, 0)} onClick={() => setTodoOpen(true)} />
                        {can.create && <ActionCard label="Ready to invoice" onClick={go('/apps/paypilot/ready')} />}
                        {can.recordPayment && <ActionCard label="Record payment" onClick={go('/apps/paypilot/payments')} />}
                    </Box>
                    <Box sx={{display: 'grid', gap: 2, gridTemplateColumns: {xs: '1fr', md: '1fr 1fr'}}}>
                        <BarCard title="Overview" points={o.invoiced_by_month ?? []} empty="No invoices issued in the last 7 months" />
                        <BarCard title="Recent activity" points={o.paid_by_day ?? []} empty="No payments received in the last 7 days" />
                    </Box>
                    <Typography variant="caption" color="text.secondary" display="block" mt={1}>
                        Overview: invoiced per month. Recent activity: payments received per day.
                    </Typography>

                    <Dialog open={todoOpen} onClose={() => setTodoOpen(false)} fullWidth maxWidth="sm">
                        <DialogTitle sx={{display: 'flex', alignItems: 'center', justifyContent: 'space-between'}}>
                            To do
                            <IconButton size="small" onClick={() => setTodoOpen(false)} aria-label="Close">
                                <IconX size={18} />
                            </IconButton>
                        </DialogTitle>
                        <DialogContent>
                            <Stack gap={1}>
                                {todos.map((t) => (
                                    <Box
                                        key={t.text}
                                        onClick={go(t.href)}
                                        sx={{p: 1.5, border: 1, borderColor: 'divider', borderRadius: 2, cursor: 'pointer', display: 'flex', gap: 1.5, alignItems: 'center', '&:hover': {borderColor: 'primary.main'}}}
                                    >
                                        <Typography variant="h5" sx={{minWidth: 36}} color={t.n ? 'primary.main' : 'text.secondary'}>
                                            {t.n}
                                        </Typography>
                                        <Typography>{t.text}</Typography>
                                    </Box>
                                ))}
                            </Stack>
                        </DialogContent>
                    </Dialog>
                </>
            )}
        </PageShell>
    );
};

export default PaypilotOverview;
