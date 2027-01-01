import { useMutation, useQueryClient } from '@tanstack/react-query'

/** Saves something, then reloads whatever is on screen. Any record can affect any figure. */
export function useSave<Input, Result>(save: (input: Input) => Promise<Result>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: save,
    onSuccess: () => {
      void queryClient.invalidateQueries()
    },
  })
}

/** Deletes a record, then reloads everything except that record's own page. */
export function useRemove(kind: string, remove: (id: number) => Promise<void>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: remove,
    onSuccess: (_, id) => {
      void queryClient.invalidateQueries({
        predicate: ({ queryKey }) => !(queryKey[0] === kind && queryKey[1] === id),
      })
    },
  })
}
