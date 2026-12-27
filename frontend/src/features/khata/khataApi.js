import { api } from '../../app/api'

export const khataApi = api.injectEndpoints({
  endpoints: (build) => ({
    getKhataSummary: build.query({ query: () => '/khata/summary', providesTags: ['Khata'] }),
    getTransactions: build.query({
      query: (companyId) => `/khata/companies/${companyId}/transactions`,
      providesTags: ['Khata'],
    }),
    addPayment: build.mutation({
      query: ({ companyId, ...body }) => ({ url: `/khata/companies/${companyId}/payments`, method: 'POST', body }),
      invalidatesTags: ['Khata', 'Companies', 'Orders'],
    }),
    previewReceipt: build.query({
      query: (params) => ({ url: '/khata/receipts/preview', params }),
      providesTags: ['Khata'],
    }),
    createReceipt: build.mutation({ query: (body) => ({ url: '/khata/receipts', method: 'POST', body }) }),
    markReceiptSent: build.mutation({
      query: ({ id, channel }) => ({ url: `/khata/receipts/${id}/sent`, method: 'POST', body: { channel } }),
      invalidatesTags: ['Khata'],
    }),
  }),
})

export const {
  useGetKhataSummaryQuery,
  useGetTransactionsQuery,
  useAddPaymentMutation,
  usePreviewReceiptQuery,
  useCreateReceiptMutation,
  useMarkReceiptSentMutation,
} = khataApi
