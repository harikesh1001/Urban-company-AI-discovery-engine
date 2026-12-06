"use client";

import React, { useMemo, useState } from "react";
import {
  Plus,
  Search,
  Edit3,
  Trash2,
  Eye,
  X,
  ShieldCheck,
  AlertTriangle,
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

  // Modal form state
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
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
            My Services — Service Memory
          </h1>
          <p className="text-xs sm:text-sm text-slate-600">
            Verified household log of completed home services, appliances, and saved warranty terms.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingRecord(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold bg-neutral-950 text-white hover:bg-neutral-800 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Add Service Record
        </button>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {FILTER_TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setFilter(t.key)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                filter === t.key
                  ? "bg-neutral-950 text-white border-neutral-950"
                  : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search appliance, title, notes..."
            className="w-full pl-8 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-600"
          />
        </div>
      </div>

      {/* Service Cards */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-3">
          <div className="text-sm font-semibold text-slate-900">
            No matching service records found
          </div>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            {serviceRecords.length === 0
              ? "Add your first AC, appliance, cleaning, or repair visit to start tracking warranties and care reminders."
              : "Try clearing your search or switching category filters."}
          </p>
          {serviceRecords.length === 0 && (
            <button
              type="button"
              onClick={() => {
                setEditingRecord(null);
                setModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-neutral-950 text-white"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Your First Service
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((rec) => (
            <article
              key={rec.id}
              className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs flex flex-col justify-between gap-3"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-purple-700">
                    {formatCategoryLabel(rec.category)}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                      resolveRecordProvenance(rec) === "DEMO_DATA"
                        ? "bg-amber-100 text-amber-900"
                        : "bg-emerald-100 text-emerald-800"
                    }`}
                  >
                    {resolveRecordProvenance(rec)}
                  </span>
                </div>

                <div>
                  <h2 className="text-sm font-bold text-slate-900">{rec.title}</h2>
                  <div className="text-xs text-slate-500 mt-0.5">
                    Serviced: {String(rec.serviceDate).slice(0, 10)}
                    {rec.providerOrBrand ? ` • ${rec.providerOrBrand}` : ""}
                  </div>
                </div>

                <p className="text-xs text-slate-700 line-clamp-2">
                  {rec.description}
                </p>

                {rec.warrantyExpiresAt && (
                  <div className="inline-flex items-center gap-1.5 text-[11px] font-medium text-amber-900 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Warranty note until {String(rec.warrantyExpiresAt).slice(0, 10)}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100 text-xs">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setDetailRecord(rec)}
                    className="inline-flex items-center gap-1 font-semibold text-slate-700 hover:text-slate-950"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    View details
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingRecord(rec);
                      setModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1 font-semibold text-purple-700 hover:text-purple-900"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    Edit
                  </button>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onReportIssue(rec)}
                    className="inline-flex items-center gap-1 font-semibold text-amber-700 hover:text-amber-900"
                  >
                    <AlertTriangle className="w-3.5 h-3.5" />
                    Report issue
                  </button>
                  <button
                    type="button"
                    onClick={() => void onDeleteService(rec.id)}
                    aria-label={`Delete ${rec.title}`}
                    className="inline-flex items-center gap-1 font-semibold text-red-600 hover:text-red-800"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* View Details Drawer/Modal */}
      {detailRecord && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Service Record Details"
          className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div className="bg-white w-full sm:max-w-lg rounded-t-2xl sm:rounded-2xl border border-slate-200 shadow-xl p-5 sm:p-6 space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[11px] font-semibold text-purple-700">
                  {formatCategoryLabel(detailRecord.category)} •{" "}
                  {resolveRecordProvenance(detailRecord)}
                </span>
                <h2 className="text-base font-bold text-slate-900 mt-0.5">
                  {detailRecord.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setDetailRecord(null)}
                aria-label="Close service details"
                className="p-1 text-slate-500 hover:text-slate-900"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <dl className="space-y-2.5 text-xs">
              <div>
                <dt className="font-semibold text-slate-500">Service Date</dt>
                <dd className="text-slate-900">
                  {String(detailRecord.serviceDate).slice(0, 10)}
                </dd>
              </div>
              {detailRecord.providerOrBrand && (
                <div>
                  <dt className="font-semibold text-slate-500">
                    Appliance / Brand / Provider
                  </dt>
                  <dd className="text-slate-900">{detailRecord.providerOrBrand}</dd>
                </div>
              )}
              <div>
                <dt className="font-semibold text-slate-500">Work Completed</dt>
                <dd className="text-slate-800 whitespace-pre-wrap">
                  {detailRecord.description}
                </dd>
              </div>
              {detailRecord.customerNotes && (
                <div>
                  <dt className="font-semibold text-slate-500">Personal Notes</dt>
                  <dd className="text-slate-800 whitespace-pre-wrap">
                    {detailRecord.customerNotes}
                  </dd>
                </div>
              )}
              {(detailRecord.warrantyTerms || detailRecord.warrantyExpiresAt) && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 space-y-1">
                  <div className="font-semibold">Saved Warranty Note</div>
                  {detailRecord.warrantyTerms && <p>{detailRecord.warrantyTerms}</p>}
                  {detailRecord.warrantyExpiresAt && (
                    <p className="text-[11px]">
                      Expiry note: {String(detailRecord.warrantyExpiresAt).slice(0, 10)} (actual coverage depends on provider agreement).
                    </p>
                  )}
                </div>
              )}
            </dl>
          </div>
        </div>
      )}

      {/* Add / Edit Service Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={editingRecord ? "Edit Service Record" : "Add Service Record"}
          className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <form
            onSubmit={handleSubmit}
            className="bg-white w-full sm:max-w-lg rounded-t-2xl sm:rounded-2xl border border-slate-200 shadow-xl p-5 sm:p-6 space-y-3.5 max-h-[90vh] overflow-y-auto"
          >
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
                className="p-1 text-slate-500 hover:text-slate-900"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Service Category *
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl bg-white"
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
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl"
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
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl"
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
                placeholder="e.g., LG Dual Inverter 1.5T"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl"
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
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Warranty Note (optional)
                </label>
                <input
                  type="text"
                  value={warrantyTerms}
                  onChange={(e) => setWarrantyTerms(e.target.value)}
                  placeholder="e.g., 30-day callback note"
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Warranty Expiry (optional)
                </label>
                <input
                  type="date"
                  value={warrantyExpiresAt}
                  onChange={(e) => setWarrantyExpiresAt(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl"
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
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl"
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
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setModalOpen(false);
                  setEditingRecord(null);
                }}
                className="px-4 py-2 rounded-xl text-xs font-semibold border border-slate-300 text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 rounded-xl text-xs font-semibold bg-neutral-950 text-white disabled:opacity-50"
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
