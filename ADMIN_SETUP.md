# SmartQueue — First Administrator Startup Bootstrap Guide

SmartQueue uses **strict environment-variable startup initialization** to create the initial `ADMIN` account automatically during Spring Boot startup. Public Admin registration and web-based Admin setup endpoints (`/api/auth/setup-admin`, `/api/auth/admin-status`) are disabled by design.

---

## How It Works

1. When Spring Boot starts, `AdminBootstrapRunner` acquires a transaction-safe lock (`GET_LOCK` on MySQL + in-JVM mutex) and checks `users` for any existing `ADMIN` account (`countByRoleIgnoreCase("Admin")`).
2. **If an Admin already exists:** Initialization is skipped immediately. Existing Admin credentials and account details are never overwritten, and the startup environment variables are no longer needed on subsequent restarts.
3. **If no Admin exists and environment variables are missing:** Spring Boot logs a `[SmartQueue Bootstrap ERROR]` startup error and refuses to create any default/hardcoded Admin account.
4. **If no Admin exists and valid environment variables are provided:** The backend creates the initial `ADMIN` account (`role = "Admin"`, `status = "Active"`) and hashes `SMARTQUEUE_ADMIN_PASSWORD` with `BCryptPasswordEncoder` before persisting. Plaintext passwords are never stored or logged.

---

## Required & Optional Environment Variables

| Variable | Required | Rules & Description |
| :--- | :--- | :--- |
| `SMARTQUEUE_ADMIN_EMAIL` | **Yes** (initial setup only) | Valid administrator email address (normalized lowercase). Must not belong to an existing Citizen/Staff user. |
| `SMARTQUEUE_ADMIN_PASSWORD` | **Yes** (initial setup only) | Administrator login password (**minimum 6 characters**). Never hardcode in `application.properties` or commit to Git. |
| `SMARTQUEUE_ADMIN_NAME` | Optional | Display name saved for the initial Admin (defaults to `"System Administrator"`). |
| `SMARTQUEUE_ADMIN_MOBILE` | Optional | 10-digit contact number saved for the initial Admin. |
| `JWT_SECRET` | **Recommended (Production)** | Persistent HMAC-SHA256 signing key (`>= 32` characters) so JWT sessions survive restarts. |

---

## 1. Windows Configuration (Development / Local Server)

### Option A: Current PowerShell Session (Recommended for Initial Setup)
Pass the variables in memory for the first startup only, then clear them from your shell:

```powershell
$env:SMARTQUEUE_ADMIN_EMAIL = "admin@smartqueue.gov.in"
$env:SMARTQUEUE_ADMIN_PASSWORD = "<your-strong-admin-password>"
$env:JWT_SECRET = "<your-32-plus-char-jwt-signing-secret>"

cd backend
.\mvnw.cmd spring-boot:run
```

Once the log confirms `[SmartQueue Bootstrap] Initialized first ADMIN account for email: ...`, remove the sensitive variables from the active PowerShell session:

```powershell
Remove-Item Env:SMARTQUEUE_ADMIN_EMAIL -ErrorAction SilentlyContinue
Remove-Item Env:SMARTQUEUE_ADMIN_PASSWORD -ErrorAction SilentlyContinue
```

### Option B: Windows User/System Environment Variables
For dedicated Windows servers without interactive terminal launch:
1. Open **System Properties → Environment Variables** (or run PowerShell `[Environment]::SetEnvironmentVariable("SMARTQUEUE_ADMIN_EMAIL", "...", "User")`).
2. Set `SMARTQUEUE_ADMIN_EMAIL`, `SMARTQUEUE_ADMIN_PASSWORD`, and `JWT_SECRET`.
3. Restart the terminal/service and launch the Spring Boot JAR.
4. Remove `SMARTQUEUE_ADMIN_PASSWORD` after the first Admin account has been verified in MySQL.

---

## 2. Production Configuration (Linux / systemd / Docker)

> [!CAUTION]
> Never store plaintext `SMARTQUEUE_ADMIN_PASSWORD` or `JWT_SECRET` in `application.properties`, Git repositories, or public Dockerfiles.

### Linux Shell / Temporary Initial Run
```bash
export SMARTQUEUE_ADMIN_EMAIL="admin@smartqueue.gov.in"
export SMARTQUEUE_ADMIN_PASSWORD="<your-strong-admin-password>"
export JWT_SECRET="<your-32-plus-char-jwt-signing-secret>"

java -jar backend-0.0.1-SNAPSHOT.jar
```
After confirming Admin initialization succeeded, `unset SMARTQUEUE_ADMIN_EMAIL SMARTQUEUE_ADMIN_PASSWORD`.

### Linux `systemd` Service (`/etc/smartqueue/smartqueue.env`)
Create a root-owned environment file with strict permissions (`chmod 600`):

```ini
SMARTQUEUE_ADMIN_EMAIL=admin@smartqueue.gov.in
SMARTQUEUE_ADMIN_PASSWORD=<your-strong-admin-password>
JWT_SECRET=<your-32-plus-char-jwt-signing-secret>
```

Reference it inside `/etc/systemd/system/smartqueue.service`:

```ini
[Service]
EnvironmentFile=/etc/smartqueue/smartqueue.env
ExecStart=/usr/bin/java -jar /opt/smartqueue/backend-0.0.1-SNAPSHOT.jar
```

Run `sudo systemctl daemon-reload && sudo systemctl restart smartqueue`, then delete `SMARTQUEUE_ADMIN_PASSWORD` from `/etc/smartqueue/smartqueue.env` once Admin login works.

### Docker / Container Secrets
Inject values via a runtime `.env` file (`--env-file`, excluded via `.gitignore`) or your cloud secrets manager (AWS Secrets Manager, GCP Secret Manager, Azure Key Vault):

```bash
docker run -d \
  --env-file /secure/smartqueue.env \
  -p 8080:8080 \
  smartqueue-backend:latest
```

---

## 3. Verifying Admin Access & Role Behavior

- Open `http://localhost:5173/admin` — only the **Admin Portal Login** form is shown.
- Sign in using your initialized `SMARTQUEUE_ADMIN_EMAIL` and `SMARTQUEUE_ADMIN_PASSWORD`.
- Attempting to log in at `/admin` with Citizen, Staff, or Receptionist credentials returns `401 Unauthorized` (`"Access denied for this portal role."`).
- If `status` in `users` is set to `Inactive`, Admin login rejects with `403 Forbidden` (`"Account is inactive"`).
