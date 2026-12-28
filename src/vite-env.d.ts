/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** URL that receives the contact form as a JSON POST (Formspree, your API, ...). */
  readonly VITE_CONTACT_ENDPOINT?: string;
}
