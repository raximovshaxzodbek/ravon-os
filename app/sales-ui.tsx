"use client";
import { useEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
export type Access = {
  business_id: string;
  role: "admin" | "employee";
  can_create: boolean;
  can_edit: boolean;
  can_delete: boolean;
  can_catalog: boolean;
};
export type Person = {
  id: string;
  business_id: string;
  manager_id: string;
  name: string;
  phone: string;
  email: string;
  birth_date: string | null;
  city: string;
  address: string;
  telegram: string;
  interest: string;
  travelers: number;
  desired_date: string | null;
  budget: number | null;
  currency: string;
  notes: string;
  stage: string;
};
export const money = (value: number, currency: string) =>
  new Intl.NumberFormat("uz-UZ", { maximumFractionDigits: 2 }).format(value) +
  " " +
  currency;
export const stages: Record<string, string> = {
  new: "Yangi",
  contact: "Aloqada",
  offer: "Taklif berildi",
  won: "Sotildi",
  lost: "Yopildi",
};
export function Modal({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      className="sheet"
      aria-label={title}
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <div className="heading">
        <h2>{title}</h2>
        <button
          type="button"
          className="quiet"
          onClick={close}
          aria-label="Yopish"
        >
          <X size={18} />
        </button>
      </div>
      {children}
    </dialog>
  );
}
export function Field({
  name,
  label,
  value,
  type = "text",
  required = false,
  min,
  max,
  step,
}: {
  name: string;
  label: string;
  value?: string | number | null;
  type?: string;
  required?: boolean;
  min?: number;
  max?: number | string;
  step?: string;
}) {
  return (
    <label>
      {label}
      <input
        name={name}
        type={type}
        defaultValue={value ?? ""}
        required={required}
        min={min}
        max={max}
        step={step}
      />
    </label>
  );
}
export function message(err: unknown) {
  const detail = err as { code?: string; message?: string };
  if (detail.code === "23505") return "Bu telefon raqami allaqachon ro‘yxatda.";
  if (detail.code === "42501") return "Bu amal uchun ruxsat yetarli emas.";
  return detail.message || "Amal bajarilmadi. Qayta urinib ko‘ring.";
}
