const ISO_DATE_PREFIX_REGEX = /^(\d{4})-(\d{2})-(\d{2})/;

/**
 * Chuyển chuỗi ngày ISO (YYYY-MM-DD hoặc YYYY-MM-DDTHH:mm:ss...) sang DD/MM/YYYY
 * bằng tách chuỗi thuần, không dùng new Date() để an toàn tuyệt đối trong Server Component Next.js 16.
 */
export function formatIsoDateDdMmYyyy(
  iso: string | null | undefined
): string | null {
  if (!iso) {
    return null;
  }
  const match = iso.trim().match(ISO_DATE_PREFIX_REGEX);
  if (!match) {
    return null;
  }
  const [, year, month, day] = match;
  return `${day}/${month}/${year}`;
}

export function formatIsoDateRange(
  startIso: string | null | undefined,
  endIso: string | null | undefined
): string | null {
  const startFormatted = formatIsoDateDdMmYyyy(startIso);
  const endFormatted = formatIsoDateDdMmYyyy(endIso);

  if (startFormatted && endFormatted) {
    return `${startFormatted} – ${endFormatted}`;
  }
  if (startFormatted) {
    return `Từ ${startFormatted}`;
  }
  if (endFormatted) {
    return `Đến ${endFormatted}`;
  }
  return null;
}

export function extractValidIsoDate(
  iso: string | null | undefined
): string | undefined {
  if (!iso) {
    return undefined;
  }
  const trimmed = iso.trim();
  if (!ISO_DATE_PREFIX_REGEX.test(trimmed)) {
    return undefined;
  }
  return trimmed;
}