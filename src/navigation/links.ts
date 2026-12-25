/**
 * Where a `nextcountry://` link leads. The app has no page to link to: a link that starts it opens
 * the globe, whatever it says, and one that arrives with the app open leaves it where it is.
 */
export function redirectSystemPath({ initial }: { path: string; initial: boolean }): string | null {
  return initial ? '/' : null;
}
