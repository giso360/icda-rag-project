# ICDA: How to Run

> Want the big picture first (architecture, pipeline, statuses, API, dashboard, next steps)? 
Open the [project overview](docs/index.html) in your browser. It is a standalone page: download or clone the repo and double-click `docs/index.html`.

## 1. Prerequisites
- Docker Desktop (Windows/macOS) or Docker Engine + Compose v2 (Linux)
- Free ports: 5678 (n8n), 3000 (dashboard), 8000 (API), 5432 (Postgres), 6333/6334 (Qdrant)
- Keys: an OpenAI API key, a Gemini API key, and a Google OAuth client (id + secret) with the Sheets and Gmail APIs enabled

## 2. Get the code
```sh
git clone https://github.com/giso360/icda-project.git
cd icda-project
```

## 3. Configure `.env`
```sh
cp .env.example .env        # Windows: copy .env.example .env
```
Fill in:

| Variable | Used for |
|---|---|
| `OPENAI_API_KEY` | document enrichment (`/app/doc-ingestion/enrich`) |
| `GEMINI_API_KEY` | image reading, analysis and embeddings in n8n (also the fallback model Gemini 3.1 Flash-Lite when the main calls still fail after 3 backoff retries) |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Google Sheets and Gmail in n8n |
| `NOTIFICATION_EMAIL` | the "To" address of the notification email |
| `ICDA_CLOUD_DB_URL` | URL of your Google Sheet `ICDA_CLOUD_DB` (see step 4) |
| `N8N_ENCRYPTION_KEY` | optional; leave empty to use the default |

In your Google OAuth app allow the redirect URI `http://localhost:5678/rest/oauth2-credential/callback`.
`.env` is git-ignored: never commit it.

## 4. Create the Google Sheet
1. In the root of your Google Drive create a folder named `ICDA`.
2. Upload `ICDA_CLOUD_DB.xlsx` (from the project root) into it.
3. Open the file in Google Sheets (double-click; if Drive shows it as an Excel file, use **File > Save as Google Sheets**) and copy the URL from the browser address bar. The sheet tab must stay named `ICDA_DB`.
4. Paste the URL into `.env` as `ICDA_CLOUD_DB_URL`.
Use the same Google account that you sign in with in n8n.

## 5. Start
| OS | Command |
|---|---|
| macOS / Linux | `./startup.sh` |
| Windows (cmd or double-click) | `.\startup.bat` |
| Windows (PowerShell) | `.\startup.ps1` |

It builds the images, starts every service, waits for the API and prints the URLs.
Without the scripts: `docker compose up -d --build`.

## 6. One-time steps in n8n (http://localhost:5678)
1. If n8n shows a setup screen, create the owner account.
2. Open **Credentials**. Postgres, Gemini and Qdrant are already created. Click **Sign in with Google** on **Google Sheets account** and **Gmail account**.
3. First open the sub-workflow **ICDA222_SUB** and publish it. **ICDA222** calls it for every document, so it must be published before the main workflow.
4. Open the workflow **ICDA222** and publish it (it is imported unpublished; its schedule trigger runs every 30 seconds).

Credentials are created from `.env` on every start. A wiped n8n volume means repeating step 6.

## 7. Use it
- A few sample documents are already in `files/incoming_docs/`, so they are processed as soon as the workflow is published. To add more, drop PDF, DOCX or TXT files into `files/incoming_docs/`, or use **Upload documents** on the dashboard's Knowledge base tab.
- Watch progress at http://localhost:3000.
- Open the cloud Excel file (the Google Sheet whose URL you set as `ICDA_CLOUD_DB_URL` in `.env`) to see the processed documents appear in the `ICDA_DB` tab.
- Check the email account set as `NOTIFICATION_EMAIL` in `.env` for the notification message sent for each document.

| Service | URL |
|---|---|
| Dashboard | http://localhost:3000 |
| n8n | http://localhost:5678 |
| API (Swagger UI) | http://localhost:8000/docs |
| Qdrant UI | http://localhost:6333/dashboard |
| PostgreSQL | `localhost:5432`, db/user `n8n` |

## 8. Stop
| OS | Command | Effect |
|---|---|---|
| macOS / Linux | `./shutdown.sh` | exports the n8n workflows into `workflows/`, then **wipes all data** |
| Windows | `.\shutdown.bat` | same |
| any | `docker compose down` | stops, **keeps** data |

Options: `-y` / `-Yes` skips the confirmation, `--no-save` / `-NoSave` skips the workflow export.
On Windows always type `.\shutdown.bat` (a bare `shutdown` runs Windows' own command).

## If something does not start
- `docker compose logs n8n` shows `[credentials] skipping ...` for any key missing in `.env`; fix `.env` and run `docker compose up -d`.
- Windows script blocked: `powershell -ExecutionPolicy Bypass -File .\startup.ps1`.
