import { api } from '../../app/api'

export const analyticsApi = api.injectEndpoints({
  endpoints: (build) => ({
    getDashboard: build.query({ query: () => '/analytics/dashboard', providesTags: ['Orders', 'Khata'] }),
    getAnalytics: build.query({
      query: (range) => ({ url: '/analytics', params: { range } }),
      providesTags: ['Orders'],
    }),
  }),
})

export const { useGetDashboardQuery, useGetAnalyticsQuery } = analyticsApi
