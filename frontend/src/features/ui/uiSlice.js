import { createSlice, nanoid } from '@reduxjs/toolkit'

const uiSlice = createSlice({
  name: 'ui',
  initialState: { toasts: [] },
  reducers: {
    toastAdded: (state, { payload }) => {
      state.toasts = [...state.toasts, payload].slice(-3)
    },
    toastRemoved: (state, { payload }) => {
      state.toasts = state.toasts.filter((t) => t.id !== payload)
    },
  },
})

export const { toastRemoved } = uiSlice.actions

/** dispatch(notify('Saved!')) or dispatch(notify('Oops', 'error')) */
export const notify = (message, type = 'success') => (dispatch) => {
  const id = nanoid()
  dispatch(uiSlice.actions.toastAdded({ id, message, type }))
  setTimeout(() => dispatch(toastRemoved(id)), 4500)
}

export default uiSlice.reducer
