import { Link, NavLink, Route, Routes } from "react-router";
import { api, ApiError, loginUrl } from "./api";
import { JobPage } from "./pages/JobPage";
import { Jobs } from "./pages/Jobs";
import { ModelPage } from "./pages/ModelPage";
import { Models } from "./pages/Models";
import { NewModel } from "./pages/NewModel";
import { useLoad } from "./useLoad";
import { Loading, Problem } from "./ui";

function Login() {
  const failed = new URLSearchParams(location.search).get("login") === "failed";
  return (
    <main className="login">
      <img src="/icon.svg" alt="" width="48" height="48" />
      <h1>DocLens</h1>
      <p>Choose the fields you need, upload an invoice or receipt, and get them back as data.</p>
      {failed && <Problem>Sign-in did not finish. Please try again.</Problem>}
      <a className="button primary" href={loginUrl}>
        Sign in with Google
      </a>
    </main>
  );
}

export function App() {
  const { data: user, error } = useLoad(api.me, "me");

  if (error instanceof ApiError && error.status === 401) return <Login />;
  if (error) {
    return (
      <main>
        <Problem>{error.message}</Problem>
      </main>
    );
  }
  if (!user) {
    return (
      <main>
        <Loading />
      </main>
    );
  }

  return (
    <>
      <nav>
        <Link className="brand" to="/">
          <img src="/icon.svg" alt="" width="24" height="24" /> DocLens
        </Link>
        <NavLink to="/" end>
          Models
        </NavLink>
        <NavLink to="/documents">Documents</NavLink>
        <span className="spacer" />
        <span className="muted email">{user.email}</span>
        <button onClick={() => api.logout().finally(() => location.assign("/"))}>Sign out</button>
      </nav>
      <main>
        <Routes>
          <Route path="/" element={<Models />} />
          <Route path="/models/new" element={<NewModel />} />
          <Route path="/models/:id" element={<ModelPage />} />
          <Route path="/documents" element={<Jobs />} />
          <Route path="/jobs/:id" element={<JobPage />} />
          <Route path="*" element={<Problem>This page does not exist.</Problem>} />
        </Routes>
      </main>
    </>
  );
}
