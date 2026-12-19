# Install Presales Knowledge Factory

## Prerequisites

Use a terminal on the computer where you want to store the knowledge bases. Install [Git](https://git-scm.com/downloads), [Node.js 24](https://nodejs.org/en/download) with npm, and [uv](https://docs.astral.sh/uv/getting-started/installation/). Open a new terminal after installation and check that each command prints a version.

```sh
git --version
node --version
npm --version
uv --version
```

The first setup needs internet access. uv selects Python 3.12 and can download it if needed. No global Python packages or separate database server are required.

## Install and start

```sh
git clone https://github.com/moabdelmoez/Presales-knowledge-factory.git
cd Presales-knowledge-factory
npm run setup
npm start
```

Run the npm commands from the repository root. Setup installs the dependencies from `frontend/package-lock.json`, checks the TypeScript code, builds the Presales UI into `openkb/web/`, and installs the local OpenKB package with its web dependencies from `uv.lock` in `.venv/`.

1. Open [the app](http://127.0.0.1:7566/) when the terminal says Uvicorn is running. Look for **Presales Knowledge Factory** in the browser title.
2. On a new machine, **No knowledge bases yet** is expected. An existing OpenKB installation under the same user account can supply settings and knowledge bases.
3. To check the backend directly, open [the version endpoint](http://127.0.0.1:7566/api/v1/meta) or [the API explorer](http://127.0.0.1:7566/docs).

Keep the terminal open. Stop the server with Ctrl+C. For subsequent sessions, run `npm start` from the same directory.

## Connect a model

Open **Settings → Model**. Use a model that supports tool calling and that your provider account can access.

| Provider | Model field | API Key | API Base URL |
| --- | --- | --- | --- |
| OpenAI | An enabled model ID, such as the built-in default `gpt-5.4` | OpenAI key | Leave blank |
| OpenRouter | `openrouter/<publisher>/<model>` | OpenRouter key | Leave blank |
| OpenAI-compatible gateway | `openai/<model-id>` | Gateway key | Gateway endpoint, including its API path |

Replace angle-bracket fields with actual IDs. For example, if OpenRouter lists `qwen/qwen4-35b-a3b` for your account, enter `openrouter/qwen/qwen4-35b-a3b`. Choose **Save changes**. Saving stores the settings. Test access by [uploading the sample and asking a question](README.md#try-a-sample-rfp).

OpenKB uses LiteLLM for model access. The PageIndex threshold defaults to 20 pages. PDFs at or above the threshold use the long-document indexing path. Leave `PAGEINDEX_API_KEY` unset for local indexing. Setting it enables PageIndex Cloud processing for long PDFs. The LLM can still receive content during compilation and chat even with local indexing.

## Credentials and storage

The default server listens on `127.0.0.1` and allows local access without a password. Keep it on loopback. Anyone who can access the API can operate on your knowledge bases. This guide covers a single-user local setup.

| Location | Contents |
| --- | --- |
| `~/.config/openkb/global.yaml` | Model defaults, language, page threshold, knowledge base registry |
| `~/.config/openkb/.env` | Provider credentials saved in Settings |
| `~/.config/openkb/kbs/<name>/` | Default folder for a new knowledge base |
| `raw/`, `wiki/`, `.openkb/` inside a knowledge base | Source files, compiled pages, indexes, chat history, local configuration |
| `.env` inside a knowledge base | Per-base credentials, if set |

To change the destination for new bases, use **Settings → General → Knowledge base root**. Changing the root leaves existing files in place. Back up the whole knowledge base directory, including hidden files, and protect the backup like the original documents.

### Optional environment settings

Use **Settings** for normal setup. For server options, copy [.env.example](.env.example) to `.env` at the repository root, uncomment only the variables you need, and restart. Keep this file private.

- `OPENKB_API_TOKEN` enables bearer authentication. Enter the same token in the browser prompt. Keep it separate from your model key.
- `OPENKB_KB_ROOT` overrides the storage root selected in Settings.
- `LLM_API_KEY` and `OPENAI_API_BASE` can supply provider credentials. OpenKB checks a knowledge base's own `.env` first, then the server environment, then global credentials.
- OpenKB copies non-`OPENKB_` entries from the project `.env` into newly created knowledge bases. Keep unrelated secrets out of it. When rotating a key, check existing bases for local copies.

New bases inherit global model settings unless overridden. For per-base changes, select the base and open **Knowledge base settings**. To seed new bases with a fixed configuration, copy [config.yaml.example](config.yaml.example) to `config.yaml` at the project root. Values in this template override global defaults for those bases.

## Update the app

Stop the server, back up your data, then run these commands in the checkout.

```sh
git pull --ff-only
npm run setup
npm start
```

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| `npm` cannot find a script or `uv` is missing | Check your terminal is in the directory with both `package.json` and `pyproject.toml`. Verify the prerequisites above. |
| Port 7566 is busy | Run `npm start -- --port 7567` and open [port 7567](http://127.0.0.1:7567/). |
| The root page returns 404 or shows the upstream interface | Stop the old server. Run `npm run setup`, then `npm start` in this clone. A globally installed `openkb-web` can serve a different build. |
| The browser asks for an access token | Use the server's `OPENKB_API_TOKEN`. The model API key goes in Settings. |
| Upload or chat fails | Check the terminal error, provider model ID, key, available quota, base URL, and per-base overrides. Retry with the small Markdown sample. |
| The upload area is empty | Choose the base in the sidebar and select **Documents**. Wait for compilation to finish before switching pages. |

## Development and checks

With `npm start` running on port 7566, run `npm run dev` in a second terminal. Vite serves the frontend at [port 5173](http://localhost:5173/) and proxies `/api` to OpenKB. To update the UI served on port 7566 after edits, run `npm run build` and refresh the browser.

Run the following after setup to install the test tools, inspect CLI commands, and run the checks used in CI.

```sh
uv sync --locked --python 3.12 --extra web --extra dev
uv run --no-sync openkb --help
uv run --no-sync ruff check .
uv run --no-sync ruff format --check .
uv run --no-sync mypy openkb
uv run --no-sync pytest
```

For just the bundled UI and first-run settings checks, run `uv run --no-sync pytest tests/test_presales.py`. These tests do not need provider credentials.
