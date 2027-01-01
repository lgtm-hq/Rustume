#!/usr/bin/env bash
# Run Vitest with coverage for the documentation site.
# SPDX-License-Identifier: AGPL-3.0-only
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../../.." && pwd)"
SITE_DIR="${ROOT}/apps/site"

cd "${SITE_DIR}"

if ! command -v bun >/dev/null 2>&1; then
	echo "test.sh: bun is required" >&2
	exit 1
fi

bun install --frozen-lockfile
bun run test "$@"
