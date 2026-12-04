export const ownerLoginAttemptLimit = 5
export const ownerLoginWindowSeconds = 15 * 60

export async function getOwnerLoginClientKey(request, secret) {
  const clientIp = request.headers.get('CF-Connecting-IP') || 'unknown'
  const digest = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(`${secret}:${clientIp}`),
  )

  return Array.from(new Uint8Array(digest), (byte) => (
    byte.toString(16).padStart(2, '0')
  )).join('')
}

export async function getActiveOwnerLoginAttempts(db, clientKey) {
  return db.prepare(`
    SELECT failed_attempts, window_started_at
    FROM owner_login_attempts
    WHERE client_key = ?
      AND window_started_at > unixepoch() - ?
  `).bind(clientKey, ownerLoginWindowSeconds).first()
}

export async function recordOwnerLoginFailure(db, clientKey) {
  await db.prepare(`
    DELETE FROM owner_login_attempts
    WHERE window_started_at <= unixepoch() - ?
  `).bind(ownerLoginWindowSeconds).run()

  return db.prepare(`
    INSERT INTO owner_login_attempts (client_key, failed_attempts, window_started_at)
    VALUES (?, 1, unixepoch())
    ON CONFLICT(client_key) DO UPDATE SET
      failed_attempts = CASE
        WHEN owner_login_attempts.window_started_at <= unixepoch() - ? THEN 1
        ELSE owner_login_attempts.failed_attempts + 1
      END,
      window_started_at = CASE
        WHEN owner_login_attempts.window_started_at <= unixepoch() - ? THEN unixepoch()
        ELSE owner_login_attempts.window_started_at
      END
    RETURNING failed_attempts, window_started_at
  `).bind(
    clientKey,
    ownerLoginWindowSeconds,
    ownerLoginWindowSeconds,
  ).first()
}
