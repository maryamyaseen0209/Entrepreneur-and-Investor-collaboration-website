// hooks/useAuth.js
import { useContext } from 'react';
import { ProjectContext } from '../context/context';

export const useAuth = () => {
  const { user: contextUser } = useContext(ProjectContext);
  
  const getSessionUser = () => {
    try {
      const userStr = sessionStorage.getItem('user');
      return userStr ? JSON.parse(userStr) : null;
    } catch {
      return null;
    }
  };
  
  const sessionUser = getSessionUser();
  const user = contextUser || sessionUser;
  
  const isAuthenticated = !!(user && user._id);
  
  const logout = () => {
    sessionStorage.removeItem('user');
    localStorage.removeItem('user');
    window.location.href = '/login';
  };
  
  return {
    user,
    isAuthenticated,
    logout,
    isEntrepreneur: user?.role === 'entrepreneur' || user?.role === 'Entrepreneur',
    isInvestor: user?.role === 'investor' || user?.role === 'Investor'
  };
};