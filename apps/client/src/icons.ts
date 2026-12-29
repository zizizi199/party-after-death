const files = import.meta.glob<string>('./assets/icons/*.webp', { eager: true, import: 'default', query: '?url' });
export const icon = (n: string) => files[`./assets/icons/${n}.webp`]!;
