# TOMC

TOMC is a self-hosted visual workspace for boards, notes, tables, formulas, charts, media, PDF objects, comments, and multiplayer sessions.

This repository is the clean self-host build. It does not include the hosted Telegram bot, hosted invite administration, storage quotas, the marketing `/home` page, or the plugin SDK/store.

## Quick Start

Windows PowerShell:

```powershell
.\scripts\start.ps1
```

macOS / Linux:

```bash
bash scripts/start.sh
```

The start script creates `app/.env` on first run, generates temporary admin credentials, and prints:

- Board URL: `http://127.0.0.1:4173/`
- Admin URL: `http://127.0.0.1:4173/admin`
- Admin username and password

Keep `app/.env` private. It is ignored by git.

## What Is Included

- Board editor with notes, text, shapes, ink, tables, frames, media, PDF blocks, comments, assignments, formulas, ranges, charts, and links between boards.
- Local workspace storage under `app/projects/workspaces/`.
- Template boards under `app/templates/`.
- Read-only diagnostics admin panel for health, resources, client errors, and tool usage.
- Direct board sharing links for view/edit access.

## What Is Not Included

- Telegram bot or Telegram-bound invites.
- Hosted user account management.
- Hosted storage quotas and per-member upload limits.
- Plugin SDK, plugin browser/store, Poker plugin, or community plugin registry.
- Marketing/tutorial site assets.

Unknown plugin objects imported from another `.tomc` file are rendered as a clear missing-plugin placeholder instead of crashing the board.

## Configuration

`app/.env` supports the most useful local settings:

```env
BOARD_HOST=127.0.0.1
BOARD_PORT=4173
TOMC_ADMIN_BOOTSTRAP_USERNAME=owner
TOMC_ADMIN_BOOTSTRAP_PASSWORD=change-me
TOMC_SELFHOST_WORKSPACE_ID=selfhost
TOMC_MAX_ASSET_UPLOAD_BYTES=78643200
```

`TOMC_MAX_ASSET_UPLOAD_BYTES` limits a single upload payload. The self-host build does not include hosted member storage quotas.

## Data Locations

- Board/workspace data: `app/projects/workspaces/`
- Workspace uploads: `app/assets/uploads/workspaces/`
- Diagnostics: `app/diagnostics/`
- Admin database: `app/admin.db`

These runtime paths are ignored by git.

## License

TOMC is licensed under AGPL-3.0-only. See `LICENSE`.
