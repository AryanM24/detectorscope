type Listener = (msg: string) => void
let listener: Listener | null = null
export const toast = (msg: string) => listener?.(msg)
export const onToast = (fn: Listener) => {
  listener = fn
  return () => { listener = null }
}
