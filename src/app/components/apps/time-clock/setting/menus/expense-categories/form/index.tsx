"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Box, Button, CircularProgress, Slider, TextField, Typography } from "@mui/material";
import { IconPhotoPlus } from "@tabler/icons-react";
import { useDropzone } from "react-dropzone";
import toast from "react-hot-toast";
import Cropper from "react-easy-crop";
import { useTranslation } from "react-i18next";
import api from "@/utils/axios";
import IOSSwitch from "@/app/components/common/IOSSwitch";
import { ModalField, ModalShell, modalPrimaryBtnSx, modalTextBtnSx } from "@/app/components/apps/surveys/shared/FormModal";

// Add / edit an expense category in the client's centred modal: Name, the Vehicle category switch and the image
// (pick or drop, then crop square). Same APIs as the old drawers: expense-categories/get?category_id= to load,
// expense-categories/create (POST) and expense-categories/update (PUT), multipart with the cropped image.

type Props = {
  open: boolean;
  /** null: add a new category */
  categoryId: number | null;
  companyId?: number | string | null;
  onClose: () => void;
  onSaved: () => void;
};

const createImage = (url: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.onload = () => resolve(image);
    image.onerror = (error) => reject(error);
    image.src = url;
  });

const getCroppedImg = async (imageSrc: string, pixelCrop: any): Promise<File> => {
  const image = await createImage(imageSrc);
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  canvas.width = pixelCrop.width;
  canvas.height = pixelCrop.height;
  ctx?.drawImage(image, pixelCrop.x, pixelCrop.y, pixelCrop.width, pixelCrop.height, 0, 0, pixelCrop.width, pixelCrop.height);
  return new Promise((resolve) => {
    canvas.toBlob((blob) => {
      if (!blob) return;
      resolve(new File([blob], "cropped.png", { type: "image/png" }));
    }, "image/png");
  });
};

const ExpenseCategoryForm: React.FC<Props> = ({ open, categoryId, companyId, onClose, onSaved }) => {
  const { t } = useTranslation();
  const isEdit = !!categoryId;

  const [name, setName] = useState("");
  const [isVehicle, setIsVehicle] = useState(false);
  const [image, setImage] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [rowCompanyId, setRowCompanyId] = useState<number | string | null | undefined>(companyId);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  // crop step
  const [cropSrc, setCropSrc] = useState<string | null>(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<any>(null);

  // Fresh form on open; when editing, load the category.
  useEffect(() => {
    if (!open) return;
    setName("");
    setIsVehicle(false);
    setImage(null);
    setPreview(null);
    setRowCompanyId(companyId);
    if (!categoryId) return;

    setLoading(true);
    api
      .get(`expense-categories/get?category_id=${categoryId}`)
      .then((res) => {
        const c = res.data?.info?.[0];
        if (!c) {
          toast.error(t("Category not found"));
          return;
        }
        setName(c.name || "");
        setIsVehicle(!!c.is_vehicle_category);
        setPreview(c.image_url || null);
        setRowCompanyId(c.company_id || companyId);
      })
      .catch((err) => {
        console.error("Failed to fetch expense category", err);
        toast.error(err?.response?.data?.message || t("Failed to load category"));
      })
      .finally(() => setLoading(false));
  }, [open, categoryId]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: { "image/jpeg": [".jpeg", ".jpg"], "image/png": [".png"] },
    multiple: false,
    onDrop: (files) => {
      const file = files[0];
      if (!file) return;
      setCrop({ x: 0, y: 0 });
      setZoom(1);
      setCropSrc(URL.createObjectURL(file));
    },
    onDropRejected: () => toast.error(t("Please upload a valid image file")),
  });

  const onCropComplete = useCallback((_: any, pixels: any) => setCroppedAreaPixels(pixels), []);

  const saveCrop = async () => {
    if (!cropSrc || !croppedAreaPixels) return;
    const file = await getCroppedImg(cropSrc, croppedAreaPixels);
    setImage(file);
    setPreview(URL.createObjectURL(file));
    setCropSrc(null);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error(t("Please enter a name"));
      return;
    }
    setSaving(true);
    try {
      const payload = new FormData();
      if (isEdit) payload.append("id", String(categoryId));
      payload.append("name", name);
      payload.append("company_id", String(rowCompanyId ?? ""));
      payload.append("is_vehicle_category", String(isVehicle));
      if (image) payload.append("image", image);

      const config = { headers: { "Content-Type": "multipart/form-data" } };
      const res = isEdit
        ? await api.put("expense-categories/update", payload, config)
        : await api.post("expense-categories/create", payload, config);
      if (res.data?.IsSuccess) {
        toast.success(res.data.message);
        onSaved();
        onClose();
      } else if (res.data?.message) {
        toast.error(res.data.message);
      }
    } catch (error) {
      // the API interceptor shows the error
      console.error("Failed to save expense category", error);
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <ModalShell
        open={open}
        title={isEdit ? t("Edit expense category") : t("Add expense category")}
        onClose={onClose}
        onSubmit={submit}
        busy={saving}
        width={500}
        footer={
          <>
            <Button onClick={onClose} disabled={saving} sx={modalTextBtnSx}>
              {t("Close")}
            </Button>
            <Button type="submit" variant="contained" disabled={saving || loading || !name.trim()} sx={modalPrimaryBtnSx}>
              {saving ? t("Saving...") : t("Save")}
            </Button>
          </>
        }
      >
        {loading ? (
          <Box sx={{ display: "flex", justifyContent: "center", py: 4 }}>
            <CircularProgress size={26} />
          </Box>
        ) : (
          <>
            <ModalField label={t("Name")}>
              <TextField fullWidth autoFocus placeholder={t("e.g. Fuel")} value={name} onChange={(e) => setName(e.target.value)} />
            </ModalField>

            {/* Vehicle category: a switch row, as the settings cards */}
            <Box
              component="label"
              sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "16px", p: "12px 14px", border: "1px solid #e0e3e6", borderRadius: "9px", bgcolor: "#fff", cursor: "pointer" }}
            >
              <Box sx={{ minWidth: 0 }}>
                <Typography sx={{ fontSize: ".9rem", fontWeight: 500, color: "#11142d", lineHeight: 1.5 }}>{t("Vehicle category")}</Typography>
                <Typography sx={{ fontSize: ".8rem", color: "#777e89", lineHeight: 1.5 }}>
                  {t("Asks for the car registration and shows these expenses in Vehicles > Expenses")}
                </Typography>
              </Box>
              <IOSSwitch checked={isVehicle} onChange={(e) => setIsVehicle(e.target.checked)} />
            </Box>

            <ModalField label={t("Image")} hint={t("JPG or PNG, cropped square")}>
              <Box
                {...getRootProps()}
                sx={{
                  display: "flex",
                  alignItems: "center",
                  gap: "14px",
                  p: "12px",
                  border: "1px dashed #bac7da",
                  borderRadius: "9px",
                  bgcolor: isDragActive ? "primary.light" : "#fff",
                  cursor: "pointer",
                  "&:hover": { bgcolor: "primary.light" },
                }}
              >
                <input {...getInputProps()} />
                <Box
                  sx={{
                    width: 64,
                    height: 64,
                    flexShrink: 0,
                    borderRadius: "8px",
                    overflow: "hidden",
                    bgcolor: "#f3f5f6",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "#a2a5aa",
                  }}
                >
                  {preview ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={preview} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                  ) : (
                    <IconPhotoPlus size={24} />
                  )}
                </Box>
                <Box sx={{ minWidth: 0 }}>
                  <Typography sx={{ fontSize: ".875rem", fontWeight: 500, color: "primary.main" }}>
                    {preview ? t("Change image") : t("Upload image")}
                  </Typography>
                  <Typography sx={{ fontSize: ".78rem", color: "#777e89" }}>{t("Click or drag an image here")}</Typography>
                </Box>
              </Box>
            </ModalField>
          </>
        )}
      </ModalShell>

      {/* Crop the picked image (square) */}
      <ModalShell
        open={!!cropSrc}
        title={t("Crop image")}
        onClose={() => setCropSrc(null)}
        width={560}
        footer={
          <>
            <Button onClick={() => setCropSrc(null)} sx={modalTextBtnSx}>
              {t("Cancel")}
            </Button>
            <Button variant="contained" onClick={saveCrop} sx={modalPrimaryBtnSx}>
              {t("Crop & Save")}
            </Button>
          </>
        }
      >
        <Box sx={{ position: "relative", width: "100%", height: 360, borderRadius: "9px", overflow: "hidden", bgcolor: "#11142d" }}>
          {cropSrc && (
            <Cropper
              image={cropSrc}
              crop={crop}
              zoom={zoom}
              aspect={1}
              cropShape="rect"
              showGrid
              objectFit="cover"
              restrictPosition
              minZoom={1}
              maxZoom={3}
              onCropChange={setCrop}
              onZoomChange={setZoom}
              onCropComplete={onCropComplete}
            />
          )}
        </Box>
        <ModalField label={t("Zoom")}>
          <Slider value={zoom} min={1} max={3} step={0.1} onChange={(_, v) => setZoom(v as number)} sx={{ mx: "6px", width: "auto" }} />
        </ModalField>
      </ModalShell>
    </>
  );
};

export default ExpenseCategoryForm;
