/** Only allow same-application absolute paths after authentication. */
export function getSafeRedirectPath(value: string | null | undefined): string {
  if (
    !value ||
    !value.startsWith("/") ||
    value.startsWith("//") ||
    /[\u0000-\u001f\\]/.test(value)
  ) {
    return "/";
  }

  return value;
}
