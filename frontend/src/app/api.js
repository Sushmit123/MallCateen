import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react'

import { loggedOut } from '../features/auth/authSlice'

export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api'

const rawQuery = fetchBaseQuery({
  baseUrl: API_URL,
  prepareHeaders: (headers, { getState }) => {
    const { token } = getState().auth
    if (token) headers.set('Authorization', `Bearer ${token}`)
    return headers
  },
})

const baseQuery = async (args, store, extra) => {
  const tokenUsed = store.getState().auth.token
  const result = await rawQuery(args, store, extra)
  // Session expired or account blocked: go back to login (unless the user already logged in again)
  if (result.error?.status === 401 && tokenUsed && tokenUsed === store.getState().auth.token) {
    store.dispatch(loggedOut())
  }
  return result
}

// Each feature adds its own endpoints with api.injectEndpoints()
export const api = createApi({
  baseQuery,
  tagTypes: ['Me', 'Menu', 'Orders', 'Settings', 'Companies', 'Users', 'Khata'],
  refetchOnReconnect: true,
  endpoints: () => ({}),
})
