import { api } from '../../app/api'
import { loggedIn } from './authSlice'

const startSession = (role) => async ({ remember }, { dispatch, queryFulfilled }) => {
  try {
    const { data } = await queryFulfilled
    dispatch(loggedIn({ token: data.access_token, role, remember }))
  } catch {
    // The login form shows the error
  }
}

const post = (url) => (body) => ({ url, method: 'POST', body })

export const authApi = api.injectEndpoints({
  endpoints: (build) => ({
    requestOtp: build.mutation({ query: post('/auth/otp/request') }),
    verifyOtp: build.mutation({ query: post('/auth/otp/verify'), onQueryStarted: startSession('user') }),
    khataLogin: build.mutation({ query: post('/auth/khata/login'), onQueryStarted: startSession('user') }),
    adminLogin: build.mutation({ query: post('/auth/admin/login'), onQueryStarted: startSession('admin') }),
    getAdmin: build.query({ query: () => '/auth/admin/me' }),
  }),
})

export const {
  useRequestOtpMutation,
  useVerifyOtpMutation,
  useKhataLoginMutation,
  useAdminLoginMutation,
  useGetAdminQuery,
} = authApi
