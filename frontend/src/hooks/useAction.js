import { useCallback } from 'react'
import { useDispatch } from 'react-redux'

import { notify } from '../features/ui/uiSlice'
import { errorText } from '../utils/errors'

/**
 * Runs a mutation and shows a toast for the result.
 *   const run = useAction()
 *   if (await run(saveItem(data), 'Saved!')) close()
 */
export function useAction() {
  const dispatch = useDispatch()
  return useCallback(
    async (mutation, successMessage) => {
      try {
        const data = await mutation.unwrap()
        if (successMessage) dispatch(notify(successMessage))
        return data ?? true
      } catch (error) {
        dispatch(notify(errorText(error), 'error'))
        return null
      }
    },
    [dispatch],
  )
}
