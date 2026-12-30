import axios from 'axios';

// withCredentials lets the browser send the login cookie to the server
export const api = axios.create({
  baseURL: `${import.meta.env.VITE_API_URL}/api`,
  withCredentials: true,
});

// Turns a failed request into a readable message for the screen
export function errorMessage(err) {
  const first = err.response?.data?.errors?.[0];
  if (first) return `${first.field}: ${first.message}`;
  return err.response?.data?.message ?? 'Something went wrong. Please try again.';
}