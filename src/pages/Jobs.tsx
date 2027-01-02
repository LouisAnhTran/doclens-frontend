import { Link } from "react-router";
import { api, type Job } from "../api";
import { useLoad } from "../useLoad";
import { formatTime, isRunning, Loading, Problem, Status } from "../ui";

export function JobTable({ jobs, showModel = false }: { jobs: Job[]; showModel?: boolean }) {
  if (jobs.length === 0) return <p className="muted">No documents yet.</p>;
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Document</th>
            {showModel && <th>Model</th>}
            <th>Status</th>
            <th>Queued</th>
          </tr>
        </thead>
        <tbody>
          {jobs.map((job) => (
            <tr key={job.id}>
              <td>
                <Link to={`/jobs/${job.id}`}>{job.file_name}</Link>
              </td>
              {showModel && <td>{job.model_name}</td>}
              <td>
                <Status value={job.status} />
                {job.error_message && <span className="muted small"> {job.error_message}</span>}
              </td>
              <td className="muted">{formatTime(job.queued_at)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Jobs() {
  const { data, error } = useLoad(() => api.jobs(), "jobs", (list) => list.some(isRunning));
  return (
    <>
      <header className="page-head">
        <h1>Documents</h1>
      </header>
      {error && <Problem>{error.message}</Problem>}
      {!data && !error && <Loading />}
      {data && <JobTable jobs={data} showModel />}
    </>
  );
}
