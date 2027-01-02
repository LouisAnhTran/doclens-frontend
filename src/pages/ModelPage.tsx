import { useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router";
import { api, sampleUrl } from "../api";
import { useLoad } from "../useLoad";
import { FilePicker, isRunning, Loading, Problem } from "../ui";
import { JobTable } from "./Jobs";

export function ModelPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const note = (useLocation().state as { note?: string } | null)?.note;
  const model = useLoad(() => api.model(id), id);
  const jobs = useLoad(() => api.jobs(id), id, (list) => list.some(isRunning));
  const [uploading, setUploading] = useState(false);
  const [problems, setProblems] = useState<string[]>(note ? [note] : []);

  async function upload(files: File[]) {
    setUploading(true);
    setProblems([]);
    const found: string[] = [];
    for (const file of files) {
      try {
        await api.uploadDocument(id, file);
      } catch (error) {
        found.push(`${file.name}: ${(error as Error).message}`);
      }
      jobs.reload();
    }
    setProblems(found);
    setUploading(false);
  }

  async function remove() {
    if (!confirm(`Delete "${model.data!.name}" with all its documents and results?`)) return;
    try {
      await api.deleteModel(id);
      navigate("/");
    } catch (error) {
      setProblems([(error as Error).message]);
    }
  }

  if (model.error) return <Problem>{model.error.message}</Problem>;
  if (!model.data) return <Loading />;

  return (
    <>
      <header className="page-head">
        <div>
          <Link className="back" to="/">
            Models
          </Link>
          <h1>{model.data.name}</h1>
        </div>
        <button className="danger" onClick={remove}>
          Delete model
        </button>
      </header>

      <ul className="tags" aria-label="Fields">
        {model.data.fields.map((field) => (
          <li key={field.name} title={field.description}>
            {field.name} <span className="muted">{field.type}</span>
          </li>
        ))}
      </ul>
      {model.data.has_sample && (
        <p>
          <a href={sampleUrl(id)} target="_blank" rel="noreferrer">
            View sample document
          </a>
        </p>
      )}

      <FilePicker
        multiple
        busy={uploading}
        label="Upload documents"
        hint="or drop them here. PDF, PNG or JPG, up to 5 pages and 10 MB each."
        onPick={upload}
      />
      {problems.map((text) => (
        <Problem key={text}>{text}</Problem>
      ))}

      <h2>Documents</h2>
      {jobs.error && <Problem>{jobs.error.message}</Problem>}
      {jobs.data && <JobTable jobs={jobs.data} />}
    </>
  );
}
