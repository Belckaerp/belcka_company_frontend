'use client';
import React, {useEffect, useState} from 'react';
import {Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Stack, Typography} from '@mui/material';
import {DriverChoice, DriverOption, typedDriverName, Vehicle} from '../lib/types';
import {DriverName, DriverPicker, RegPlate} from '.';
import {busyExcept} from '../hooks/useVehicleEditor';

interface AssignDriverDialogProps {
    vehicle: Vehicle | null;
    drivers: DriverOption[];
    busyDriverIds: Map<number, string>;
    onClose: () => void;
    // null removes the driver
    onSave: (vehicle: Vehicle, driver: DriverChoice | null) => Promise<void>;
}

// An employee from the list, or a name typed for a driver without an account.
const AssignDriverDialog: React.FC<AssignDriverDialogProps> = ({vehicle, drivers, busyDriverIds, onClose, onSave}) => {
    const [driverId, setDriverId] = useState<number | null>(null);
    // a driver without an account, by name
    const [name, setName] = useState('');
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        setDriverId(vehicle?.driver_id ?? null);
        setName(vehicle ? typedDriverName(vehicle) : '');
    }, [vehicle]);

    if (!vehicle) return null;

    const employee = drivers.find((d) => d.id === driverId) ?? null;
    const typed = driverId ? '' : name.trim();
    const currentTyped = typedDriverName(vehicle);
    const hasDriver = !!(vehicle.driver_id || vehicle.driver_name);
    const chosen = !!employee || !!typed;
    const unchanged = driverId === vehicle.driver_id && typed === currentTyped;
    // A private car always belongs to an employee, so its owner can only be changed, not removed or typed.
    const isPrivate = vehicle.type === 'private';
    const canRemove = hasDriver && !isPrivate;
    // a company vehicle in service has no driver
    const inService = vehicle.status === 'in_service' && !isPrivate;

    const save = async (driver: DriverChoice | null) => {
        setSaving(true);
        try {
            await onSave(vehicle, driver);
        } finally {
            setSaving(false);
        }
    };

    return (
        <Dialog open onClose={onClose} fullWidth maxWidth="xs">
            <DialogTitle>
                <Stack direction="row" spacing={1} alignItems="center">
                    <span>{hasDriver ? 'Change driver' : 'Assign driver'}</span>
                    <RegPlate registration={vehicle.registration} />
                </Stack>
            </DialogTitle>
            <DialogContent>
                <Stack spacing={2}>
                    {vehicle.driver_name && (
                        <Box>
                            <Typography variant="caption" color="textSecondary">
                                Current driver
                            </Typography>
                            <DriverName name={vehicle.driver_name} image={vehicle.driver_image} />
                            {currentTyped && (
                                <Typography variant="caption" color="textSecondary" display="block">
                                    Not an employee: no account or driver app
                                </Typography>
                            )}
                        </Box>
                    )}
                    <Box>
                        <Typography mb={0.5}>New driver</Typography>
                        <DriverPicker
                            drivers={drivers}
                            value={driverId}
                            onChange={(d) => {
                                setDriverId(d?.id ?? null);
                                setName('');
                            }}
                            name={name}
                            // a private car's owner is always an employee
                            onName={
                                isPrivate
                                    ? undefined
                                    : (typedName) => {
                                          setDriverId(null);
                                          setName(typedName);
                                      }
                            }
                            busyDriverIds={busyExcept(busyDriverIds, vehicle.registration)}
                            disabled={inService}
                        />
                        {!isPrivate && !inService && (
                            <Typography variant="caption" color="textSecondary" display="block" mt={0.5}>
                                Pick an employee, or type the name of someone without an account.
                            </Typography>
                        )}
                    </Box>

                    {typed && !unchanged && (
                        <Alert severity="info">
                            {typed} has no account, so they won&apos;t use the driver app: no daily checks, start list
                            or notifications. Fuel and costs are still recorded on the vehicle.
                        </Alert>
                    )}

                    {vehicle.status === 'inactive' && !unchanged && chosen && (
                        <Alert severity="info">The vehicle is inactive. Assigning a driver sets it to Active.</Alert>
                    )}

                    {inService && (
                        <Alert severity="info">
                            This vehicle is in service, so it has no driver. Set it to Active to assign one.
                        </Alert>
                    )}

                    {isPrivate && (
                        <Typography variant="caption" color="textSecondary">
                            A private car always needs the employee who owns it. You can change the owner, but not
                            remove it or type a name.
                        </Typography>
                    )}
                </Stack>
            </DialogContent>
            <DialogActions>
                {canRemove && (
                    <Button color="error" disabled={saving} onClick={() => save(null)} sx={{mr: 'auto'}}>
                        Remove driver
                    </Button>
                )}
                <Button onClick={onClose} variant="outlined" color="primary">
                    Cancel
                </Button>
                <Button
                    onClick={() => save(employee ? {id: employee.id, name: employee.name} : {id: null, name: typed})}
                    variant="contained"
                    disabled={unchanged || !chosen || saving}
                >
                    {saving ? 'Saving...' : 'Save'}
                </Button>
            </DialogActions>
        </Dialog>
    );
};

export default AssignDriverDialog;
