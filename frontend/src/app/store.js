import { configureStore, createListenerMiddleware, isAnyOf } from '@reduxjs/toolkit'
import { setupListeners } from '@reduxjs/toolkit/query'

import authReducer, { clearSession, loggedIn, loggedOut, saveSession } from '../features/auth/authSlice'
import cartReducer, { saveCart } from '../features/cart/cartSlice'
import uiReducer from '../features/ui/uiSlice'
import { api } from './api'

const listener = createListenerMiddleware()

listener.startListening({
  matcher: isAnyOf(loggedIn, loggedOut),
  effect: (action, { dispatch }) => {
    if (loggedIn.match(action)) saveSession(action.payload)
    else clearSession()
    dispatch(api.util.resetApiState()) // never show one person's data to the next
  },
})

listener.startListening({
  predicate: (_, now, before) => now.cart !== before.cart,
  effect: (_, { getState }) => saveCart(getState().cart),
})

export const store = configureStore({
  reducer: {
    auth: authReducer,
    cart: cartReducer,
    ui: uiReducer,
    [api.reducerPath]: api.reducer,
  },
  middleware: (getDefault) => getDefault().prepend(listener.middleware).concat(api.middleware),
})

setupListeners(store.dispatch)
