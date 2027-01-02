import { useState } from "react";
import { Link, useParams } from "react-router";
import { api, type Field, fileUrl, type JobDetail } from "../api";
import { useLoad } from "../useLoad";
import { formatTime, isRunning, Loading, Preview, Problem, Status } from "../ui";

export function formatValue(value: unknown, type: Field["type"]): string | null {
  if (value === null || value === undefined) return null;
  if (type === "boolean") return value ? "Yes" : "No";
  if (type === "number") {
    return (value as number).toLocaleString(undefined, { maximumFractionDigits: 10 });
  }
  return String(value);
}

function Waiting({ job }: { job: JobDetail }) {
  const retrying = job.status === "queued" && job.attempts > 0;
  return (
    <p className="muted" aria-live="polite">
      {job.status === "processing" && "Reading the document…"}
      {job.status === "queued" && !retrying && "Waiting for a free worker…"}
      {retrying &&
        `${job.error_message ?? "The last attempt did not work."} Trying again shortly (attempt ${job.attempts + 1} of 3).`}
    </p>
  );
}

export function JobPage() {
  const { id = "" } = useParams();
  const { data: job, error, reload } = useLoad(() => api.job(id), id, isRunning);
  const [problem, setProblem] = useState<string | null>(null);

  async function retry() {
    setProblem(null);
    try {
      await api.retry(id);
    } catch (caught) {
      setProblem((caught as Error).message);
    }
    reload();
  }

  if (error && !job) return <Problem>{error.message}</Problem>;
  if (!job) return <Loading />;

  return (
    <>
      <header className="page-head">
        <div>
          <Link className="back" to={`/models/${job.model_id}`}>
            {job.model_name}
          </Link>
          <h1>{job.file_name}</h1>
        </div>
        <Status value={job.status} />
      </header>
      <div className="split even">
        <section>
          <h2>Extracted fields</h2>
          {isRunning(job) && <Waiting job={job} />}
          {job.status === "failed" && (
            <>
              <Problem>{job.error_message}</Problem>
              <button className="primary" onClick={retry}>
                Retry
              </button>
            </>
          )}
          {problem && <Problem>{problem}</Problem>}
          {job.result && (
            <dl className="result">
              {job.fields.map((field) => {
                const text = formatValue(job.result![field.name], field.type);
                return (
                  <div key={field.name}>
                    <dt>{field.name}</dt>
                    <dd>{text ?? <span className="muted">Not found</span>}</dd>
                  </div>
                );
              })}
            </dl>
          )}
          <p className="muted small">
            Queued {formatTime(job.queued_at)}
            {job.finished_at && `, finished ${formatTime(job.finished_at)}`}
          </p>
        </section>
        <aside>
          <Preview url={fileUrl(job.document_id)} type={job.mime_type} name={job.file_name} />
        </aside>
      </div>
    </>
  );
}
