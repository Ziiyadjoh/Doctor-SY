# Authentication setup

Authentication is enabled by default, including in development. Set `AUTH_ENFORCED=false` only during an isolated local migration. Production always enforces authentication.

Packaged builds exclude `.env` files. Provide `PGPASSWORD` and `AUTH_JWT_SECRET` through the environment used to launch Electron; the database connection also needs `PGUSER`, `PGHOST`, `PGDATABASE`, and `PGPORT`. Keep these values out of Git and installer files.

1. Add a random `AUTH_JWT_SECRET` of at least 32 characters to `backend/.env`. Keep it private and never commit that file.
2. Set the initial admin credentials for one command in PowerShell, then remove them from the process environment:

   ```powershell
   $env:INITIAL_ADMIN_USERNAME = Read-Host "Initial admin username"
   $securePassword = Read-Host "Initial admin password (12+ characters)" -AsSecureString
   $env:INITIAL_ADMIN_PASSWORD = [Net.NetworkCredential]::new("", $securePassword).Password
   node backend/setup-admin.js
   Remove-Item Env:INITIAL_ADMIN_USERNAME, Env:INITIAL_ADMIN_PASSWORD
   ```

   `setup-admin.js` creates the first admin only; it refuses to overwrite or create a second initial admin.
3. Sign in with that account. Create receptionist accounts as `staff` using `POST /admin/users` with a username, a 12–128 character password, and role `staff`. The admin user endpoints can list and deactivate accounts.
4. Keep `AUTH_ENFORCED=true` in `backend/.env`. Deactivation increments the account token version and immediately invalidates its sessions.

The setup command stores only a bcrypt password hash. Do not put passwords in source files, command history, or committed environment examples.
