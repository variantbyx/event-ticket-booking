# Redaction & Privacy Audit Log (`prompts/`)

This log documents sensitive values, personal identifiers, external share links, and local paths redacted from the exported AI conversation transcripts in `prompts/`.

---

## 1. Policy Basis

Per the Incubyte **Event Ticket Booking System** assessment guidelines:
> *"You may redact credentials, personal information and local file paths."*

### Categories Redacted
1. **Credentials & Connection Strings:** MongoDB Atlas `mongodb+srv://` URIs, database username, database password, Atlas cluster host, and `JWT_SECRET`.
2. **Personal Information (PII) & External Links:** Personal email address, personal full name, personal GitHub handle, private Google Form URLs, and external ChatGPT/Gemini public share URLs.
3. **Local Filesystem Paths:** Windows user home, project directory, and local IDE app-data paths (`file://`, raw, URL-encoded, and JSON-escaped variants).

---

## 2. File-by-File Redaction Summary

### `prompts/gemini-session-1.md` (`1,044` lines, 19 turns)
- **Redactions Applied:** None required (external share URLs removed from header; generic sample test values such as `lukesh@example.com` inside example snippets are synthetic placeholders).

### `prompts/gemini-session-2.md` (`5,758` lines, 47 turns)
| Placeholder Used | Category | Count | Scope / Locations |
| :--- | :--- | :---: | :--- |
| `[LOCAL_PATH_REDACTED]` | Local Windows project directory & `file://` URIs | 67 | PowerShell terminal prompts, tool outputs, IDE file links |
| `[LOCAL_HOME_REDACTED]` | Local OS user home path placeholder example | 1 | Turn 47 redaction guide snippet |
| `[MONGODB_ATLAS_URI_REDACTED]` | MongoDB Atlas connection string | 5 | Atlas setup & `.env` configuration discussion |
| `[DB_USER_REDACTED]` | Atlas database username | 4 | Atlas configuration steps |
| `[PERSONAL_NAME_REDACTED]` | Personal full name (`git bundle` command example) | 2 | Turn 38 submission example |
| `[GITHUB_USER_REDACTED]` | Personal GitHub handle | 2 | Turn 13 remote repository URL example |
| `[REDACTED]` | Reference marker in redaction explanation | 1 | Turn 19 policy explanation |

### `prompts/gemini-session-3.md` (`68` lines, 1 turn)
- **Redactions Applied:** None required (external share URLs removed from header).

### `prompts/chatgpt-session-4.md` (`480` lines, 14 turns)
| Placeholder Used | Category | Count | Scope / Locations |
| :--- | :--- | :---: | :--- |
| `[PERSONAL_EMAIL_REDACTED]` | Personal email address | 2 | Turn 1 pasted FAQ / Google Form context (plus header note) |

### `prompts/antigravity-session.jsonl` (`778` JSONL entries)
Exported from the conversation JSONL transcript using recursive JSON string sanitization (`json.loads` -> field redaction -> `json.dumps`) so valid JSONL structure and chronological tool/message order remain intact.

| Placeholder Used | Category | Count |
| :--- | :--- | :---: |
| `[LOCAL_PATH_REDACTED]` | Local project directory (`file://`, URL-encoded, raw/escaped) | 520 |
| `[LOCAL_APPDATA_REDACTED]` | Local IDE brain/artifact/scratch paths | 204 |
| `[CHAT_SHARE_LINK_REDACTED]` | External ChatGPT / Google Gemini share URLs | 135 |
| `[MONGODB_ATLAS_URI_REDACTED]` | Full `mongodb+srv://` Atlas URI | 43 |
| `[LOCAL_HOME_REDACTED]` | Local OS user home directory fragments | 27 |
| `[PERSONAL_EMAIL_REDACTED]` | Personal email address | 26 |
| `[DB_PASSWORD_REDACTED]` | MongoDB Atlas database password | 17 |
| `[DB_USER_REDACTED]` | MongoDB Atlas database username | 15 |
| `[GITHUB_USER_REDACTED]` | Personal GitHub handle | 9 |
| `[PERSONAL_NAME_REDACTED]` | Personal full name | 7 |
| `[MONGODB_ATLAS_HOST_REDACTED]` | MongoDB Atlas cluster hostname | 6 |
| `[JWT_SECRET_REDACTED]` | Local development `JWT_SECRET` | 3 |

---

## 3. Public Share Link & Credential Rotation Advisories

1. **Public Share Links:**
   - All external ChatGPT and Google Gemini public share URLs have been removed from the files in `prompts/`.
   - **Recommended Action Before Submitting:** Delete/revoke any active public share links inside your ChatGPT Shared Links and Google Gemini Public Links settings so original unredacted metadata/paths are no longer accessible online.

2. **Credentials Requiring Rotation:**
   - **MongoDB Atlas DB User Password** (`backend/.env`): The password appeared in terminal/error context during local debugging and was captured in the raw IDE transcript before redaction. Rotate the Atlas database user password (or delete and recreate the Atlas DB user) and update `backend/.env` locally (never commit `.env`).
   - **`JWT_SECRET`** (`backend/.env`): Captured in the raw IDE transcript during environment debugging; regenerate a fresh random hex secret locally with `node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"` before deploying live.
