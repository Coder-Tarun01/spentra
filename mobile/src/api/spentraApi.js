/** Typed-ish helpers for every Spentra REST endpoint. */

import apiClient from './client';

/** `GET /api/health` */
export const fetchHealth = () => apiClient.get('/health').then((res) => res.data);

/** `GET /api/users/me` */
export const fetchCurrentUser = () => apiClient.get('/users/me').then((res) => res.data);

/** `PUT /api/users/me` */
export const updateProfile = (payload) =>
  apiClient.put('/users/me', payload).then((res) => res.data);

/** `POST /api/users/salary` - returns `{ user, settings, budget, message }` */
export const updateMonthlySalary = (monthlySalary) =>
  apiClient
    .post('/users/salary', { monthly_salary: monthlySalary })
    .then((res) => res.data);

/** `GET /api/users/me/settings` */
export const fetchSettings = () =>
  apiClient.get('/users/me/settings').then((res) => res.data);

/** `PUT /api/users/me/settings` */
export const updateSettings = (payload) =>
  apiClient.put('/users/me/settings', payload).then((res) => res.data);

/** `GET /api/budget/daily` */
export const fetchDailyBudget = (day) =>
  apiClient
    .get('/budget/daily', { params: day ? { day } : undefined })
    .then((res) => res.data);

/**
 * `GET /api/transactions`
 * @param {{q?: string, category?: string, type?: string, start_date?: string,
 *          end_date?: string, limit?: number, offset?: number}} params
 */
export const fetchTransactions = (params = {}) =>
  apiClient.get('/transactions', { params }).then((res) => res.data);

/** `GET /api/transactions/categories` */
export const fetchCategories = () =>
  apiClient.get('/transactions/categories').then((res) => res.data);

/** `POST /api/transactions` */
export const createTransaction = (payload) =>
  apiClient.post('/transactions', payload).then((res) => res.data);

/** `PATCH /api/transactions/:id` */
export const patchTransaction = (id, payload) =>
  apiClient.patch(`/transactions/${id}`, payload).then((res) => res.data);

/** `DELETE /api/transactions/:id` */
export const deleteTransaction = (id) =>
  apiClient.delete(`/transactions/${id}`).then((res) => res.data);

/** `GET /api/stats/dashboard` */
export const fetchDashboardStats = (recentLimit = 5) =>
  apiClient
    .get('/stats/dashboard', { params: { recent_limit: recentLimit } })
    .then((res) => res.data);

/** `POST /api/auth/login` */
export const loginWithEmailPassword = ({ email, password }) =>
  apiClient.post('/auth/login', { email, password }).then((res) => res.data);

/** `POST /api/auth/register` */
export const registerWithEmailPassword = ({ name, email, password, monthly_salary = 0 }) =>
  apiClient
    .post('/auth/register', { name, email, password, monthly_salary })
    .then((res) => res.data);

/** `POST /api/auth/verify-password` */
export const verifyPassword = ({ password, email }) =>
  apiClient.post('/auth/verify-password', { password, email }).then((res) => res.data);

/** `POST /api/auth/set-password` or `POST /api/auth/change-password` */
export const changePassword = ({ new_password, current_password }) =>
  apiClient.post('/auth/change-password', { new_password, current_password }).then((res) => res.data);

export const setPassword = changePassword;

/** `POST /api/auth/forgot-password` */
export const forgotPassword = ({ email }) =>
  apiClient.post('/auth/forgot-password', { email }).then((res) => res.data);

/** `POST /api/auth/reset-password` */
export const resetPassword = ({ email, otp, new_password }) =>
  apiClient.post('/auth/reset-password', { email, otp, new_password }).then((res) => res.data);
