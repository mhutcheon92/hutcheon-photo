// Empty copy slots show a dashed [COPY] marker on the dev server and Vercel previews, never on the live site.
export const showCopySlots = import.meta.env.DEV || process.env.VERCEL_ENV === 'preview';
