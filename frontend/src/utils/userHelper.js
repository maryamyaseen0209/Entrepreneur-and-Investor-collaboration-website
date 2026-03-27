// utils/userHelper.js
export const getUserRole = (user) => {
  if (!user || !user.role) return null;
  
  const role = user.role.toLowerCase();
  
  if (role.includes('entrepreneur')) return 'entrepreneur';
  if (role.includes('investor')) return 'investor';
  
  return role;
};

export const isInvestor = (user) => {
  return getUserRole(user) === 'investor';
};

export const isEntrepreneur = (user) => {
  return getUserRole(user) === 'entrepreneur';
};

// Navbar.jsx mein use karo:
import { isInvestor, isEntrepreneur } from '../../utils/userHelper';

// Then in your component:
const investor = isInvestor(user);
const entrepreneur = isEntrepreneur(user);