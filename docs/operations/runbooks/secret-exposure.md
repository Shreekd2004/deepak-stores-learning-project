# Runbook: Accidental Secret Exposure

**Symptom:** a secret (JWT key, database password, API token, private key)
was committed to git, printed in logs, or otherwise exposed.

1. **Rotate immediately.** Assume any exposed secret is compromised:
   - `JWT_SECRET_KEY`: generate a new one and redeploy. All existing login
     sessions are invalidated — that is expected.
   - Database / RabbitMQ passwords: change them, update `.env` on the VPS,
     restart the stack.
   - Cloud/API tokens: revoke at the provider and issue new ones.
2. If committed to git: rotate FIRST, then remove the secret from history
   (git-filter-repo or BFG) and force-push only with the whole team's
   awareness. Rotating is the fix; history removal is hygiene.
3. Scrub the secret from logs: truncated copies in `docker compose logs` are
   ephemeral, but log archives the secret reached must be deleted or
   restricted.
4. Record what was exposed, when, where, and the rotation time. Review how
   it happened (missing `.gitignore`, debug logging, copy-paste) and fix the
   process so it does not recur.
