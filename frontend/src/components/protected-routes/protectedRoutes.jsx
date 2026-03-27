// components/ProtectedRoute.jsx
import { useContext } from 'react';
import { Navigate } from 'react-router-dom';
import { ProjectContext } from '../context/context';

export default function ProtectedRoute({ children }) {
  const { user, isLogin } = useContext(ProjectContext);
  
  // Check both context and session storage
  const sessionUser = sessionStorage.getItem("user");
  
  if (!user && !sessionUser) {
    console.log("ProtectedRoute: No user found, redirecting to login");
    return <Navigate to="/login" replace />;
  }
  
  if (!isLogin) {
    console.log("ProtectedRoute: Not logged in, redirecting");
    return <Navigate to="/login" replace />;
  }
  
  return children;
}