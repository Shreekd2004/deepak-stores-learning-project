# Runbook: Site Outage

**Symptom:** uptime check alerts; the site returns 5xx or is unreachable.

1. Check whether the VPS is reachable: `ssh deploy@<vps-ip>`.
   - Not reachable: check the hosting provider status page; reboot from the
     provider console if needed.
2. Check container state: `docker compose -f docker-compose.yml -f docker-compose.prod.yml ps`.
   - A container is down/restarting: check `docker compose logs <service>`.
3. Check the proxy: `docker compose logs proxy` for TLS or upstream errors.
4. Check disk space: `df -h` — full disks break PostgreSQL, RabbitMQ, and
   nginx. Free space or resize the volume.
5. Check certificates: TLS expiry breaks HTTPS only. Renew per
   [deployment.md](../deployment.md) §2, restart `deepak-stores-proxy`.
6. If caused by a bad deployment, roll back per [deployment.md](../deployment.md) §4.
7. After recovery, verify `/health`, the public catalogue, order creation,
   and staff login (release checklist step 5).
