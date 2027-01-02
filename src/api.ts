export type FieldType = "text" | "number" | "date" | "boolean";
export type JobStatus = "queued" | "processing" | "completed" | "failed";

export interface Field {
  name: string;
  type: FieldType;
  description: string;
}
export interface User {
  email: string;
  name: string;
}
export interface Model {
  id: string;
  name: string;
  created_at: string;
  has_sample: boolean;
  fields: Field[];
}
export interface Job {
  id: string;
  document_id: string;
  model_id: string;
  model_name: string;
  file_name: string;
  mime_type: string;
  page_count: number;
  status: JobStatus;
  attempts: number;
  error_code: string | null;
  error_message: string | null;
  queued_at: string;
  started_at: string | null;
  finished_at: string | null;
}
export interface JobDetail extends Job {
  fields: Field[];
  result: Record<string, string | number | boolean | null> | null;
}

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

/** FastAPI sends a string for our own errors and a list for invalid input. */
function readDetail(detail: unknown): string {
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail) && typeof detail[0]?.msg === "string") {
    return detail[0].msg.replace(/^Value error, /, "");
  }
  return "Something went wrong. Please try again.";
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const isForm = body instanceof FormData;
  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: body && !isForm ? { "Content-Type": "application/json" } : undefined,
      body: isForm ? body : body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, "Could not reach DocLens. Check your connection.");
  }
  if (response.status === 204) return undefined as T;
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new ApiError(response.status, readDetail(data?.detail));
  return data as T;
}

function form(file: File): FormData {
  const data = new FormData();
  data.append("file", file);
  return data;
}

export const api = {
  me: () => request<User>("GET", "/me"),
  logout: () => request<void>("POST", "/auth/logout"),
  defaultFields: () => request<Field[]>("GET", "/default-fields"),
  models: () => request<Model[]>("GET", "/models"),
  model: (id: string) => request<Model>("GET", `/models/${id}`),
  createModel: (name: string, fields: Field[]) =>
    request<Model>("POST", "/models", { name, fields }),
  deleteModel: (id: string) => request<void>("DELETE", `/models/${id}`),
  uploadSample: (id: string, file: File) =>
    request<Model>("PUT", `/models/${id}/sample`, form(file)),
  uploadDocument: (id: string, file: File) =>
    request<JobDetail>("POST", `/models/${id}/documents`, form(file)),
  jobs: (modelId?: string) =>
    request<Job[]>("GET", `/jobs${modelId ? `?model_id=${modelId}` : ""}`),
  job: (id: string) => request<JobDetail>("GET", `/jobs/${id}`),
  retry: (id: string) => request<JobDetail>("POST", `/jobs/${id}/retry`),
};

export const loginUrl = "/api/auth/google/login";
export const fileUrl = (documentId: string) => `/api/documents/${documentId}/file`;
export const sampleUrl = (modelId: string) => `/api/models/${modelId}/sample`;
export const ACCEPTED_FILES = "application/pdf,image/png,image/jpeg";
