import { Link } from "react-router";
import { api } from "../api";
import { useLoad } from "../useLoad";
import { formatTime, Loading, Problem } from "../ui";

export function Models() {
  const { data, error } = useLoad(api.models, "models");
  return (
    <>
      <header className="page-head">
        <h1>Models</h1>
        <Link className="button primary" to="/models/new">
          New model
        </Link>
      </header>
      {error && <Problem>{error.message}</Problem>}
      {!data && !error && <Loading />}
      {data?.length === 0 && (
        <div className="empty">
          <h2>Create your first model</h2>
          <p>
            A model is the list of fields you want from a document. It starts with 8 fields for
            invoices and receipts, so you only need to give it a name.
          </p>
        </div>
      )}
      <ul className="cards">
        {data?.map((model) => (
          <li key={model.id}>
            <Link to={`/models/${model.id}`}>
              <strong>{model.name}</strong>
              <span className="muted">{model.fields.map((f) => f.name).join(", ")}</span>
              <span className="muted small">Created {formatTime(model.created_at)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
