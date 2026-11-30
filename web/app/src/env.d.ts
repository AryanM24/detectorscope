/// <reference types="vite/client" />
declare module "mammoth/mammoth.browser" {
  export function extractRawText(input: { arrayBuffer: ArrayBuffer }): Promise<{ value: string }>
}
interface ImportMetaEnv { readonly VITE_SPACE?: string }
