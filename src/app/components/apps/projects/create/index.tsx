import React, { useEffect, useState, useMemo } from "react";
import {
  Box,
  Typography,
  Button,
  Autocomplete,
  TextField,
  Avatar,
} from "@mui/material";
import { ModalField, ModalShell, modalPrimaryBtnSx, modalTextBtnSx } from "@/app/components/apps/surveys/shared/FormModal";
import CustomTextField from "@/app/components/forms/theme-elements/CustomTextField";
import api from "@/utils/axios";
import { useSession } from "next-auth/react";
import { User } from "next-auth";

interface FormData {
  name: string;
  address: string;
  budget: string;
  description?: string;
  code: number;
  // shift_ids: string;
  team_ids: string;
  user_ids?: string;
  company_id: number;
  workzone_ids?: string;
}

// interface Shift {
//   id: number | null;
//   name: string;
// }

interface Team {
  id: number | null;
  name: string;
}

interface AssignedUser {
  id: number;
  name: string;
  user_image?: string | null;
  user_thumb_image?: string | null;
}

interface Geofence {
  id: number;
  name: string;
}

interface CreateProjectProps {
  open: boolean;
  onClose: () => void;
  formData: FormData;
  setFormData: React.Dispatch<React.SetStateAction<FormData>>;
  handleSubmit: (e: React.FormEvent) => void;
  isSaving: boolean;
}

const CreateProject: React.FC<CreateProjectProps> = ({
  open,
  onClose,
  formData,
  setFormData,
  handleSubmit,
  isSaving,
}) => {
  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target as HTMLInputElement;
    const key = name as keyof FormData;

    if (formData[key] === value) return;

    if (key === "budget" && !/^\d*$/.test(value)) return;
    setFormData((prev) => {
      if (prev[key] === value) return prev;
      return { ...prev, [key]: value };
    });
  };

  // const [shift, setShift] = useState<Shift[]>([]);
  const [team, setTeam] = useState<Team[]>([]);
  const [users, setUsers] = useState<AssignedUser[]>([]);
  const [geofence, setGeofence] = useState<Geofence[]>([]);

  const session = useSession();
  const user = session.data?.user as User & { company_id?: number };

  // useEffect(() => {
  //   if (!open || !user?.company_id) return;
  //
  //   const getShifts = async () => {
  //     try {
  //       const res = await api.get(
  //         `get-company-resources?flag=shiftList&company_id=${user.company_id}`
  //       );
  //       if (res.data?.info) setShift(res.data.info);
  //     } catch (err) {
  //       console.error("Failed loading shifts:", err);
  //     }
  //   };
  //
  //   getShifts();
  // }, [open, user?.company_id]);

  useEffect(() => {
    if (!open || !user?.company_id) return;

    const getTeams = async () => {
      try {
        const res = await api.get(
          `get-company-resources?flag=teamList&company_id=${user.company_id}`
        );
        if (res.data?.info) setTeam(res.data.info);
      } catch (err) {
        console.error("Failed loading teams:", err);
      }
    };

    getTeams();
  }, [open, user?.company_id]);

  useEffect(() => {
    if (!open || !user?.company_id) return;

    const getUsers = async () => {
      try {
        const res = await api.get(
          `get-company-resources?flag=usersList&company_id=${user.company_id}`
        );
        if (res.data?.info) {
          const uniqueUsers = Array.from(
            new Map(
              (res.data.info as AssignedUser[])
                .filter((item) => item?.id != null)
                .map((item) => [item.id, item]),
            ).values(),
          );
          setUsers(uniqueUsers);
        }
      } catch (err) {
        console.error("Failed loading users:", err);
      }
    };

    getUsers();
  }, [open, user?.company_id]);

  useEffect(() => {
    if (!open || !user?.company_id) return;

    const getGeofence = async () => {
      try {
        const res = await api.get(
          `work-zone/get?company_id=${user.company_id}`
        );
        if (res.data?.info) {
          const zones = res.data.info.map((z: any) => ({
            id: z.id,
            name: z.name,
          }));
          setGeofence(zones);
        }
      } catch (err) {
        console.error("Failed loading geofences:", err);
      }
    };

    getGeofence();
  }, [open, user?.company_id]);

  // const memoShiftOptions = useMemo(() => shift, [shift]);
  const memoTeamOptions = useMemo(() => team, [team]);
  const memoUserOptions = useMemo(() => users, [users]);
  const memoGeofenceOptions = useMemo(() => geofence, [geofence]);

  // const memoSelectedShifts = useMemo(() => {
  //   const ids = formData.shift_ids?.split(",") ?? [];
  //   return memoShiftOptions.filter((item) => ids.includes(String(item.id)));
  // }, [formData.shift_ids, memoShiftOptions]);

  const memoSelectedTeams = useMemo(() => {
    const ids = formData.team_ids?.split(",") ?? [];
    return memoTeamOptions.filter((item) => ids.includes(String(item.id)));
  }, [formData.team_ids, memoTeamOptions]);

  const memoSelectedUsers = useMemo(() => {
    const ids = formData.user_ids?.split(",") ?? [];
    return memoUserOptions.filter((item) => ids.includes(String(item.id)));
  }, [formData.user_ids, memoUserOptions]);

  const memoSelectedGeofence = useMemo(() => {
    const ids = formData.workzone_ids?.split(",") ?? [];
    return memoGeofenceOptions.filter((item) => ids.includes(String(item.id)));
  }, [formData.workzone_ids, memoGeofenceOptions]);

  // System Administration › Project › Add project, in the client's centred modal: the same fields and save as the old
  // drawer (name, code, budget, description, site address, teams, assigned users, geofences).
  return (
    <ModalShell
      open={open}
      title="Add project"
      onClose={onClose}
      busy={isSaving}
      width={640}
      onSubmit={handleSubmit}
      footer={
        <>
          <Button onClick={onClose} sx={modalTextBtnSx}>
            Close
          </Button>
          <Button type="submit" variant="contained" disabled={isSaving} sx={modalPrimaryBtnSx}>
            {isSaving ? "Saving..." : "Save"}
          </Button>
        </>
      }
    >
      <ModalField label="Name">
        <CustomTextField
          id="name"
          name="name"
          autoFocus
          placeholder="Enter project name..."
          value={formData.name}
          onChange={handleChange}
          inputProps={{ maxLength: 50 }}
          fullWidth
        />
      </ModalField>

      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: "17px" }}>
        <ModalField label="Project code">
          <CustomTextField
            id="code"
            name="code"
            placeholder="Project code..."
            value={formData.code}
            onChange={handleChange}
            fullWidth
          />
        </ModalField>
        <ModalField label="Budget">
          <CustomTextField
            id="budget"
            name="budget"
            placeholder="Enter budget..."
            value={formData.budget}
            onChange={handleChange}
            inputProps={{ inputMode: "numeric", pattern: "[0-9]*" }}
            fullWidth
          />
        </ModalField>
      </Box>

      <ModalField label="Description">
        <TextField
          id="description"
          name="description"
          multiline
          minRows={2}
          placeholder="Enter description..."
          value={formData.description}
          onChange={handleChange}
          fullWidth
        />
      </ModalField>

      <ModalField label="Site address">
        <CustomTextField
          id="address"
          name="address"
          placeholder="Enter address..."
          value={formData.address}
          onChange={handleChange}
          fullWidth
        />
      </ModalField>

      <ModalField label="Teams">
        <Autocomplete
          multiple
          options={memoTeamOptions}
          value={memoSelectedTeams}
          onChange={(e, newValue) => {
            const ids = newValue.map((i) => i.id).filter(Boolean);
            setFormData({ ...formData, team_ids: ids.join(",") });
          }}
          getOptionLabel={(option) => option.name}
          isOptionEqualToValue={(option, value) => option.id === value.id}
          renderOption={(props, option) => (
            <li {...props} key={option.id}>
              {option.name}
            </li>
          )}
          renderInput={(params) => <CustomTextField {...params} placeholder={memoSelectedTeams.length ? "" : "Select teams"} />}
        />
      </ModalField>

      <ModalField label="Assigned users">
        <Autocomplete
          multiple
          options={memoUserOptions}
          value={memoSelectedUsers}
          onChange={(e, newValue) => {
            const ids = newValue.map((i) => i.id).filter(Boolean);
            setFormData({ ...formData, user_ids: ids.join(",") });
          }}
          getOptionLabel={(option) => option.name}
          getOptionKey={(option) => option.id}
          isOptionEqualToValue={(option, value) => option.id === value.id}
          renderOption={(props, option) => {
            const { key, ...optionProps } = props as typeof props & { key?: React.Key };
            return (
              <Box component="li" key={option.id ?? key} {...optionProps} sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
                <Avatar
                  src={option.user_thumb_image || option.user_image || "/images/users/user.png"}
                  alt={option.name}
                  sx={{ width: 28, height: 28, fontSize: "12px" }}
                >
                  {option.name?.[0]?.toUpperCase()}
                </Avatar>
                <Typography component="span" variant="body2">
                  {option.name}
                </Typography>
              </Box>
            );
          }}
          renderInput={(params) => <CustomTextField {...params} placeholder={memoSelectedUsers.length ? "" : "Select assigned users"} />}
        />
      </ModalField>

      <ModalField label="Geofences">
        <Autocomplete
          multiple
          options={memoGeofenceOptions}
          value={memoSelectedGeofence}
          onChange={(e, newValue) => {
            const ids = newValue.map((i) => i.id).filter(Boolean);
            setFormData({ ...formData, workzone_ids: ids.join(",") });
          }}
          getOptionLabel={(option) => option.name}
          renderOption={(props, option) => (
            <li {...props} key={option.id}>
              {option.name}
            </li>
          )}
          isOptionEqualToValue={(option, value) => option.id === value.id}
          renderInput={(params) => <CustomTextField {...params} placeholder={memoSelectedGeofence.length ? "" : "Select geofences"} />}
        />
      </ModalField>
    </ModalShell>
  );
};

export default CreateProject;
