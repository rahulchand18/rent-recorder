import { useEffect, useMemo, useState } from "react";
import {
  Plus,
  ReceiptText,
  Zap,
  Trash2,
  Pencil,
  X,
  Wallet,
  CalendarDays,
  Search,
  Upload,
  Eye,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import Papa from "papaparse";
import ReceiptModal, { ReceiptRecord } from "./ReceiptModal";

const API = import.meta.env.VITE_API_URL || "http://localhost:3333/api";
type RecordItem = ReceiptRecord;
const empty = {
  month: "Mangsir",
  paidDate: new Date().toISOString().slice(0, 10),
  paidBy: "Rahul Chand",
  electricityPrevious: 0,
  electricityCurrent: 0,
  perUnit: 15,
  trash: 150,
  water: 0,
  rent: 20000,
  other: 0,
};
const money = (n: number) => `रु ${Number(n || 0).toLocaleString("en-IN")}`;

export default function App() {
  const [records, setRecords] = useState<RecordItem[]>([]);
  const [form, setForm] = useState<any>(empty);
  const [editing, setEditing] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [receipt, setReceipt] = useState<RecordItem | null>(null);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [importing, setImporting] = useState(false);

  async function load() {
    try {
      const res = await fetch(`${API}/rent-records`);
      if (!res.ok)
        throw new Error(
          "Could not load records. Check that the API is running.",
        );
      setRecords(await res.json());
      setError("");
    } catch (e: any) {
      setError(e.message);
    }
  }
  useEffect(() => {
    load();
  }, []);

  const units = Math.max(
    0,
    Number(form.electricityCurrent || 0) -
      Number(form.electricityPrevious || 0),
  );
  const electricityCost = units * Number(form.perUnit || 0);
  const total =
    electricityCost +
    Number(form.trash || 0) +
    Number(form.water || 0) +
    Number(form.rent || 0) +
    Number(form.other || 0);
  const filtered = useMemo(
    () =>
      records.filter((r) =>
        `${r.month} ${r.paidBy} ${r.paidDate}`
          .toLowerCase()
          .includes(search.toLowerCase()),
      ),
    [records, search],
  );
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const paginated = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, currentPage, pageSize]);
  const totalSpent = records.reduce((sum, r) => sum + r.total, 0);
  const latest = records[0];

  function openNew() {
    setEditing(null);
    setForm({
      ...empty,
      electricityPrevious: latest ? latest.electricityCurrent : 0,
    });
    setShowForm(true);
  }
  function openEdit(r: RecordItem) {
    setEditing(r._id);
    setForm({
      month: r.month,
      paidDate: r.paidDate.slice(0, 10),
      paidBy: r.paidBy,
      electricityPrevious: r.electricityPrevious,
      electricityCurrent: r.electricityCurrent,
      perUnit: r.perUnit,
      trash: r.trash,
      water: r.water ?? 0,
      rent: r.rent,
      other: r.other,
    });
    setShowForm(true);
  }
  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const isNew = !editing;
    try {
      const res = await fetch(
        `${API}/rent-records${editing ? `/${editing}` : ""}`,
        {
          method: editing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(form),
        },
      );
      const body = await res.json();
      if (!res.ok) throw new Error(body.message || "Could not save record");
      setShowForm(false);
      setEditing(null);
      await load();
      if (isNew) setReceipt(body);
    } catch (e: any) {
      setError(Array.isArray(e.message) ? e.message.join(", ") : e.message);
    } finally {
      setBusy(false);
    }
  }
  async function importCsv(file?: File) {
    if (!file) return;
    setImporting(true);
    setError("");
    Papa.parse<string[]>(file, {
      skipEmptyLines: true,
      complete: async ({ data, errors }) => {
        try {
          if (errors.length) throw new Error("Could not read the CSV file.");
          // The supplied sheet has a two-row header: the second row labels electricity sub-columns.
          const rows = data
            .slice(2)
            .filter((row) => row[0]?.trim() && row[1]?.trim())
            .map((row) => ({
              month: row[0].trim(),
              paidDate: parseSheetDate(row[1]),
              paidBy: row[2]?.trim() || "Rahul Chand",
              electricityPrevious: Number(row[3] || 0),
              electricityCurrent: Number(row[4] || 0),
              perUnit: Number(row[6] || 0),
              trash: Number(row[8] || 0),
              water: Number(row[9] || 0),
              rent: Number(row[10] || 0),
              other: 0,
            }));
          if (!rows.length)
            throw new Error("No payment rows found in this CSV.");
          const res = await fetch(`${API}/rent-records/import`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(rows),
          });
          const body = await res.json();
          if (!res.ok) throw new Error(body.message || "Import failed");
          await load();
          alert(`Imported ${body.length} rent records successfully.`);
        } catch (e: any) {
          setError(Array.isArray(e.message) ? e.message.join(", ") : e.message);
        } finally {
          setImporting(false);
        }
      },
    });
  }

  function parseSheetDate(value: string) {
    const parts = value.trim().split("/");
    if (parts.length !== 3) return value;
    const [month, day, year] = parts;
    return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
  }

  async function remove(id: string) {
    if (!confirm("Delete this rent record?")) return;
    const res = await fetch(`${API}/rent-records/${id}`, { method: "DELETE" });
    if (!res.ok) {
      setError("Could not delete record");
      return;
    }
    await load();
  }

  return (
    <main className="shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-icon">
            <ReceiptText size={21} />
          </div>
          <div>
            <strong>Rent Recorder</strong>
            <small>Monthly expenses, simplified</small>
          </div>
        </div>
        <div className="header-actions">
          <label className="import-button">
            <Upload size={16} />
            {importing ? "Importing…" : "Import CSV"}
            <input
              type="file"
              accept=".csv,text/csv"
              disabled={importing}
              onChange={(e) => {
                importCsv(e.target.files?.[0]);
                e.currentTarget.value = "";
              }}
            />
          </label>
          <button className="primary" onClick={openNew}>
            <Plus size={17} /> Add record
          </button>
        </div>
      </header>
      <section className="intro">
        <div>
          <span className="eyebrow">YOUR OVERVIEW</span>
          <h1>Rent & utilities</h1>
          <p>Keep track of every month's payment in one place.</p>
        </div>
        <div className="date-chip">
          <CalendarDays size={16} />
          {new Date().toLocaleDateString("en-US", {
            month: "long",
            year: "numeric",
          })}
        </div>
      </section>
      {error && <div className="error">{error}</div>}
      <section className="stats">
        <article className="stat-card dark">
          <div className="stat-label">
            ALL-TIME EXPENSES <Wallet size={17} />
          </div>
          <strong>{money(totalSpent)}</strong>
          <small>{records.length} payment records</small>
        </article>
        <article
          className={`stat-card${latest ? " clickable" : ""}`}
          onClick={() => latest && setReceipt(latest)}
          role={latest ? "button" : undefined}
          tabIndex={latest ? 0 : undefined}
          onKeyDown={(e) => {
            if (latest && (e.key === "Enter" || e.key === " ")) {
              e.preventDefault();
              setReceipt(latest);
            }
          }}
          title={latest ? "Click to view latest payment receipt" : undefined}
        >
          <div className="stat-label">
            LATEST PAYMENT <CalendarDays size={17} />
          </div>
          <strong>{latest ? money(latest.total) : money(0)}</strong>
          <small>
            {latest
              ? `${latest.month} · ${new Date(latest.paidDate).toLocaleDateString()} · View receipt`
              : "No records yet"}
          </small>
        </article>
        <article className="stat-card">
          <div className="stat-label">
            LATEST ELECTRICITY <Zap size={17} />
          </div>
          <strong>{latest ? `${latest.electricityUnits} units` : "—"}</strong>
          <small>
            {latest ? money(latest.electricityCost) : "No readings yet"}
          </small>
        </article>
      </section>
      <section className="records-panel">
        <div className="panel-head">
          <div>
            <h2>Payment history</h2>
            <p>Your saved monthly records</p>
          </div>
          <label className="search">
            <Search size={16} />
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search month or name"
            />
          </label>
        </div>
        {filtered.length ? (
          <>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>MONTH</th>
                    <th>PAID DATE</th>
                    <th>ELECTRICITY</th>
                    <th>OTHER CHARGES</th>
                    <th>TOTAL</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {paginated.map((r) => (
                    <tr key={r._id}>
                      <td>
                        <strong>{r.month}</strong>
                        <small className="sub">{r.paidBy}</small>
                      </td>
                      <td>{new Date(r.paidDate).toLocaleDateString()}</td>
                      <td>
                        <strong>{r.electricityUnits} units</strong>
                        <small className="sub">
                          {r.electricityPrevious} → {r.electricityCurrent} ·{" "}
                          {money(r.electricityCost)}
                        </small>
                      </td>
                      <td>
                        {money(r.trash + r.rent + r.other)}
                        <small className="sub">
                          Rent {money(r.rent)} · Trash {money(r.trash)} · Water{" "}
                          {money(r.water ?? 0)}
                        </small>
                      </td>
                      <td className="amount">{money(r.total)}</td>
                      <td>
                        <div className="actions">
                          <button
                            title="View receipt"
                            aria-label="View receipt"
                            onClick={() => setReceipt(r)}
                          >
                            <Eye size={16} />
                          </button>
                          <button title="Edit" onClick={() => openEdit(r)}>
                            <Pencil size={16} />
                          </button>
                          <button title="Delete" onClick={() => remove(r._id)}>
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="pagination">
              <span className="page-info">
                Showing {(currentPage - 1) * pageSize + 1}–
                {Math.min(currentPage * pageSize, filtered.length)} of{" "}
                {filtered.length}
              </span>
              <div className="page-controls">
                <label className="page-size">
                  Rows
                  <select
                    value={pageSize}
                    onChange={(e) => {
                      setPageSize(Number(e.target.value));
                      setPage(1);
                    }}
                  >
                    <option value={5}>5</option>
                    <option value={10}>10</option>
                    <option value={20}>20</option>
                  </select>
                </label>
                <div className="page-buttons">
                  <button
                    type="button"
                    disabled={currentPage <= 1}
                    onClick={() => setPage(currentPage - 1)}
                    aria-label="Previous page"
                  >
                    <ChevronLeft size={16} />
                  </button>
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                    (p) => (
                      <button
                        key={p}
                        type="button"
                        className={p === currentPage ? "active" : ""}
                        onClick={() => setPage(p)}
                      >
                        {p}
                      </button>
                    ),
                  )}
                  <button
                    type="button"
                    disabled={currentPage >= totalPages}
                    onClick={() => setPage(currentPage + 1)}
                    aria-label="Next page"
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>
            </div>
          </>
        ) : (
          <div className="empty">
            <div className="empty-icon">
              <ReceiptText size={24} />
            </div>
            <strong>
              {search ? "No matching records" : "No payments recorded yet"}
            </strong>
            <p>
              {search
                ? "Try a different search."
                : "Add your first monthly payment to get started."}
            </p>
            {!search && (
              <button className="primary" onClick={openNew}>
                <Plus size={16} /> Add first record
              </button>
            )}
          </div>
        )}
      </section>
      {showForm && (
        <div
          className="overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setShowForm(false);
          }}
        >
          <section className="modal">
            <div className="modal-head">
              <div>
                <span className="eyebrow">
                  {editing ? "UPDATE PAYMENT" : "NEW PAYMENT"}
                </span>
                <h2>{editing ? "Edit record" : "Add rent record"}</h2>
              </div>
              <button className="close" onClick={() => setShowForm(false)}>
                <X />
              </button>
            </div>
            <form onSubmit={save}>
              <div className="fields two">
                <label>
                  Month
                  <input
                    required
                    value={form.month}
                    onChange={(e) =>
                      setForm({ ...form, month: e.target.value })
                    }
                    placeholder="e.g. Mangsir"
                  />
                </label>
                <label>
                  Paid date
                  <input
                    required
                    type="date"
                    value={form.paidDate}
                    onChange={(e) =>
                      setForm({ ...form, paidDate: e.target.value })
                    }
                  />
                </label>
              </div>
              <label>
                Paid by
                <input
                  required
                  value={form.paidBy}
                  onChange={(e) => setForm({ ...form, paidBy: e.target.value })}
                />
              </label>
              <div className="form-section">
                <span>Electricity reading</span>
                <div className="fields three">
                  <label>
                    Previous
                    <input
                      type="number"
                      min="0"
                      required
                      value={form.electricityPrevious}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          electricityPrevious: e.target.value,
                        })
                      }
                    />
                  </label>
                  <label>
                    Current
                    <input
                      type="number"
                      min="0"
                      required
                      value={form.electricityCurrent}
                      onChange={(e) =>
                        setForm({ ...form, electricityCurrent: e.target.value })
                      }
                    />
                  </label>
                  <label>
                    Rate / unit
                    <input
                      type="number"
                      min="0"
                      required
                      value={form.perUnit}
                      onChange={(e) =>
                        setForm({ ...form, perUnit: e.target.value })
                      }
                    />
                  </label>
                </div>
                <div className="calc-row">
                  <span>
                    {units} units × {money(Number(form.perUnit || 0))}
                  </span>
                  <strong>{money(electricityCost)}</strong>
                </div>
              </div>
              <div className="form-section">
                <span>Other charges</span>
                <div className="fields two">
                  <label>
                    Trash
                    <input
                      type="number"
                      min="0"
                      value={form.trash}
                      onChange={(e) =>
                        setForm({ ...form, trash: e.target.value })
                      }
                    />
                  </label>
                  <label>
                    Water
                    <input
                      type="number"
                      min="0"
                      value={form.water ?? 0}
                      onChange={(e) =>
                        setForm({ ...form, water: e.target.value })
                      }
                    />
                  </label>
                  <label>
                    Rent
                    <input
                      type="number"
                      min="0"
                      value={form.rent}
                      onChange={(e) =>
                        setForm({ ...form, rent: e.target.value })
                      }
                    />
                  </label>
                  <label>
                    Other
                    <input
                      type="number"
                      min="0"
                      value={form.other}
                      onChange={(e) =>
                        setForm({ ...form, other: e.target.value })
                      }
                    />
                  </label>
                </div>
              </div>
              <div className="total-row">
                <span>Total amount</span>
                <strong>{money(total)}</strong>
              </div>
              <button
                className="primary submit"
                disabled={
                  busy ||
                  Number(form.electricityCurrent) <
                    Number(form.electricityPrevious)
                }
              >
                {busy ? "Saving…" : editing ? "Save changes" : "Save payment"}
              </button>
            </form>
          </section>
        </div>
      )}
      {receipt && (
        <ReceiptModal record={receipt} onClose={() => setReceipt(null)} />
      )}
      <footer>
        Rent Recorder <span>·</span> Simple monthly tracking
      </footer>
    </main>
  );
}
