import { api } from '../../app/api'

export const customersApi = api.injectEndpoints({
  endpoints: (build) => ({
    getCustomerStats: build.query({ query: () => '/users/stats', providesTags: ['Users', 'Companies'] }),
    getUsers: build.query({ query: (params) => ({ url: '/users', params }), providesTags: ['Users'] }),
    createUser: build.mutation({
      query: (body) => ({ url: '/users', method: 'POST', body }),
      invalidatesTags: ['Users', 'Companies'],
    }),
    updateUser: build.mutation({
      query: ({ id, ...body }) => ({ url: `/users/${id}`, method: 'PATCH', body }),
      invalidatesTags: ['Users', 'Companies'],
    }),
    getCompanies: build.query({ query: () => '/companies', providesTags: ['Companies'] }),
    createCompany: build.mutation({
      query: (body) => ({ url: '/companies', method: 'POST', body }),
      invalidatesTags: ['Companies', 'Khata'],
    }),
    updateCompany: build.mutation({
      query: ({ id, ...body }) => ({ url: `/companies/${id}`, method: 'PATCH', body }),
      invalidatesTags: ['Companies', 'Khata', 'Users'],
    }),
    requestKhataAccount: build.mutation({
      query: (body) => ({ url: '/companies/request', method: 'POST', body }),
    }),
  }),
})

export const {
  useGetCustomerStatsQuery,
  useGetUsersQuery,
  useCreateUserMutation,
  useUpdateUserMutation,
  useGetCompaniesQuery,
  useCreateCompanyMutation,
  useUpdateCompanyMutation,
  useRequestKhataAccountMutation,
} = customersApi
