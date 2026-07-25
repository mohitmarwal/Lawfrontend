// Build-time UI toggle. Vite inlines this at build time, so switching it
// requires a rebuild (npm run build) or restarting npm run dev - it is not
// read live from a running process.
export const NEW_UI = import.meta.env.VITE_NEW_UI === "true";
