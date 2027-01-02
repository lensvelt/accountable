import { useQuery } from '@tanstack/react-query'
import { request } from './client'

export type Me = { email: string; name: string; initials: string }

/** Who is signed in. Each person has their own store of replies, so this never changes. */
export const useMe = () =>
  useQuery({ queryKey: ['me'], queryFn: () => request<Me>('GET', '/me'), staleTime: Infinity })
