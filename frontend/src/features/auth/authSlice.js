import { createSlice } from '@reduxjs/toolkit'

import { readJson } from '../../utils/storage'

const KEY = 'mallbites.session'

// "Remember me" keeps the session in localStorage; otherwise it ends with the browser tab
export function saveSession({ token, role, remember }) {
  clearSession()
  const storage = remember ? localStorage : sessionStorage
  storage.setItem(KEY, JSON.stringify({ token, role }))
}

export function clearSession() {
  localStorage.removeItem(KEY)
  sessionStorage.removeItem(KEY)
}

const saved = readJson(sessionStorage, KEY) || readJson(localStorage, KEY)

const authSlice = createSlice({
  name: 'auth',
  initialState: { token: saved?.token ?? null, role: saved?.role ?? null },
  reducers: {
    loggedIn: (state, { payload }) => {
      state.token = payload.token
      state.role = payload.role
    },
    loggedOut: (state) => {
      state.token = null
      state.role = null
    },
  },
})

export const { loggedIn, loggedOut } = authSlice.actions
export default authSlice.reducer
