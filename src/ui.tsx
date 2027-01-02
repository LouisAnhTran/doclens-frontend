import { type ReactNode, useRef, useState } from "react";
import { ACCEPTED_FILES, type Job, type JobStatus } from "./api";

const STATUS: Record<JobStatus, string> = {
  queued: "Queued",
  processing: "Processing",
  completed: "Completed",
  failed: "Failed",
};

export const isRunning = (job: Pick<Job, "status">) =>
  job.status === "queued" || job.status === "processing";

export function Status({ value }: { value: JobStatus }) {
  return <span className={`status ${value}`}>{STATUS[value]}</span>;
}

export function Problem({ children }: { children: ReactNode }) {
  return (
    <p className="problem" role="alert">
      {children}
    </p>
  );
}

export function Loading() {
  return <p className="muted">Loading…</p>;
}

export const formatTime = (value: string) =>
  new Date(value).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });

export function FilePicker(props: {
  label: string;
  hint?: string;
  busy?: boolean;
  multiple?: boolean;
  onPick: (files: File[]) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const pick = (list: FileList | null) => {
    const files = Array.from(list ?? []);
    if (files.length && !props.busy) props.onPick(props.multiple ? files : files.slice(0, 1));
  };
  return (
    <div
      className={`drop ${over ? "over" : ""}`}
      onDragOver={(event) => {
        event.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(event) => {
        event.preventDefault();
        setOver(false);
        pick(event.dataTransfer.files);
      }}
    >
      <button type="button" disabled={props.busy} onClick={() => input.current?.click()}>
        {props.busy ? "Uploading…" : props.label}
      </button>
      <span className="muted">{props.hint ?? "or drop it here. PDF, PNG or JPG, up to 5 pages."}</span>
      <input
        ref={input}
        type="file"
        hidden
        aria-label={props.label}
        accept={ACCEPTED_FILES}
        multiple={props.multiple}
        onChange={(event) => {
          pick(event.target.files);
          event.target.value = "";
        }}
      />
    </div>
  );
}

export function Preview({ url, type, name }: { url: string; type: string; name: string }) {
  return type === "application/pdf" ? (
    <iframe className="preview" src={url} title={name} />
  ) : (
    <div className="preview">
      <img src={url} alt={name} />
    </div>
  );
}
