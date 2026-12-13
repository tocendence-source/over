export const EXTERNAL_REL = "noopener noreferrer";

export function safeHref(href: string) {
  return /^https:\/\/t\.me\/[+\w-]+$/.test(href) ? href : "/";
}
