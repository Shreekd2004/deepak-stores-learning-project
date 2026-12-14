# Accessibility, Mobile, and Security Review (Phase 6, 2026-10-04)

Scope: smoke-level automated/static checks as part of Phase 6. This does not
replace the manual acceptance testing in quality-and-operations.md — an
iPhone-sized viewport pass, slow-network check, keyboard-only navigation,
and a screen-reader smoke test must still be performed against the deployed
staging site before launch.

## Accessibility

- All 7 `<img>` usages in `frontend/src/pages` carry `alt` attributes.
- All 61 form controls in pages/components are paired with `<label>`,
  `htmlFor`, or `aria-label` (105 label-related matches across the source).
- Layout is responsive via Tailwind utility classes introduced in Phase 2;
  the mobile pass against staging is still pending (see above).
- Pending manual checks: keyboard-only checkout flow, screen-reader smoke
  test, focus visibility on modals/dropdowns.

## Security checks implemented in code (this phase)

- Security headers middleware on every API response:
  `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`,
  `Referrer-Policy: strict-origin-when-cross-origin`.
- OpenAPI docs (/docs, /redoc, /openapi.json) are disabled when
  `ENVIRONMENT=production`.
- CORS origins now come from the `CORS_ORIGINS` environment variable instead
  of a hardcoded development origin; production sets only the real domain.
- Edge proxy adds HSTS and restricts TLS to 1.2/1.3
  (`deploy/nginx/default.conf`).
- `client_max_body_size 10m` on both proxies matches `MAX_UPLOAD_SIZE_BYTES`.

## Security items confirmed from earlier phases

- Rate limiting on public/auth endpoints (slowapi, Phase 5).
- Honeypot anti-spam on public forms, upload type/size validation, role-based
  authorisation with tests, audit logging (Phase 5.5).
- Passwords hashed; secrets only via environment; `.env` not committed.

## Known limitations (documented, not blockers for a learning deployment)

- Uploads have no malware scanning; do not let staff download unknown files
  without local scanning (technical-design.md).
- Error tracking (Sentry) intentionally deferred until after first deploy.
- Staff list endpoints remain unpaginated (known debt in technical-design.md);
  should be addressed before real production traffic.
