import { api } from '../../app/api'

export const menuApi = api.injectEndpoints({
  endpoints: (build) => ({
    getMenu: build.query({ query: () => '/menu', providesTags: ['Menu'] }),
    getAdminMenu: build.query({ query: () => '/menu/admin', providesTags: ['Menu'] }),
    createMenuItem: build.mutation({
      query: (body) => ({ url: '/menu', method: 'POST', body }),
      invalidatesTags: ['Menu'],
    }),
    updateMenuItem: build.mutation({
      query: ({ id, ...body }) => ({ url: `/menu/${id}`, method: 'PATCH', body }),
      invalidatesTags: ['Menu'],
    }),
    deleteMenuItem: build.mutation({
      query: (id) => ({ url: `/menu/${id}`, method: 'DELETE' }),
      invalidatesTags: ['Menu'],
    }),
    adjustPrices: build.mutation({
      query: (body) => ({ url: '/menu/bulk-price', method: 'POST', body }),
      invalidatesTags: ['Menu'],
    }),
  }),
})

export const {
  useGetMenuQuery,
  useGetAdminMenuQuery,
  useCreateMenuItemMutation,
  useUpdateMenuItemMutation,
  useDeleteMenuItemMutation,
  useAdjustPricesMutation,
} = menuApi
