import { api } from '../../app/api'

// An order can change the Khata balance and today's sales, so those are refreshed too
const AFFECTED = ['Orders', 'Me', 'Khata', 'Companies']

export const ordersApi = api.injectEndpoints({
  endpoints: (build) => ({
    placeOrder: build.mutation({
      query: (body) => ({ url: '/orders', method: 'POST', body }),
      invalidatesTags: AFFECTED,
    }),
    getMyOrders: build.query({ query: () => '/orders/mine', providesTags: ['Orders'] }),
    getMyOrder: build.query({ query: (id) => `/orders/mine/${id}`, providesTags: ['Orders'] }),
    cancelMyOrder: build.mutation({
      query: (id) => ({ url: `/orders/mine/${id}/cancel`, method: 'POST' }),
      invalidatesTags: AFFECTED,
    }),
    getOrderCounts: build.query({ query: () => '/orders/counts', providesTags: ['Orders'] }),
    getLiveOrders: build.query({ query: () => '/orders/live', providesTags: ['Orders'] }),
    getUserOrders: build.query({ query: (userId) => `/orders/user/${userId}`, providesTags: ['Orders'] }),
    changeOrderStatus: build.mutation({
      query: ({ id, status }) => ({ url: `/orders/${id}/status`, method: 'PATCH', body: { order_status: status } }),
      invalidatesTags: AFFECTED,
    }),
  }),
})

export const {
  usePlaceOrderMutation,
  useGetMyOrdersQuery,
  useGetMyOrderQuery,
  useCancelMyOrderMutation,
  useGetOrderCountsQuery,
  useGetLiveOrdersQuery,
  useGetUserOrdersQuery,
  useChangeOrderStatusMutation,
} = ordersApi
