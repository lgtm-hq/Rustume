---
title: "Backups"
description: "Recovery guidance for PostgreSQL-backed connected deployments and the operated Rustume Cloud service."
category: operations
order: 20
---

Browser-local resumes should be exported by the user. Connected deployments add server-backed
storage, history, and synchronization; whoever operates that deployment is responsible for backup
protection and recovery.

## Self-hosted connected deployment

For the local compose PostgreSQL service, a basic logical export is:

```bash
docker compose --profile cloud exec -T postgres \
  sh -c 'pg_dump -U "$POSTGRES_USER" "$POSTGRES_DB"' > backup.sql
```

The single quotes make the container's shell expand `POSTGRES_USER` and `POSTGRES_DB` from the
service environment (set from `.env`); the host shell usually doesn't have them.

Store backups off-site, encrypt them appropriately, protect any encryption keys, and test
restoration. Resume content can include sensitive personal data.

### Upgrading the compose PostgreSQL service to a new major version

The compose `postgres` service moved from PostgreSQL 18 to 19. A PostgreSQL major version cannot
start on a data directory written by the previous major, so an existing deployment must be dumped
and restored once. The service now mounts the `rustume_pgdata` volume at `/var/lib/postgresql`
(the official image keeps each major in its own `<major>/docker` subdirectory), so later major
upgrades can use `pg_upgrade` without moving the volume.

> **Warning:** skipping these steps does not fail loudly. PostgreSQL 19 looks for its cluster in a
> new subdirectory, finds none, and initializes an **empty** database. The old data stays on disk
> but the application no longer sees it. Always dump before you upgrade and restore after.

1. With the old stack still running, dump the database and keep the file off the volume:

   ```bash
   docker compose --profile cloud exec -T postgres \
     sh -c 'pg_dump -U "$POSTGRES_USER" -Fc "$POSTGRES_DB"' > rustume-pg18.dump
   ```

2. Stop the stack and remove the old data volume. The previous compose file mounted the volume at
   `/var/lib/postgresql/data`, which the PostgreSQL 18 image does not use as its data directory, so
   the live data may sit in an anonymous volume rather than `rustume_pgdata`. Check the dump is
   complete before deleting anything. The file must be non-empty, and `pg_restore --list` must
   read its whole table of contents without errors. Don't pipe it into `head`, which would hide a
   failure:

   ```bash
   test -s rustume-pg18.dump &&
     docker compose --profile cloud exec -T postgres pg_restore --list \
       < rustume-pg18.dump > /dev/null &&
     echo "dump OK"
   ```

   Only when that prints `dump OK`, remove the old volume:

   ```bash
   docker compose --profile cloud down -v
   ```

3. Pull the new images, start only PostgreSQL, wait for its healthcheck, and restore:

   ```bash
   docker compose --profile cloud up -d --wait postgres
   docker compose --profile cloud exec -T postgres \
     sh -c 'pg_restore -U "$POSTGRES_USER" -d "$POSTGRES_DB" --no-owner' < rustume-pg18.dump
   docker compose --profile cloud up -d
   ```

Verify row counts and sign in before deleting the dump.

## Hosted Rustume Cloud

The hosted service manages database recovery, backup storage, retention policy, and restoration
operations for its operated deployment. Users should still export portable JSON copies before
closing hosted access or when they require an independent archive.

Backups are an operational distinction between hosted and self-hosted use; they are not a product
feature entitlement. See [Cloud Storage](/docs/cloud/storage/) and
[Encryption](/docs/cloud/encryption/).
