// Only ever return to a path inside this site.
export const safeNext = (value) => (value && value.startsWith('/') && !value.startsWith('//') ? value : '/');
