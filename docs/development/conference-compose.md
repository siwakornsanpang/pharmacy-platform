# Local conference services

Keep pharmacy-platform and conference-hub in sibling directories. Run the following from pharmacy-platform. This setup uses mock payments, test email and a development-only OTP. Keep the ports on loopback.

```powershell
docker compose up -d --build --wait
docker compose ps
docker compose stop
```

On the workstation using the local Tailscale override, retain its existing port mapping by using this command.

```powershell
docker compose -f compose.yaml -f compose.tailscale.yaml up -d --build --wait
```

- Open http://localhost:3000/meeting for meetings and http://127.0.0.1:3191/events for conference staff. Pharmacy staff continue to use http://localhost:3001.
- The portal connects to http://conference-api:8080 through pharmacy-network. Leave CONFERENCE_API_URL empty for the default.
- PostgreSQL hosts pharmacy_local and conference_local. The imported conference_portal_archive is a separate snapshot of the old demo portal and has no active service. The init job creates the conference database and login if absent. Migration runs before the API starts and does not seed demo data.
- Keep CONFERENCE_DB_PASSWORD (URL-safe), CONFERENCE_API_SECRET, CONFERENCE_PII_KEY and CONFERENCE_DEMO_PASSWORD in the ignored .env. For a migration, retain the original PG_PASS, API_SECRET, PII_KEY and DEMO_PASSWORD respectively. Changing the environment alone does not rotate existing database passwords.
- API and worker use the Compose-managed pharmacy-platform_conference-files volume at /app/storage. The original conference-central_files volume was retired. The cutover archive conference-files-original.tar and conference-files.sha256 are in the backup directory below. On another host, restore the latest files with numeric ownership before starting the API. Avoid docker compose down -v because it removes the managed files volume and database. The inbox and worker share the API network namespace for loopback-only mock mail. The inbox is available at http://127.0.0.1:8192.
- Keep the original conference-central stack stopped. Do not run both stacks against the same storage. Avoid down -v on either project. Back up both databases and the storage volume before changes. The old database volumes have been retired. The pre-cutover dumps and verified volume archives (pg-source.tar.gz for Conference and pg-portal.tar.gz for the demo portal) are in the local conference-hub/docker-demo/backup-merge-1798140043649 directory. These are point-in-time backups only. Reconcile any writes made after cutover before rolling back.
