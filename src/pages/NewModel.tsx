import { type FormEvent, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { api, type Field, type FieldType } from "../api";
import { useLoad } from "../useLoad";
import { FilePicker, Loading, Preview, Problem } from "../ui";

const MAX_FIELDS = 8;
const TYPES: [FieldType, string][] = [
  ["text", "Text"],
  ["number", "Number"],
  ["date", "Date"],
  ["boolean", "Yes or no"],
];

type Row = Field & { key: number };

export function findProblem(name: string, fields: Field[]): string | null {
  if (!name.trim()) return "Give the model a name.";
  if (fields.length === 0) return "Add at least one field.";
  const names = fields.map((f) => f.name.trim().toLowerCase());
  if (names.includes("")) return "Every field needs a name.";
  const repeated = names.find((n, i) => names.indexOf(n) !== i);
  return repeated ? `"${repeated}" is used more than once.` : null;
}

export function NewModel() {
  const navigate = useNavigate();
  const defaults = useLoad(api.defaultFields, "defaults");
  const nextKey = useRef(0);
  const [name, setName] = useState("");
  const [rows, setRows] = useState<Row[] | null>(null);
  const [sample, setSample] = useState<{ file: File; url: string } | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const withKeys = (fields: Field[]): Row[] =>
    fields.map((field) => ({ ...field, key: nextKey.current++ }));

  useEffect(() => {
    if (defaults.data) setRows((current) => current ?? withKeys(defaults.data!));
  }, [defaults.data]);

  useEffect(() => () => void (sample && URL.revokeObjectURL(sample.url)), [sample]);

  const change = (key: number, values: Partial<Field>) =>
    setRows((current) => current!.map((r) => (r.key === key ? { ...r, ...values } : r)));

  async function save(event: FormEvent) {
    event.preventDefault();
    const fields = (rows ?? []).map(({ name, type, description }) => ({ name, type, description }));
    const found = findProblem(name, fields);
    setProblem(found);
    if (found) return;
    setSaving(true);
    try {
      const model = await api.createModel(name, fields);
      let note = "";
      if (sample) {
        await api.uploadSample(model.id, sample.file).catch((error: Error) => {
          note = `The model was saved, but not its sample: ${error.message}`;
        });
      }
      navigate(`/models/${model.id}`, { state: { note } });
    } catch (error) {
      setProblem((error as Error).message);
      setSaving(false);
    }
  }

  if (defaults.error) return <Problem>{defaults.error.message}</Problem>;
  if (!rows) return <Loading />;

  return (
    <form onSubmit={save} noValidate>
      <header className="page-head">
        <h1>New model</h1>
      </header>
      <div className="split">
        <section>
          <label className="stack">
            <span>Model name</span>
            <input
              autoFocus
              value={name}
              maxLength={100}
              placeholder="Supplier invoices"
              onChange={(event) => setName(event.target.value)}
            />
          </label>

          <div className="section-head">
            <h2>Fields</h2>
            <span className="muted">
              {rows.length} of {MAX_FIELDS}
            </span>
          </div>
          <p className="muted">Ready to use for invoices and receipts. Change only what you need.</p>

          <ol className="fields">
            {rows.map((row, i) => (
              <li key={row.key}>
                <input
                  aria-label={`Field ${i + 1} name`}
                  value={row.name}
                  maxLength={60}
                  placeholder="Field name"
                  onChange={(event) => change(row.key, { name: event.target.value })}
                />
                <select
                  aria-label={`Field ${i + 1} type`}
                  value={row.type}
                  onChange={(event) => change(row.key, { type: event.target.value as FieldType })}
                >
                  {TYPES.map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
                <input
                  className="wide"
                  aria-label={`Field ${i + 1} description`}
                  value={row.description}
                  maxLength={300}
                  placeholder="What to look for (optional)"
                  onChange={(event) => change(row.key, { description: event.target.value })}
                />
                <button
                  type="button"
                  className="icon"
                  aria-label={`Remove field ${i + 1}`}
                  title="Remove"
                  onClick={() => setRows(rows.filter((r) => r.key !== row.key))}
                >
                  ×
                </button>
              </li>
            ))}
          </ol>

          <div className="actions">
            <button
              type="button"
              disabled={rows.length >= MAX_FIELDS}
              onClick={() =>
                setRows([...rows, ...withKeys([{ name: "", type: "text", description: "" }])])
              }
            >
              Add field
            </button>
            <button type="button" onClick={() => setRows(withKeys(defaults.data ?? []))}>
              Reset to defaults
            </button>
          </div>

          {problem && <Problem>{problem}</Problem>}
          <button className="primary" disabled={saving}>
            {saving ? "Saving…" : "Save model"}
          </button>
        </section>

        <aside>
          <h2>Sample document</h2>
          <p className="muted">Optional. Shown here as a guide while you choose fields.</p>
          <FilePicker
            label={sample ? "Choose another" : "Choose a sample"}
            onPick={([file]) => setSample({ file, url: URL.createObjectURL(file) })}
          />
          {sample && <Preview url={sample.url} type={sample.file.type} name={sample.file.name} />}
        </aside>
      </div>
    </form>
  );
}
