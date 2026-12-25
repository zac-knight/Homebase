<p align="center">
  <img src="docs/assets/banner.svg" alt="Homebase: your bookmarks on a new tab, with an assistant that runs on your own computer" width="100%">
</p>

<p align="center">
  <a href="https://github.com/zac-knight/Homebase/actions/workflows/ci.yml"><img src="https://github.com/zac-knight/Homebase/actions/workflows/ci.yml/badge.svg" alt="CI status"></a>
  <img src="https://img.shields.io/badge/Chrome-Manifest%20V3-1d5fbf" alt="Chrome Manifest V3">
  <img src="https://img.shields.io/badge/TypeScript-React%20%C2%B7%20Vite%20%C2%B7%20Tailwind-1d5fbf" alt="TypeScript, React, Vite, Tailwind">
  <img src="https://img.shields.io/badge/Local%20AI-Ollama%20%C2%B7%20qwen3%3A8b-1d5fbf" alt="Local AI with Ollama and qwen3:8b">
  <img src="https://img.shields.io/badge/Python-FastAPI%20(optional)-1d5fbf" alt="Optional Python FastAPI server">
</p>

<p align="center">
  <a href="#ask-your-bookmarks">Ask your bookmarks</a> ·
  <a href="#the-new-tab-page">The page</a> ·
  <a href="#themes">Themes</a> ·
  <a href="#quick-start">Quick start</a> ·
  <a href="#how-good-is-it">Evaluation</a> ·
  <a href="#how-it-works">How it works</a> ·
  <a href="#privacy">Privacy</a>
</p>

<br>

Homebase replaces Chrome's new tab page with a calm home for your bookmarks, and adds an assistant
you can ask in plain words: find a page by what it was about, tidy your folders, or pick up where
you left off. The assistant runs on your own computer through [Ollama](https://ollama.com), so
your bookmarks and history are not sent to an AI service, and nothing changes until you approve it.

<p align="center">
  <img src="docs/assets/screenshots/demo.webp" alt="Animated tour: the home page opens with flowing blue ribbons, the bookmark cards open, and the chat answers a question about the most used bookmarks" width="86%">
</p>

## Ask your bookmarks

| You can say | What happens |
| --- | --- |
| “something about making bread” | Searches by words and by meaning |
| “What are my top 3 bookmarks?” or “What have I never opened?” | Reads your usage, kept on this device |
| “Clean up my duplicate bookmarks” | Suggests removing the spare copies |
| “Move Interrail passes into Travel” | Suggests the change, showing before and after |
| “Where was I yesterday?” | Looks at open, closed and visited pages, and can reopen them as a tab group |

<table>
  <tr>
    <td width="50%" valign="top"><img src="docs/assets/screenshots/chat.png" alt="Chat answering with the three most used bookmarks, then listing recent pages with a button to open them as a tab group"></td>
    <td width="50%" valign="top"><img src="docs/assets/screenshots/chat-tidy.png" alt="Chat suggesting a move and a rename, each with Approve and Dismiss buttons"></td>
  </tr>
  <tr>
    <td align="center"><sub><b>Ask, then see how it got there</b><br>“Show your working” lists each step</sub></td>
    <td align="center"><sub><b>Suggestions, not actions</b><br>Nothing moves until you press Approve</sub></td>
  </tr>
</table>

The safeguards are in the code, not just in the instructions given to the model:

- **Nothing changes without you.** Moves, renames and removals appear as cards to approve or
  dismiss, each with Undo. Only a spare copy of a page can be removed.
- **Change tools only when you ask.** They are offered only when your own words ask for a change.
- **Links come from your library.** The links under an answer are taken from tool results, never
  from text the model wrote.
- **History is your call.** “Where was I?” needs a button press and Chrome's permission, and you
  can stop sharing at any time.

## The new tab page

<p align="center">
  <img src="docs/assets/screenshots/home.png" alt="The new tab page in dark mode with blue ribbons: greeting, search bar, favourites, recent pages and bookmarks" width="92%">
</p>

- **Greeting and search** in the middle. <kbd>⌘K</kbd>, <kbd>Ctrl K</kbd> or <kbd>/</kbd> opens a
  command palette that forgives typos and can also search the web.
- **Favourites** you can drag into the order you like.
- **Bookmarks**, one folder at a time: paste a link to add one, rename, remove with undo, sort, or
  open a whole folder as a tab group.
- **Pick up where you left off:** recently closed tabs and pages, once you allow it.
- **Insights:** what you use, what is gathering dust, when you browse, and exact duplicates.
- **Small extras:** a weather chip (on by default) and an optional clock.

<table>
  <tr>
    <td width="50%" valign="top"><img src="docs/assets/screenshots/insights.png" alt="Insights: a chart of the most used bookmarks, shown one step at a time"></td>
    <td width="50%" valign="top"><img src="docs/assets/screenshots/settings.png" alt="Settings: choosing a theme like outfits from a wardrobe, with Smooth Elegance selected"></td>
  </tr>
  <tr>
    <td align="center"><sub><b>Insights</b>, one question at a time</sub></td>
    <td align="center"><sub><b>Settings</b>, a wardrobe of themes</sub></td>
  </tr>
</table>

## Themes

There are **29 themes**, in light and dark, each with its own moving background that also plays as
the opening animation. The pictures above use **Smooth Elegance** in dark mode, with a blue accent
and flowing ribbons. Pick a theme in three steps (colour, light or dark, backdrop), then adjust the
accent, cards, corners, typeface and how much moves. With “reduce motion” switched on, the
backgrounds hold still.

<table>
  <tr>
    <td width="33%"><img src="docs/assets/screenshots/theme-winter.png" alt="Winter Snow theme with falling snowflakes on sky blue"></td>
    <td width="33%"><img src="docs/assets/screenshots/theme-cherry.png" alt="Cherry Blossom theme with blossom on the wind"></td>
    <td width="33%"><img src="docs/assets/screenshots/theme-deepdark.png" alt="Deep Carbon theme with a small neural network passing signals"></td>
  </tr>
  <tr>
    <td align="center"><sub>Winter Snow · snowflakes</sub></td>
    <td align="center"><sub>Cherry Blossom · blossom on the wind</sub></td>
    <td align="center"><sub>Deep Carbon · a neural network</sub></td>
  </tr>
  <tr>
    <td width="33%"><img src="docs/assets/screenshots/theme-night.png" alt="Calm Night theme with shooting stars"></td>
    <td width="33%"><img src="docs/assets/screenshots/theme-dusk.png" alt="Forest Sunset theme with misty mountain ridges"></td>
    <td width="33%"><img src="docs/assets/screenshots/theme-beach.png" alt="Beach Blue theme with sea, sand and sky"></td>
  </tr>
  <tr>
    <td align="center"><sub>Calm Night · shooting stars</sub></td>
    <td align="center"><sub>Forest Sunset · mountain mist</sub></td>
    <td align="center"><sub>Beach Blue · sea and sky</sub></td>
  </tr>
</table>

## Quick start

### 1. The extension

```bash
cd extension && npm install && npm run build
```

Open `chrome://extensions`, turn on **Developer mode**, choose **Load unpacked** and pick
`extension/dist`. Open a new tab.

No install? `make dev` serves the same page in a normal browser tab with a sample library.

### 2. The assistant

```bash
brew install ollama && brew services start ollama   # macOS; other systems: ollama.com
ollama pull qwen3:8b            # 5.2 GB, answers your questions
ollama pull nomic-embed-text    # 0.3 GB, search by meaning
```

Ollama only answers extensions you have allowed. Copy your extension's ID from
`chrome://extensions`, then:

```bash
launchctl setenv OLLAMA_ORIGINS "chrome-extension://YOUR_EXTENSION_ID"
brew services restart ollama
```

Run those two lines again after restarting your Mac. If you forget, Chat shows you the exact
command. Without `nomic-embed-text`, search falls back to matching words.

### 3. The server (optional)

```bash
make api                # SQLite, development sign in, http://localhost:8000/docs
```

Then in the extension: **Settings → Sync and smart features**. The server adds search by meaning,
quoted answers with sources and dead link checks. For PostgreSQL with pgvector, run
`docker compose up --build` instead.

## How good is it?

The assistant was tested with 78 questions that have known answers, on a demo library of 58 pages
and two planted duplicates, on a 24 GB Mac.

| Setup | Passed | Median time per question |
| --- | --- | --- |
| **`qwen3:8b`, search by words and meaning** (used) | **73 / 78** | 7.1 s |
| `qwen3:8b`, search by words only | 62 / 78 | 5.6 s |
| `llama3.2:3b`, words and meaning | 46 / 78 | 3.9 s |
| `qwen3:4b` | did not finish within an hour | – |

What the testing changed:

- The first version scored 66 / 78. After fixing what failed it scored 73 / 78, and 12 new
  questions written before the fixes went from 6 to 12.
- Search by meaning earns its place: on reworded searches it gets 13 of 18, words alone 4.
- Reading the failures turned up unrelated links under “nothing saved” answers, now fixed.

**Read these numbers with care.** The same author wrote the questions and the assistant, the fixes
came from those failures, and each question was asked on its own, so follow-up questions are barely
tested. Expect worse on your own library. Full report: [extension/eval/RESULTS.md](extension/eval/RESULTS.md).
Rerun it with `cd extension && npm run eval` (needs Ollama).

**Known limits**

- Search by meaning can pad an answer with loosely related pages: asking about bread also lists
  rice and pasta.
- Each new tab reads every bookmark again before its first search by meaning. This has not been
  timed on a large library.
- Smaller models are much weaker at choosing tools and suggesting changes.

## How it works

```mermaid
flowchart LR
  subgraph page[New tab page · React]
    chat[Chat] <--> agent[Tool loop]
    agent --> read[Look things up<br/>search · usage · folders · recent pages]
    agent --> suggest[Suggest<br/>move · rename · remove a spare copy]
    suggest --> ok{You approve?}
  end
  subgraph ollama[Ollama on your computer]
    llm[qwen3:8b]
    embed[nomic-embed-text]
  end
  data[(Chrome<br/>bookmarks · history · tabs)]
  agent <--> llm
  read <--> embed
  read --> data
  ok -- yes, with undo --> data
  page -. optional sync .-> server[Server<br/>FastAPI · PostgreSQL + pgvector]
```

The model decides which tool to call; the code decides what that tool is allowed to do. Search by
meaning turns each bookmark into a vector and ranks by similarity, then merges that list with a
word search (reciprocal rank fusion). The optional server has its own search, clustering, tagging
and recommender code, evaluated in [docs/evaluation.md](docs/evaluation.md).

## Privacy

| Data | Where it goes |
| --- | --- |
| Bookmarks, usage log, settings | Stay in your browser |
| Your chat questions and what the tools return | Ollama, on your own computer |
| Open and recent pages | Read by Chat only once you allow it, and passed only to Ollama |
| Weather | open-meteo.com receives one place's coordinates; switch it off and no request is made |
| Sync (off by default) | Your Homebase server receives titles, addresses, folders and the usage log, plus page text if you turn capture on |

Installed with access to bookmarks, storage, favicons, alarms, web search and tab groups. History,
closed tabs and open tabs, page text and Google sign in are asked for only when you turn on the
feature that needs them. **Settings → Your data** exports or deletes everything.

## Repository map

```
Homebase
├── extension/          Chrome extension (TypeScript, React, Vite, Tailwind)
│   ├── src/lib/          assistant (chat, find, meaning, proposals), search, stats, themes, scenes
│   ├── src/components/   Home, Chat, Insights, Settings, theme wardrobe, animated backgrounds
│   ├── src/background/   Manifest V3 service worker
│   ├── eval/             the assistant's questions, scorer and report
│   └── e2e/              Playwright: UI, accessibility, real extension, live server
├── backend/            optional API and ML (Python, FastAPI)
├── analysis/           usage notebook over a Parquet export
├── sample-data/        made-up bookmarks and labelled queries, safe to publish
├── docs/               evaluation, status, design decisions, threat model
└── Makefile            setup · dev · api · build · lint · test · e2e · eval · check
```

Your own exports go in `data/`, which is git-ignored along with secrets, local databases and build
output. See [`.gitignore`](.gitignore).

## Status

> [!NOTE]
> Covered by tests: **101 unit, 36 API and 63 browser**, including accessibility checks. The built
> extension has also been run with the real model in a separate Chrome profile: searching,
> approving and undoing changes, and reopening recent tabs. **PostgreSQL with pgvector, Docker,
> the Fly.io deploy and Google sign in are written but have not been run yet.**

| | |
| --- | --- |
| [Assistant evaluation](extension/eval/RESULTS.md) | Models and search methods compared, before and after |
| [Server evaluation](docs/evaluation.md) | Each server ML feature against its baseline |
| [Status](docs/status.md) · [Design decisions](docs/decisions.md) · [Threat model](docs/threat-model.md) | Written before the assistant and the current design |
| [Extension](extension/README.md) · [Backend](backend/README.md) | Working on each half |
