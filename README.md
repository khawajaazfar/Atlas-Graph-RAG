# Atlas · GraphRAG for PDFs

Atlas turns a text-based PDF into an interactive graph and uses paths through that graph to retrieve evidence. Select a node to see its connections, or ask a question and compare the result with keyword search. Groq can turn the selected passages into a cited answer.

## A three-hop example

Use the included fictional polar research PDF. Select **3 hops** and ask “How is Mira Chen connected to Northstar Lab?”

| Step | Evidence | PDF page |
| --- | --- | --- |
| 1 | Mira Chen leads the Aurora Project. | 1 |
| 2 | The Aurora Project operates from Fjord Station. | 2 |
| 3 | Northstar Lab runs Fjord Station. | 3 |

Page 2 contains neither endpoint. The graph finds this connecting evidence. Open **Compare with keyword search** to see which sentences BM25 retrieves. Switch to two hops and search again to check the depth limit. Export results or the entire graph as JSON.

## How retrieval works

- **Extraction** — PDF.js reads text inside the browser. A sentence is split into shorter windows if it exceeds 85 words. The browser looks for capitalized names and acronyms. For documents with few names it also selects frequent topic words.
- **Graph construction** — Each undirected edge records two entities that occur in a shared text window. Its weight depends on the number of supporting windows. Generated labels and categories are heuristics. The sample uses fixed node positions for readability, with all edges derived from the PDF.
- **Retrieval** — A breadth-first search joins the first two recognized question entities within the selected depth. Atlas reserves an excerpt for every edge on that path. It ranks the remaining evidence using BM25 and a weighted graph walk with 0.65 decay per hop. It returns up to three passages. Without an entity match, relevant keyword hits seed the graph walk.
- **Generation** — Optional Groq answers use only the selected extracts and question in the user message. The server requests numbered references. Always check citations against the PDF.

This is a lightweight local-neighborhood GraphRAG implementation. It uses co-occurrence and extractive paths. It has no community-summarization stage. A link indicates shared text, so a person or location can appear in a passage without having a direct relationship to every other name in it.


## Deploy on Vercel

1. Extract the ZIP and put the contents of its project folder at the root of a new GitHub repository. Check that package.json, vercel.json, api, scripts and public appear there. Keep the two apps in separate projects.
2. Open [Vercel New Project](https://vercel.com/new) and import the GitHub repository. Select **Other**. The root must contain `vercel.json`, which sets the build command to `npm run build` and output directory to `public`.
3. In a terminal with Node installed, generate a unique encryption secret for this deployment.

~~~sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
~~~

4. In Vercel's Environment Variables section create `SESSION_SECRET` with the 64-character output. Keep it private, use a different value for each app, and include it for Production. Preview deployments need a separate secret if you want Groq there. A change to this setting requires a new deployment.
5. Click **Deploy**. Open the resulting HTTPS address. Test a sample question, then select **Connect Groq** and enter your [Groq API key](https://console.groq.com/keys) in the app. Ask the question again for an AI answer. A Groq key is optional for search.

### What is different in this edition?

The frontend runs as static assets and the API is a Node.js Vercel Function. No D1 instance, Cloudflare binding, ChatGPT identity header or Vinext CLI is required. The site does not include a sign-in gate. Anyone who can open it can use search. Each visitor supplies a separate key. Use Vercel access protection if you need to restrict visitors.

A validated Groq key is encrypted by the server with AES-256-GCM. The browser holds the encrypted value in a Secure, HttpOnly, SameSite=Strict cookie for up to 12 hours. Treat this cookie as sensitive. **Remove key** clears this browser's cookie. Revoke the key at Groq for global invalidation. Changing SESSION_SECRET invalidates existing sessions. There is no shared API key or key database. Avoid entering credentials on a deployment you do not trust.

PDF files are parsed in the browser. When generation is enabled, the question and up to three selected excerpts per request go through the server to Groq. Short documents may fit entirely in the selected evidence. JSON exports include excerpts. Always verify citations against the PDF. Scans need OCR first.

## Optional local preview

Use Node.js 22 or newer. No additional runtime packages are required. A first build requires network access to download the assets pinned by SHA-256 in scripts/checksums.json.

~~~sh
npm ci
npm test
npm run build
npm start
~~~

Open http://localhost:3000 in a current browser. The preview uses an ephemeral server secret and restarting invalidates local sessions. Tests simulate Groq responses. If a browser blocks secure cookies over HTTP, use the HTTPS deployment for generated answers.

## Code map

- `public/index.html`, `public/globals.css` and `public/app.js` implement the interface.
- `api/atlas.js` handles Groq requests and session cookies.
- `scripts/assets.mjs` downloads and verifies the reader assets.
- `scripts/server.mjs` runs the optional local preview.
- `tests/` contains offline checks.

The graph is built in `public/graph.js` and rendered in `public/map.js`. Names and topic labels are heuristic. Connections show shared text windows, not necessarily formal relationships. The bundled sample uses fixed coordinates with edges extracted from its PDF.

## Credits

Built from Atlas with [PDF.js](https://github.com/mozilla/pdf.js) and [Groq](https://console.groq.com/docs). The original retrieval comparison was inspired by [Hybrid-RAG](https://github.com/sufyan26053/Hybrid-RAG).
