import { api } from '../../app/api'

export const profileApi = api.injectEndpoints({
  endpoints: (build) => ({
    getMe: build.query({ query: () => '/me', providesTags: ['Me'] }),
    updateMe: build.mutation({
      query: (body) => ({ url: '/me', method: 'PATCH', body }),
      invalidatesTags: ['Me'],
    }),
    changeMobile: build.mutation({
      query: (body) => ({ url: '/me/mobile', method: 'POST', body }),
      invalidatesTags: ['Me'],
    }),
    changePassword: build.mutation({ query: (body) => ({ url: '/me/password', method: 'POST', body }) }),
    getMyStatement: build.query({
      query: ({ from, to }) => ({ url: '/me/khata', params: { from_date: from, to_date: to } }),
      providesTags: ['Orders'],
    }),
  }),
})

export const {
  useGetMeQuery,
  useUpdateMeMutation,
  useChangeMobileMutation,
  useChangePasswordMutation,
  useGetMyStatementQuery,
} = profileApi
