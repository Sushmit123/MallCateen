import { createSlice } from '@reduxjs/toolkit'

import { readJson } from '../../utils/storage'
import { loggedOut } from '../auth/authSlice'

const KEY = 'mallbites.cart'
const MAX_QUANTITY = 50
const empty = { lines: {}, paymentMode: null }

export const saveCart = (cart) => localStorage.setItem(KEY, JSON.stringify(cart))

const saved = readJson(localStorage, KEY)

// lines: { [menuItemId]: { quantity, customization } }. Names and prices always come from the live menu.
const cartSlice = createSlice({
  name: 'cart',
  initialState: saved?.lines ? saved : empty,
  reducers: {
    quantityChanged: ({ lines }, { payload: { id, change } }) => {
      const quantity = Math.min((lines[id]?.quantity ?? 0) + change, MAX_QUANTITY)
      if (quantity > 0) lines[id] = { customization: null, ...lines[id], quantity }
      else delete lines[id]
    },
    customizationChanged: ({ lines }, { payload: { id, customization } }) => {
      if (lines[id]) lines[id].customization = customization
    },
    paymentModeChanged: (state, { payload }) => {
      state.paymentMode = payload
    },
    cartCleared: (state) => {
      state.lines = {}
    },
  },
  extraReducers: (builder) => builder.addCase(loggedOut, () => empty),
})

export const { quantityChanged, customizationChanged, paymentModeChanged, cartCleared } = cartSlice.actions
export default cartSlice.reducer
