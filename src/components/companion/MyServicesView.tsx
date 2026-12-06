"use client";

import React, { useMemo, useState } from "react";
import {
  Plus,
  Search,
  Edit3,
  Trash2,
  X,
  ShieldCheck,
  AlertTriangle,
  ArrowLeft,
  ChevronRight,
} from "lucide-react";
import {
  formatCategoryLabel,
  resolveRecordProvenance,
  SERVICE_CATEGORIES,
} from "./types";

interface MyServicesViewProps {
  serviceRecords: any[];
  onSaveService: (payload: {
    id?: string;
    category: string;
    title: string;
    serviceDate: string;
    providerOrBrand?: string;
    description: string;
    customerNotes?: string;
    warrantyTerms?: string;
    warrantyExpiresAt?: string;
  }) => Promise<boolean>;
  onDeleteService: (id: string) => Promise<void>;
  onReportIssue: (record: any) => void;
  modalOpen: boolean;
  setModalOpen: (open: boolean) => void;
  editingRecord: any | null;
  setEditingRecord: (rec: any | null) => void;
}

const FILTER_TABS = [
  { key: "ALL", label: "All services" },
  { key: "AC_APPLIANCE", label: "AC & appliances" },
  { key: "HOME_CLEANING", label: "Cleaning" },
  { key: "REPAIR_MAINTENANCE", label: "Repairs" },
  { key: "SALON_OTHER", label: "Salon & other" },
];

export function MyServicesView({
  serviceRecords,
  onSaveService,
  onDeleteService,
  onReportIssue,
  modalOpen,
  setModalOpen,
  editingRecord,
  setEditingRecord,
}: MyServicesViewProps) {
  const [filter, setFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [detailRecord, setDetailRecord] = useState<any | null>(null);

  // Bottom sheet form state
  const [category, setCategory] = useState(editingRecord?.category ?? "AC_APPLIANCE");
  const [title, setTitle] = useState(editingRecord?.title ?? "");
  const [serviceDate, setServiceDate] = useState(
    editingRecord?.serviceDate
      ? String(editingRecord.serviceDate).slice(0, 10)
      : new Date().toISOString().slice(0, 10)
  );
  const [providerOrBrand, setProviderOrBrand] = useState(
    editingRecord?.providerOrBrand ?? ""
  );
  const [description, setDescription] = useState(editingRecord?.description ?? "");
  const [customerNotes, setCustomerNotes] = useState(
    editingRecord?.customerNotes ?? ""
  );
  const [warrantyTerms, setWarrantyTerms] = useState(
    editingRecord?.warrantyTerms ?? ""
  );
  const [warrantyExpiresAt, setWarrantyExpiresAt] = useState(
    editingRecord?.warrantyExpiresAt
      ? String(editingRecord.warrantyExpiresAt).slice(0, 10)
      : ""
  );
  const [receiptUrl, setReceiptUrl] = useState("");
  const [saving, setSaving] = useState(false);

  React.useEffect(() => {
    if (editingRecord) {
      setCategory(editingRecord.category ?? "AC_APPLIANCE");
      setTitle(editingRecord.title ?? "");
      setServiceDate(String(editingRecord.serviceDate).slice(0, 10));
      setProviderOrBrand(editingRecord.providerOrBrand ?? "");
      setDescription(editingRecord.description ?? "");
      setCustomerNotes(editingRecord.customerNotes ?? "");
      setWarrantyTerms(editingRecord.warrantyTerms ?? "");
      setWarrantyExpiresAt(
        editingRecord.warrantyExpiresAt
          ? String(editingRecord.warrantyExpiresAt).slice(0, 10)
          : ""
      );
      setReceiptUrl("");
    } else {
      setCategory("AC_APPLIANCE");
      setTitle("");
      setServiceDate(new Date().toISOString().slice(0, 10));
      setProviderOrBrand("");
      setDescription("");
      setCustomerNotes("");
      setWarrantyTerms("");
      setWarrantyExpiresAt("");
      setReceiptUrl("");
    }
  }, [editingRecord, modalOpen]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return serviceRecords.filter((rec) => {
      if (filter === "SALON_OTHER") {
        if (
          rec.category !== "SALON_SPA" &&
          rec.category !== "MULTI_CATEGORY" &&
          rec.category !== "OTHER_OR_UNSPECIFIED"
        ) {
          return false;
        }
      } else if (filter !== "ALL" && rec.category !== filter) {
        return false;
      }
      if (!q) return true;
      return (
        String(rec.title).toLowerCase().includes(q) ||
        String(rec.description).toLowerCase().includes(q) ||
        String(rec.providerOrBrand ?? "").toLowerCase().includes(q)
      );
    });
  }, [serviceRecords, filter, search]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      const combinedNotes = [
        customerNotes.trim(),
        receiptUrl.trim() ? `Receipt URL: ${receiptUrl.trim()}` : "",
      ]
        .filter(Boolean)
        .join("\n");

      const ok = await onSaveService({
        id: editingRecord?.id,
        category,
        title: title.trim(),
        serviceDate,
        providerOrBrand: providerOrBrand.trim() || undefined,
        description: description.trim(),
        customerNotes: combinedNotes || undefined,
        warrantyTerms: warrantyTerms.trim() || undefined,
        warrantyExpiresAt: warrantyExpiresAt || undefined,
      });
      if (ok) {
        setModalOpen(false);
        setEditingRecord(null);
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h1 className="text-lg font-bold tracking-tight text-slate-900">
            My Services
          </h1>
          <p className="text-[11px] text-slate-500">
            {serviceRecords.length} saved household{" "}
            {serviceRecords.length === 1 ? "record" : "records"}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingRecord(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl text-xs font-semibold bg-neutral-950 text-white hover:bg-neutral-800 shrink-0 min-h-[40px]"
        >
          <Plus className="w-4 h-4" />
          Add Service
        </button>
      </div>

      {/* Search Bar */}
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search appliance, title, notes..."
          className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-purple-600"
        />
      </div>

      {/* Horizontal Scrollable Category Filters */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-4 px-4 pb-0.5">
        {FILTER_TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setFilter(t.key)}
            className={`px-3.5 py-2 rounded-full text-xs font-semibold border whitespace-nowrap shrink-0 transition-colors min-h-[36px] ${
              filter === t.key
                ? "bg-neutral-950 text-white border-neutral-950"
                : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Vertically Stacked Service Cards */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 text-center space-y-3">
          <div className="text-sm font-semibold text-slate-900">
            No matching service records
          </div>
          <p className="text-xs text-slate-500">
            {serviceRecords.length === 0
              ? "Add your first AC, appliance, cleaning, or repair visit to start tracking warranties."
              : "Try clearing your search or switching category filters."}
          </p>
          {serviceRecords.length === 0 && (
            <button
              type="button"
              onClick={() => {
                setEditingRecord(null);
                setModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl text-xs font-semibold bg-neutral-950 text-white"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Your First Service
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((rec) => (
            <article
              key={rec.id}
              className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs space-y-3"
            >
              <button
                type="button"
                onClick={() => setDetailRecord(rec)}
                className="w-full text-left space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-purple-700">
                    {formatCategoryLabel(rec.category)}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${
                      resolveRecordProvenance(rec) === "DEMO_DATA"
                        ? "bg-amber-100 text-amber-900"
                        : "bg-emerald-100 text-emerald-800"
                    }`}
                  >
                    {resolveRecordProvenance(rec)}
                  </span>
                </div>

                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="text-sm font-bold text-slate-900 leading-snug">
                      {rec.title}
                    </h2>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      {String(rec.serviceDate).slice(0, 10)}
                      {rec.providerOrBrand ? ` • ${rec.providerOrBrand}` : ""}
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                </div>

                <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                  {rec.description}
                </p>

                {rec.warrantyExpiresAt && (
                  <div className="inline-flex items-center gap-1.5 text-[11px] font-medium text-amber-900 bg-amber-50 px-2.5 py-1 rounded-xl border border-amber-200">
                    <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                    Warranty until {String(rec.warrantyExpiresAt).slice(0, 10)}
                  </div>
                )}
              </button>

              <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-slate-100 text-xs">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingRecord(rec);
                      setModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1 py-1 font-semibold text-purple-700"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => onReportIssue(rec)}
                    className="inline-flex items-center gap-1 py-1 font-semibold text-amber-700"
                  >
                    <AlertTriangle className="w-3.5 h-3.5" />
                    Report issue
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => void onDeleteService(rec.id)}
                  aria-label={`Delete ${rec.title}`}
                  className="p-1.5 rounded-lg text-red-600 hover:bg-red-50"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Full-Screen Mobile Service Detail View */}
      {detailRecord && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Service Record Details"
          className="absolute inset-0 z-40 bg-slate-50 flex flex-col"
        >
          <div className="shrink-0 bg-white border-b border-slate-200 px-3 h-14 flex items-center justify-between gap-2 pt-[env(safe-area-inset-top)]">
            <button
              type="button"
              onClick={() => setDetailRecord(null)}
              aria-label="Back to My Services"
              className="inline-flex items-center gap-1.5 px-2 py-1.5 rounded-xl text-xs font-semibold text-slate-800 hover:bg-slate-100 min-h-[38px]"
            >
              <ArrowLeft className="w-4 h-4" />
              Back
            </button>
            <span className="text-xs font-bold text-slate-900 truncate">
              Service Details
            </span>
            <button
              type="button"
              onClick={() => {
                const target = detailRecord;
                setDetailRecord(null);
                setEditingRecord(target);
                setModalOpen(true);
              }}
              className="px-2.5 py-1.5 rounded-xl text-xs font-semibold text-purple-700 hover:bg-purple-50 min-h-[38px]"
            >
              Edit
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            <div className="bg-white rounded-3xl border border-slate-200 p-5 space-y-3 shadow-2xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-purple-700">
                  {formatCategoryLabel(detailRecord.category)}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    resolveRecordProvenance(detailRecord) === "DEMO_DATA"
                      ? "bg-amber-100 text-amber-900"
                      : "bg-emerald-100 text-emerald-800"
                  }`}
                >
                  {resolveRecordProvenance(detailRecord)}
                </span>
              </div>
              <h2 className="text-lg font-bold text-slate-900">
                {detailRecord.title}
              </h2>
              <div className="text-xs text-slate-500">
                Serviced on {String(detailRecord.serviceDate).slice(0, 10)}
                {detailRecord.providerOrBrand
                  ? ` • ${detailRecord.providerOrBrand}`
                  : ""}
              </div>
            </div>

            <div className="bg-white rounded-3xl border border-slate-200 p-5 space-y-3 text-xs shadow-2xs">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Work Completed
                </div>
                <p className="text-slate-800 whitespace-pre-wrap mt-1 leading-relaxed">
                  {detailRecord.description}
                </p>
              </div>

              {detailRecord.customerNotes && (
                <div className="pt-3 border-t border-slate-100">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Personal Notes
                  </div>
                  <p className="text-slate-800 whitespace-pre-wrap mt-1 leading-relaxed">
                    {detailRecord.customerNotes}
                  </p>
                </div>
              )}

              {(detailRecord.warrantyTerms || detailRecord.warrantyExpiresAt) && (
                <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-950 space-y-1">
                  <div className="font-bold flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4" />
                    Saved Warranty Note
                  </div>
                  {detailRecord.warrantyTerms && (
                    <p>{detailRecord.warrantyTerms}</p>
                  )}
                  {detailRecord.warrantyExpiresAt && (
                    <p className="text-[11px]">
                      Expiry note: {String(detailRecord.warrantyExpiresAt).slice(0, 10)} (actual coverage depends on provider agreement).
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="shrink-0 bg-white border-t border-slate-200 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] flex gap-2.5">
            <button
              type="button"
              onClick={() => {
                const target = detailRecord;
                setDetailRecord(null);
                onReportIssue(target);
              }}
              className="flex-1 inline-flex items-center justify-center gap-1.5 py-3 rounded-2xl border border-amber-300 bg-amber-50 text-amber-900 text-xs font-semibold"
            >
              <AlertTriangle className="w-4 h-4" />
              Report Issue
            </button>
            <button
              type="button"
              onClick={async () => {
                const id = detailRecord.id;
                setDetailRecord(null);
                await onDeleteService(id);
              }}
              className="px-4 py-3 rounded-2xl border border-red-200 bg-red-50 text-red-700 text-xs font-semibold"
            >
              Delete
            </button>
          </div>
        </div>
      )}

      {/* Add / Edit Service Bottom Sheet */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={editingRecord ? "Edit Service Record" : "Add Service Record"}
          className="absolute inset-0 z-50 bg-slate-950/45 backdrop-blur-xs flex items-end justify-center"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setModalOpen(false);
              setEditingRecord(null);
            }
          }}
        >
          <form
            onSubmit={handleSubmit}
            className="bg-white w-full rounded-t-3xl border-t border-slate-200 shadow-2xl flex flex-col max-h-[88%]"
          >
            <div className="shrink-0 px-5 pt-3 pb-3 border-b border-slate-100">
              <div className="w-10 h-1 rounded-full bg-slate-300 mx-auto mb-3" />
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    {editingRecord ? "Edit Service Record" : "Add Service Record"}
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Saved as CUSTOMER_ENTERED household memory.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setModalOpen(false);
                    setEditingRecord(null);
                  }}
                  aria-label="Close service form"
                  className="p-2 -mr-1 rounded-full text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3.5">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Category *
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-2xl bg-white"
                  >
                    {SERVICE_CATEGORIES.map((c) => (
                      <option key={c.value} value={c.value}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Service Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={serviceDate}
                    onChange={(e) => setServiceDate(e.target.value)}
                    className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-2xl bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Service Title *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Split AC Foam-Jet Service"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-2xl"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Appliance, Brand, or Provider (optional)
                </label>
                <input
                  type="text"
                  value={providerOrBrand}
                  onChange={(e) => setProviderOrBrand(e.target.value)}
                  placeholder="e.g., Daikin Split AC"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-2xl"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  What Was Completed *
                </label>
                <textarea
                  required
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Indoor coil wash, drain flush, pressure test..."
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-2xl"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Warranty Note
                  </label>
                  <input
                    type="text"
                    value={warrantyTerms}
                    onChange={(e) => setWarrantyTerms(e.target.value)}
                    placeholder="30-day callback"
                    className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-2xl"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Warranty Expiry
                  </label>
                  <input
                    type="date"
                    value={warrantyExpiresAt}
                    onChange={(e) => setWarrantyExpiresAt(e.target.value)}
                    className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-2xl bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Personal Notes (optional)
                </label>
                <input
                  type="text"
                  value={customerNotes}
                  onChange={(e) => setCustomerNotes(e.target.value)}
                  placeholder="Technician observations, filter location..."
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-2xl"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Reference / Receipt URL (optional)
                </label>
                <input
                  type="url"
                  value={receiptUrl}
                  onChange={(e) => setReceiptUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-2xl"
                />
              </div>
            </div>

            <div className="shrink-0 px-5 py-3.5 pb-[max(1rem,env(safe-area-inset-bottom))] border-t border-slate-100 bg-white flex gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setModalOpen(false);
                  setEditingRecord(null);
                }}
                className="flex-1 py-3 rounded-2xl text-xs font-semibold border border-slate-300 text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="flex-[2] py-3 rounded-2xl text-xs font-semibold bg-neutral-950 text-white disabled:opacity-50"
              >
                {saving
                  ? "Saving..."
                  : editingRecord
                    ? "Save Changes"
                    : "Save Service Record"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
