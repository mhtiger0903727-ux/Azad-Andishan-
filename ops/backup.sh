#!/usr/bin/env bash
# Run only from a trusted owner-managed workstation, outside Git.
# Requires the official Supabase CLI and Docker; never run from public CI.
set -euo pipefail
umask 077
: "${AZAD_DB_URL:?Set the dedicated Azad-Andishan connection string locally}"
: "${AZAD_BACKUP_DIR:?Set a private, encrypted directory outside your Git checkout}"
case "$AZAD_DB_URL" in *ouqojodxcipwfmdywmsb*) ;; *) echo 'Wrong project: refusing backup.' >&2; exit 1;; esac
command -v supabase >/dev/null
command -v sha256sum >/dev/null
mkdir -p "$AZAD_BACKUP_DIR"
cd "$AZAD_BACKUP_DIR"
if git rev-parse --is-inside-work-tree >/dev/null 2>&1; then echo 'Backup destination must be outside Git.' >&2; exit 1; fi
out="$(mktemp -d "azad-$(date -u +%Y%m%dT%H%M%SZ)-XXXXXX")"
supabase db dump --db-url "$AZAD_DB_URL" -f "$out/roles.sql" --role-only
supabase db dump --db-url "$AZAD_DB_URL" -f "$out/schema.sql"
supabase db dump --db-url "$AZAD_DB_URL" -f "$out/data.sql" --use-copy --data-only
(cd "$out" && sha256sum roles.sql schema.sql data.sql > SHA256SUMS && sha256sum -c SHA256SUMS)
printf 'Database export checksum complete; media and restoration are separate.\n'
