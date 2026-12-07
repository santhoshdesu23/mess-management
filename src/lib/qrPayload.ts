const QR_PREFIX = 'MAJESTIC-MESS:PASS:';
const QR_PATTERN = /^MAJESTIC-MESS:PASS:([A-Z0-9]{4,24})$/;

/**
 * Generates an opaque student meal pass QR payload containing only the
 * stable student identifier (no personal details such as name, email, or phone).
 */
export function buildStudentQrPayload(studentId: string): string {
  return `${QR_PREFIX}${studentId.trim().toUpperCase()}`;
}

export function parseStudentQrPayload(rawPayload: string): {
  valid: boolean;
  studentId?: string;
} {
  const normalized = rawPayload.trim().toUpperCase();
  const match = QR_PATTERN.exec(normalized);
  if (!match) {
    return { valid: false };
  }
  return { valid: true, studentId: match[1] };
}
