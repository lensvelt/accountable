import { useParams } from 'react-router'

/** The record number in the page's address. 0 never exists, so a mistyped address isn't found. */
export function useRecordId(): number {
  const { id = '' } = useParams()
  return /^\d{1,15}$/.test(id) ? Number(id) : 0
}
