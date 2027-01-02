import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { afterEach, expect, test, vi } from "vitest";
import { App } from "./App";
import { formatValue } from "./pages/JobPage";
import { findProblem } from "./pages/NewModel";

const NAMES = ["vendor_name", "document_number", "document_date", "due_date"].concat([
  "currency",
  "subtotal",
  "tax_amount",
  "total_amount",
]);
const DEFAULTS = NAMES.map((name) => ({ name, type: "text", description: "" }));
const JOB = {
  id: "j1",
  document_id: "d1",
  model_id: "m1",
  model_name: "Invoices",
  file_name: "a.png",
  mime_type: "image/png",
  page_count: 1,
  attempts: 1,
  error_code: null,
  error_message: null,
  queued_at: "2026-01-01T00:00:00Z",
  started_at: null,
  finished_at: null,
  result: null,
  fields: [
    { name: "total", type: "number", description: "" },
    { name: "due", type: "date", description: "" },
  ],
};

type Reply = [status: number, body: unknown];

function open(path: string, replies: Record<string, Reply | Reply[]>) {
  const calls: { key: string; body: unknown }[] = [];
  vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
    const key = `${init.method} ${url.replace("/api", "")}`;
    calls.push({ key, body: typeof init.body === "string" ? JSON.parse(init.body) : init.body });
    const reply = replies[key] ?? [404, { detail: "Not found." }];
    const many = Array.isArray(reply[0]) ? (reply as Reply[]) : null;
    const [status, body] = many ? (many.length > 1 ? many.shift()! : many[0]) : (reply as Reply);
    return new Response(JSON.stringify(body), { status });
  });
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );
  return calls;
}

const ME: Reply = [200, { email: "a@example.com", name: "A" }];

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

test("signed-out visitors see the login page", async () => {
  open("/", { "GET /me": [401, { detail: "Please sign in." }] });
  const link = await screen.findByRole("link", { name: "Sign in with Google" });
  expect(link.getAttribute("href")).toBe("/api/auth/google/login");
});

test("a new model can be saved with only a name", async () => {
  const model = { id: "m1", name: "Invoices", created_at: JOB.queued_at, has_sample: false };
  const calls = open("/models/new", {
    "GET /me": ME,
    "GET /default-fields": [200, DEFAULTS],
    "POST /models": [201, { ...model, fields: DEFAULTS }],
    "GET /models/m1": [200, { ...model, fields: DEFAULTS }],
    "GET /jobs?model_id=m1": [200, []],
  });
  await userEvent.type(await screen.findByLabelText("Model name"), "Invoices");
  await userEvent.click(screen.getByRole("button", { name: "Save model" }));
  await screen.findByText("No documents yet.");
  expect(calls.find((c) => c.key === "POST /models")?.body).toEqual({
    name: "Invoices",
    fields: DEFAULTS,
  });
});

test("default fields can be removed, added and reset, up to 8", async () => {
  open("/models/new", { "GET /me": ME, "GET /default-fields": [200, DEFAULTS] });
  const add = await screen.findByRole<HTMLButtonElement>("button", { name: "Add field" });
  expect(add.disabled).toBe(true);
  await userEvent.click(screen.getByRole("button", { name: "Remove field 1" }));
  expect(screen.getByLabelText<HTMLInputElement>("Field 1 name").value).toBe("document_number");
  await userEvent.click(add);
  expect(screen.getByLabelText<HTMLInputElement>("Field 8 name").value).toBe("");
  await userEvent.click(screen.getByRole("button", { name: "Reset to defaults" }));
  expect(screen.getByLabelText<HTMLInputElement>("Field 1 name").value).toBe("vendor_name");
});

test("problems with the form are explained before sending", () => {
  const field = (name: string) => ({ name, type: "text" as const, description: "" });
  expect(findProblem(" ", [field("a")])).toMatch(/name/);
  expect(findProblem("M", [])).toMatch(/at least one/);
  expect(findProblem("M", [field("a"), field(" ")])).toMatch(/needs a name/);
  expect(findProblem("M", [field("Total"), field("total ")])).toMatch(/more than once/);
  expect(findProblem("M", [field("a"), field("b")])).toBeNull();
});

test("the job page updates by itself and shows missing values", async () => {
  open("/jobs/j1", {
    "GET /me": ME,
    "GET /jobs/j1": [
      [200, { ...JOB, status: "processing" }],
      [200, { ...JOB, status: "completed", result: { total: 0, due: null } }],
    ],
  });
  await screen.findByText("Reading the document…");
  await waitFor(() => screen.getByText("Completed"), { timeout: 4000 });
  expect(screen.getByText("0")).toBeTruthy();
  expect(screen.getByText("Not found")).toBeTruthy();
});

test("a failed job can be retried", async () => {
  const calls = open("/jobs/j1", {
    "GET /me": ME,
    "GET /jobs/j1": [200, { ...JOB, status: "failed", error_message: "The model is busy." }],
    "POST /jobs/j1/retry": [429, { detail: "You have reached the limit." }],
  });
  await screen.findByText("The model is busy.");
  await userEvent.click(screen.getByRole("button", { name: "Retry" }));
  await screen.findByText("You have reached the limit.");
  expect(calls.some((c) => c.key === "POST /jobs/j1/retry")).toBe(true);
});

test("values are shown by type", () => {
  expect(formatValue(false, "boolean")).toBe("No");
  expect(formatValue(0, "number")).toBe("0");
  expect(formatValue("2026-03-04", "date")).toBe("2026-03-04");
  expect(formatValue(null, "text")).toBeNull();
});
