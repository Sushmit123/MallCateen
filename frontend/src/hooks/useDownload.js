import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'

import { API_URL } from '../app/api'
import { notify } from '../features/ui/uiSlice'
import { errorText } from '../utils/errors'

/** Downloads a protected file: const [download, busy] = useDownload() */
export function useDownload() {
  const token = useSelector((state) => state.auth.token)
  const dispatch = useDispatch()
  const [busy, setBusy] = useState(false)

  const download = async (path, filename, params = {}) => {
    setBusy(true)
    try {
      const response = await fetch(`${API_URL}${path}?${new URLSearchParams(params)}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!response.ok) throw { data: await response.json().catch(() => null) }
      const link = document.createElement('a')
      link.href = URL.createObjectURL(await response.blob())
      link.download = filename
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 10000)
    } catch (error) {
      dispatch(notify(errorText(error instanceof TypeError ? { status: 'FETCH_ERROR' } : error), 'error'))
    } finally {
      setBusy(false)
    }
  }
  return [download, busy]
}
