import type { ReactElement } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useParams,
} from "react-router-dom";

import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Dashboard from "./pages/Dashboard";
import NoteEditor from "./pages/NoteEditor";
import ThemeToggle from "./components/ThemeToggle";
import NotesProvider from "./context/NotesProvider";

function NoteEditorRoute(): ReactElement {
  const { id } = useParams<{ id: string }>();

  return <NoteEditor key={id ?? "new-note"} />;
}

function App(): ReactElement {
  return (
    <BrowserRouter>
      <NotesProvider>
        <ThemeToggle />

        <Routes>
          <Route
            path="/"
            element={<Navigate to="/login" replace />}
          />

          <Route
            path="/login"
            element={<Login />}
          />

          <Route
            path="/signup"
            element={<Signup />}
          />

          <Route
            path="/dashboard"
            element={<Dashboard />}
          />

          <Route
            path="/notes/new"
            element={<NoteEditorRoute />}
          />

          <Route
            path="/notes/:id/edit"
            element={<NoteEditorRoute />}
          />

          <Route
            path="*"
            element={<h1>404 - Page Not Found</h1>}
          />
        </Routes>
      </NotesProvider>
    </BrowserRouter>
  );
}

export default App;