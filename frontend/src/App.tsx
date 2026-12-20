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
import ProtectedRoute from "./components/ProtectedRoute";

import AuthProvider from "./context/AuthProvider";
import { useAuth } from "./hooks/useAuth";

function NoteEditorRoute(): ReactElement {
  const { id } = useParams<{ id: string }>();

  return <NoteEditor key={id ?? "new-note"} />;
}

function AppRoutes(): ReactElement {
  const {
    user,
    isLoading,
    error,
    retrySession,
  } = useAuth();

  if (isLoading) {
    return <main><output>Checking session...</output></main>;
  }

  if (error) {
    return (
      <main>
        <p role="alert">{error}</p>

        <button type="button" onClick={retrySession}>
          Retry
        </button>
      </main>
    );
  }

  return (
    <>
      <ThemeToggle />

      <Routes>
        <Route
          path="/"
          element={
            <Navigate
              to={user ? "/dashboard" : "/login"}
              replace
            />
          }
        />

        <Route
          path="/login"
          element={
            user
              ? <Navigate to="/dashboard" replace />
              : <Login />
          }
        />

        <Route
          path="/signup"
          element={
            user
              ? <Navigate to="/dashboard" replace />
              : <Signup />
          }
        />

        <Route element={<ProtectedRoute />}>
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
        </Route>

        <Route
          path="*"
          element={<h1>404 - Page Not Found</h1>}
        />
      </Routes>
    </>
  );
}

function App(): ReactElement {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
