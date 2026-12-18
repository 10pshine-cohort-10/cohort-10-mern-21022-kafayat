import type { ReactElement } from "react";
import { Navigate, Outlet } from "react-router-dom";

import { useAuth } from "../hooks/useAuth";
import NotesProvider from "../context/NotesProvider";

function ProtectedRoute(): ReactElement {
  const { user } = useAuth();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return (
    <NotesProvider key={user.id}>
      <Outlet />
    </NotesProvider>
  );
}

export default ProtectedRoute;