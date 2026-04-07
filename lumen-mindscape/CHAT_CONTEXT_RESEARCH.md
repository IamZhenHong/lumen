# Chat Context Injection: UI/UX Research for Lumen

Research into how modern AI chat interfaces handle context injection -- where users add files, documents, or snippets as context to a conversation. Compiled April 2026 for Lumen Mindscape.

---

## 1. ChatGPT: Sidebar, Library, and Conversation Context

### UI Pattern

ChatGPT uses a **collapsible left sidebar** listing conversation threads with a search bar, pinnable chats, and infinite-scroll history. In early 2026, the sidebar was reorganized with a horizontal bar above chats for experiences (Images, Codex, Pulse, Apps) and a new **Library tab** for persistent file management.

**The Library** is a dedicated sidebar section where all uploaded and AI-generated files are automatically saved. Users can browse files by category (images, documents, spreadsheets, presentations, PDFs), filter by uploaded vs. generated, search by name, and bulk-select for download or deletion. When starting a new conversation, users access "attachment menu > Add from library" to inject previously stored files without re-uploading. Deleting the original chat no longer deletes the file -- it persists in the Library until manually removed.

**Conversation-level context** is handled through Custom Instructions (global preferences applied to all conversations) and Projects (workspace folders grouping related chats). The "PersonalContextAgentTool" introduced in 2026 enables AI-powered search across complete chat history, transforming ChatGPT from a session-based tool into one with "total recall" across all prior conversations.

**The composer toolbar** shows recently used files for quick re-attachment, and users can ask ChatGPT conversational queries to find files: "Find the budget table I uploaded last week."

### What Works Well

- **Persistence model is strong**: Files surviving chat deletion solves a real pain point. Users no longer lose context when cleaning up conversation history.
- **Natural language file discovery**: Asking the AI to find your own files is intuitive and reduces cognitive load.
- **Progressive complexity**: Basic users never see the Library; power users who upload frequently discover it naturally.

### What Does Not Work

- **Library is web-only**: No full Library view on mobile, creating a fractured experience.
- **No semantic connections between files**: The Library is a flat file browser, not a knowledge graph. Files have no relationships to each other.
- **Context injection is manual**: Users must explicitly attach files each time. There is no ambient awareness of what the user has been working on.

### Relevance to Lumen

Lumen's captures and notes are already in the system -- they should not require explicit "attachment." The Library model of "files you have to go find and attach" is the opposite of Lumen's vision where the landscape IS the context. However, the persistence model (context surviving individual conversations) and the natural language discovery pattern are both directly applicable.

---

## 2. Claude AI: Projects, Artifacts, and Persistent Context

### UI Pattern

Claude uses a **minimalist left sidebar** with purple accents displaying conversations and, above them, **Projects** -- self-contained workspaces that each maintain their own knowledge base, custom instructions, chat history, and (since late 2025) project-scoped memory.

**Projects as persistent context containers**: Users create a Project, then add files to it (PDF, DOCX, CSV, TXT, HTML, ODT, RTF, EPUB -- up to 30MB per file, unlimited files within context limits). These files become persistent background knowledge available across every conversation within that project. Claude can reference brand guidelines in conversation 1, API docs in conversation 2, and competitor analysis in conversation 3 -- all without re-uploading. When content approaches context limits (~200K tokens), Claude seamlessly enables RAG mode to expand capacity by up to 10x.

**Custom Instructions per project** allow tailoring Claude's behavior to a specific domain: "Use formal tone and always answer from the perspective of a legal analyst."

**Project-scoped memory** (late 2025): Each project maintains a "Memory summary" that Claude auto-synthesizes every ~24 hours, organized into categories like "Role and Work," "Current Projects," and "Personal Content." This means Claude remembers your working context even across separate conversations within a project.

**Artifacts**: When Claude generates substantial content (code, documents, HTML), it appears in a **split-screen panel** to the right of the chat -- the left side is conversation, the right side is the live artifact. Artifacts now support MCP connections to real services, and interactive charts and diagrams were added in March 2026.

### What Works Well

- **Project = context scope**: The mental model is clean. A Project is a bounded context where everything Claude needs to know lives. No ambiguity about what the AI does and does not know.
- **Persistent knowledge without re-upload**: The single strongest pattern for context injection. Upload once, use everywhere within that scope.
- **Per-project instructions + memory**: Context is not just documents -- it includes behavioral rules and accumulated understanding. This is richer than raw file attachment.
- **Split-screen artifacts**: Keeping generated content separate from conversation prevents chat clutter and creates a "workspace" feel.

### What Does Not Work

- **Projects are folder-like, not graph-like**: No connections between projects. No way to say "this project's context is related to that project's context."
- **File management is basic**: No tagging, no search within project files, no visual overview of what knowledge is in the project.
- **Memory is opaque**: The auto-synthesized memory summary is not directly editable or visible to the user in a granular way.

### Relevance to Lumen

Claude Projects is the closest existing model to what Lumen needs: a bounded context scope with persistent knowledge that informs all conversations. The critical difference is that Lumen's "project" IS the landscape -- the user's own captures, notes, and connections. Lumen should adopt the "upload once, available everywhere" principle but replace the folder metaphor with the landscape metaphor. The user's captures are not files to be managed; they are the living terrain of their knowledge. Per-scope instructions and evolving memory are both patterns Lumen should absorb.

---

## 3. Notion AI: Workspace-Aware Context and Agent Chat

### UI Pattern

Notion AI operates within the Notion workspace itself, meaning the AI already has access to the user's pages and databases as potential context. The AI Agent (version 3.0, September 2025) can autonomously navigate hundreds of pages, performing up to 20 minutes of autonomous work across the workspace.

**@-mention context injection**: In the Notion AI chat, users reference specific pages and databases using @mentions -- "@Sales CRM" or "@Q4 Planning" -- and the AI draws context from those specific sources. This is the same @-mention pattern Notion uses for page linking everywhere else, so the interaction is consistent with the rest of the app.

**Custom Instructions** are saved to the workspace and inform the Agent's behavior: brand voice, team structure, preferences. These persist across all AI interactions.

**Custom Skills** are reusable AI commands that users create as Notion pages. Skills can be invoked from the text selection menu or @mentioned in agent chat. Because skills are pages, they are shareable and collaboratively editable.

**Model switching** is fluid -- users switch between GPT-5.2, Claude Opus 4.5, and Gemini 3 while context (instructions, workspace knowledge) stays constant.

### What Works Well

- **Context is ambient, not attached**: The AI already lives inside the workspace. Users do not "inject" context -- they point to it with @mentions. This is the most natural model of context injection in production today.
- **Consistent @-mention pattern**: Using the same interaction pattern for both human linking and AI context reduces learning curve to zero.
- **Skills as pages**: Making AI capabilities into first-class workspace objects (editable, shareable, version-controlled) is elegant.

### What Does Not Work

- **Overwhelming scope**: When the AI can see "everything," users lose control over what it knows. There is no clear boundary for context scope.
- **@-mention requires knowing what to reference**: Users must remember the name of the page or database they want. No ambient suggestion of relevant context.
- **Workspace dependency**: The pattern only works because Notion IS the knowledge store. It cannot be replicated by tools that sit alongside a user's knowledge rather than containing it.

### Relevance to Lumen

Lumen is, like Notion, the container for the user's knowledge -- which means the "ambient context" pattern is achievable. The @-mention approach for pointing to specific captures or clusters is directly transferable. However, Lumen should go further than Notion by surfacing contextually relevant captures automatically (based on the conversation topic), not just when the user explicitly @-mentions them. The "skills as pages" pattern is interesting for Lumen's potential "prompt templates" feature.

---

## 4. Cursor AI: @ Mentions, Workspace Indexing, and Context Pills

### UI Pattern

Cursor's chat panel (Ctrl+L) uses an **@-mention system** for explicit context injection into AI conversations about code:

- `@file` -- reference a specific file by name
- `@codebase` -- trigger semantic search across the entire indexed project
- `@Docs` -- reference indexed external documentation
- `@web` -- search the internet
- `@git` -- reference version history
- `@definitions` -- find symbol references
- `@folders` -- reference directory structure

**Workspace indexing** is the foundation. When a project is opened, Cursor automatically scans all files (respecting .gitignore), creates semantic embeddings of code symbols, functions, and classes, and maintains this index in the background. This means `@codebase` queries retrieve the most relevant code based on semantic similarity, not just string matching.

**Context pills** in the Cursor 2.0 interface show which files and code sections each agent is working with, making the injected context visible and auditable. The interface has shifted from "VS Code with AI" toward an "agent workbench" where context injection is the primary interaction pattern.

**Project-level rules** in `.cursor/rules/` establish conventions: "Always" rules load for every interaction, "Auto" rules load when matched file types are active, "Agent" rules are available for self-selection, and "Manual" rules are invoked explicitly. These rules help Cursor understand "where things live" and prevent mistakes.

**Context budget management**: Users must be strategic because model context windows are finite. The guidance is to be selective with @file mentions when budgets are tight and to use @codebase for exploratory questions.

### What Works Well

- **Automatic indexing eliminates manual context**: The user does not curate what the AI knows. The workspace IS the knowledge base, automatically indexed.
- **@-mention taxonomy is learnable**: Clear, typed mentions (@file, @codebase, @docs) create a predictable grammar for context injection.
- **Context pills make the invisible visible**: Showing what context the AI is using builds trust and enables debugging when responses are wrong.
- **Rules as persistent context**: Project-level conventions that load automatically mean every conversation starts with the right frame.

### What Does Not Work

- **Context budget is a real constraint**: Users must manually manage what fits in the context window. This is a cognitive tax that ambient systems should eliminate.
- **@-mention requires typing exact names**: No fuzzy matching, no visual browsing. You need to know the filename.
- **Flat mention system**: All @mentions are equal. No way to say "this file is critical context" vs. "this file is supplementary."

### Relevance to Lumen

Cursor's automatic workspace indexing is the pattern Lumen needs most. The user's captures, notes, and connections should be automatically indexed so the AI can retrieve relevant context without explicit attachment. The @-mention system is a good fallback for when the user wants to override or narrow automatic context. Context pills -- showing what the AI is drawing from -- are essential for trust in a personal knowledge tool. Lumen should adopt context pills that show "I'm drawing from these 3 captures and this connection cluster" to make the AI's reasoning transparent.

---

## 5. Google NotebookLM: Source Panel and Grounded AI

### UI Pattern

NotebookLM uses a **three-panel layout** organized around the creation journey:

**Left Panel -- Sources**: Upload and manage documents. Users can add Google Docs, Slides, Sheets, PDFs, Word docs, images, YouTube links, audio/video files, and website URLs. Each source can be toggled on or off with checkboxes, controlling which sources the AI draws from for any given query. Free tier supports 50 sources; Pro supports 300; Ultra supports 600.

**Center Panel -- Studio**: Consolidates generated outputs -- summaries, timelines, FAQs, study guides, audio overviews. This is where the AI's synthesized understanding of your sources lives as persistent artifacts.

**Right Panel -- Chat**: Conversational AI interface for discussing your sources. Responses include inline citations linking directly to specific source passages.

**Source-grounded philosophy**: NotebookLM answers based ONLY on uploaded sources and provides citations linking directly to source material. This RAG approach eliminates hallucination by design -- the AI refuses to speculate beyond what the sources contain.

**Discovery features**: "Fast Research" surfaces ~10 relevant documents from Google Drive or the web in under 30 seconds. "Deep Research" performs longer, more thorough source gathering. Users can mix media types in a single notebook.

**Gemini integration (2026)**: Inside Gemini conversations, users can attach a NotebookLM notebook as a source, connecting an entire curated knowledge base to a general-purpose AI conversation.

### What Works Well

- **Source-grounded = trust**: Because the AI only speaks from your documents, you can trust every response. This is the highest-trust context model in production.
- **Checkbox source filtering**: Toggling sources on/off gives granular control without complexity. Want to compare two documents? Uncheck everything else. Simple, powerful.
- **Three-panel mental model**: Inputs (sources) > Process (chat) > Outputs (studio). This linear flow matches how people naturally work with reference material.
- **Citations as navigation**: Clicking a citation takes you to the exact source passage, making verification effortless.

### What Does Not Work

- **Source management is flat**: No tagging, no grouping, no visual relationships between sources. At 300+ sources, the panel becomes a long list.
- **No citations in generated artifacts**: Slide decks, infographics, and audio overviews do not include source citations. Users must return to chat to verify.
- **Source addition is deliberate**: Every source must be explicitly added. No ambient awareness of what might be relevant from the user's broader Google ecosystem.

### Relevance to Lumen

NotebookLM's source-grounded philosophy is the single most important pattern for Lumen. When the AI speaks from the user's own captures and notes, trust is automatic -- the user knows the AI is reflecting their own thinking, not hallucinating. The checkbox filtering pattern (toggle which captures inform the conversation) is directly transferable. The three-panel layout (sources | process | outputs) maps cleanly to Lumen's potential layout (landscape/captures | chat | generated insights). However, Lumen must solve what NotebookLM does not: source relationships. In Lumen, captures are connected -- they have spatial proximity, thematic clusters, temporal relationships. The AI should understand these connections, not just treat captures as a flat bag of documents.

---

## 6. Perplexity AI: Inline Citations and Source-Forward Design

### UI Pattern

Perplexity pioneered the **citation-forward AI response** pattern, transforming search results from an ordered list into a synthesized answer with embedded source attribution.

**Inline numbered citations**: Responses contain `[1]`, `[2]`, etc. inline with text, anchoring specific claims to specific sources. Each number links to the source material. This pattern looks like academic footnotes rendered in a chat interface.

**Source cards**: Clickable reference links appear alongside the answer panel, showing website favicons, titles, and brief metadata. These cards let users quickly judge source relevance without reading the full text.

**Hover previews**: Users can hover over a citation number for a brief preview of the cited content, or click through to the full source. This balances speed (quick verification) with thoroughness (full source access).

**Collections**: Named, savable threads appear as cards in the left sidebar, functioning like tabbed research stacks. Users can reopen and continue research threads, building persistent context over time.

**Answer-then-sources flow**: The AI answer appears first with citations embedded, then source verification follows. The UI foregrounds sources as central to the experience, not as an afterthought.

### What Works Well

- **Inline citations build trust sentence by sentence**: Every claim is accountable. Users develop confidence in the response because they can verify at the granularity of individual statements.
- **Progressive verification**: Hover for a preview, click for the full source. Two levels of depth without cluttering the interface.
- **Source metadata reduces cognitive load**: Favicons and titles let users assess source quality at a glance without reading.
- **Citation-forward design changed the paradigm**: Perplexity proved that showing sources is not a burden on UX -- it is a UX advantage.

### What Does Not Work

- **Citations are to external web sources**: The user has no personal knowledge base to cite. Everything comes from the web.
- **No user-controlled context**: Users cannot say "search only within these 5 sources." Context is whatever Perplexity finds.
- **Collections are thread-based, not knowledge-based**: No way to build a persistent knowledge base that informs future searches.

### Relevance to Lumen

Perplexity's inline citation pattern is essential for Lumen. When the AI draws from the user's captures to answer a question, every claim should cite the specific capture it came from -- with the same `[1]`, `[2]` inline pattern and hover preview. This closes the loop between the AI's response and the user's own knowledge landscape. The progressive verification model (hover for preview, click to navigate to the actual capture in the landscape) is the exact interaction Lumen needs. The key difference: Perplexity cites the web; Lumen cites the user's own thinking.

---

## 7. Drag-and-Drop UI Patterns for Context Injection

### UI Pattern

Drag-and-drop for context injection in chat interfaces follows established UX principles adapted to the AI conversation paradigm.

**Core components**: Every drag-and-drop interaction requires three elements: draggable items (the user's content), drop zones (the chat or context area), and continuous visual feedback throughout the interaction.

**Drop zone design**: Drop zones should be large and forgiving -- "even if the user doesn't drop the item in the exact spot, it still works." Slack's file upload pattern exemplifies this with a full-window drop zone that activates when dragging begins. The entire chat area becomes a valid target, not a small upload button.

**Visual feedback layers**:
1. Cursor changes to a hand/grab icon signaling draggability
2. Hover states with background color changes and shadow effects
3. Ghost elements -- semi-transparent copies of the dragged item that maintain visual connection to the source
4. Drop zone highlighting when hovering over valid targets
5. Placement indicators (lines showing where content will land)

**Affordance indicators**: Visible drag handles (grip lines, icons), clear labels on draggable items, and tooltips indicating drag capability. These must be discoverable without being intrusive.

**Critical UX principles**:
- Always provide undo (Ctrl+Z or explicit buttons)
- Never use drag-and-drop for critical/destructive actions without confirmation
- Support keyboard alternatives for accessibility
- Adapt patterns for different platforms (drag works on desktop; touch-and-hold on mobile)

### What Works Well

- **Direct manipulation is visceral**: Dragging a document into a chat "feels" like handing reference material to a conversation partner. The metaphor is intuitive.
- **Full-window drop zones reduce friction**: When the entire area accepts drops, precision becomes irrelevant.
- **Ghost elements maintain spatial context**: Seeing a transparent copy of what you are dragging preserves the connection between source and destination.

### What Does Not Work

- **Mobile drag-and-drop is unreliable**: Touch interfaces make drag interactions clumsy. Alternative interaction patterns (tap-to-attach, long-press menus) are needed.
- **Discoverability is the eternal problem**: Users do not know things are draggable unless told. Affordances must be explicit without cluttering the interface.
- **No semantic feedback**: Dropping a file into a chat tells you it was attached, but not what the AI will do with it or how it relates to the conversation.

### Relevance to Lumen

For Lumen, drag-and-drop from the knowledge landscape into a chat panel is the most natural context injection gesture. The user sees their captures spatially arranged, grabs one (or a cluster), and drags it into the conversation. The ghost element should show a preview of the capture content. The drop zone should be the entire chat panel, with a clear "adding context" state change. But Lumen must go beyond basic drag-and-drop: when a capture is dragged into context, the system should show what related captures are also being implicitly included (because they are connected in the landscape). This transforms drag-and-drop from "attach a file" to "bring in a region of your knowledge."

---

## 8. Granola AI and Lex AI: Reference Material Alongside Chat

### Granola AI -- Meeting Notes Context

**UI pattern**: Granola presents a "deceptively simple notepad" as the primary interface. During meetings, users write casual notes. After the meeting, Granola combines the user's notes with the full transcript to produce enhanced, structured output.

**Color-coded authorship**: Everything from the user appears in black; everything AI-generated appears in gray. This visual separation maintains transparency about content origin at all times.

**Header-driven structure**: When users add headers to their notes, Granola treats them as structural signals and expands those sections with relevant transcript details. The user's rough outline becomes the skeleton; the AI fills in the body.

**Zoom-in verification**: Users can click "Zoom In" on any AI-generated note to see the exact transcript quotes that support it. This is source-grounding at the paragraph level within a user's own content.

**Embedded chat**: An integrated GPT-4o chat panel within the notepad context lets users query their meeting transcript without leaving the note interface. Users can ask questions about details across multiple meetings.

**Folder organization**: Notes are organized by project, client, and meeting type, with templates for standardized output formats.

### Lex AI -- Writing Context Panel

**UI pattern**: Lex is a collaborative document editor with AI writing tools embedded in the document flow.

**Knowledge Bases**: Users feed Lex examples of their best writing (Style Guides) and upload relevant reference documents (Knowledge Bases) that give the AI persistent background context. The AI uses the full document content as context for suggestions.

**Ask Lex sidebar**: A pull-up sidebar with a built-in AI assistant offers pre-loaded prompts: "get feedback on your draft," "sharpen your introduction," "identify weak arguments," "overcome writer's block." The sidebar is contextually aware of the current document.

**Document-as-context**: The entire current document serves as the AI's context window. Suggestions match the user's style and tone because the AI reads everything they have written so far.

### What Works Well (Both Tools)

- **Granola's color coding**: Instantly distinguishing user content from AI content is a trust pattern that every context-injection interface needs. The user always knows what is "theirs."
- **Header-driven expansion**: Letting the user's structure guide AI generation respects user agency. The AI fills in detail; it does not impose structure.
- **Lex's Knowledge Bases**: Persistent reference material that silently informs every AI interaction -- the user does not have to re-inject context each session.
- **Zoom-in verification**: Being able to drill from AI summary to source evidence within the same interface is a powerful trust mechanism.

### What Does Not Work

- **Granola is meeting-centric**: The pattern works for structured temporal events (meetings) but does not generalize to freeform knowledge work.
- **Lex's context is document-scoped**: The AI only knows the current document and uploaded references. No cross-document awareness or knowledge graph.
- **Neither tool has spatial context**: Both are linear (document/notepad). No concept of spatial relationships between pieces of knowledge.

### Relevance to Lumen

Granola's color-coded authorship distinction is a must-adopt pattern for Lumen's chat: when the AI synthesizes from the user's captures, the response should visually distinguish "your words" from "AI synthesis." The zoom-in verification pattern (click to see which capture supports a claim) maps directly to Lumen's citation needs. Lex's Knowledge Bases model -- persistent reference material that silently informs the AI -- validates Lumen's core premise that the landscape itself is the knowledge base. The key lesson from both: the AI should augment the user's existing structure, not replace it.

---

## Cross-Cutting UX Pattern Analysis

### Three Approaches to Context Injection (Taxonomy)

| Approach | Examples | Mechanism | Lumen Fit |
|----------|----------|-----------|-----------|
| **Explicit attachment** | ChatGPT Library, file upload | User manually selects and attaches files to each conversation | Low -- friction too high for a landscape product |
| **Scoped persistent context** | Claude Projects, Lex Knowledge Bases | User curates a knowledge base once; AI draws from it across conversations | Medium -- good model but requires curation |
| **Ambient workspace awareness** | Notion AI, Cursor workspace index | AI automatically indexes the entire workspace; user points with @mentions | High -- matches Lumen's "landscape IS context" vision |

### Three Approaches to Source Attribution (Taxonomy)

| Approach | Examples | Mechanism | Lumen Fit |
|----------|----------|-----------|-----------|
| **Inline citations** | Perplexity, NotebookLM chat | Numbered footnotes in AI response linking to sources | High -- essential for trust |
| **Side panel references** | NotebookLM source panel, ChatGPT deep research | Sources displayed in a separate panel alongside response | Medium -- useful for landscape navigation |
| **Color-coded authorship** | Granola black/gray | Visual distinction between user content and AI content | High -- critical for personal knowledge tool |

---

## TOP 5 PATTERNS for Context-Injection Chat UIs That Lumen Should Consider

Ranked by relevance to a "knowledge landscape" product where the user's own captures and notes are the context source.

### 1. Ambient Landscape Indexing (from Cursor + Notion)

**Rank: Highest relevance**

The user's knowledge landscape should be automatically and continuously indexed -- semantically, temporally, and spatially. When the user opens a chat, the AI already knows the landscape. No file attachment required. No explicit "add to context" step. The landscape IS the context, always.

Implementation: Semantic embeddings of all captures, updated on change. When the user asks a question, the system retrieves the most relevant captures automatically (like Cursor's @codebase) while also allowing explicit @-mention narrowing (like Notion's @page). The user should never have to think about "what does the AI know?" -- it knows what you know.

**Why #1**: This eliminates the single biggest friction point in every other tool: the context injection step itself. Every other product makes users do work to give the AI context. Lumen's advantage is that the context already exists in the landscape.

### 2. Source-Grounded Responses with Inline Citations (from NotebookLM + Perplexity)

**Rank: Essential**

Every AI response should be grounded in the user's captures, with inline `[1]`, `[2]` citations linking to specific captures. Hover over a citation to see a preview of the source capture. Click a citation to navigate to that capture in the landscape view. The AI should refuse to speculate beyond what the user's captures contain (with a clear signal when it is drawing from general knowledge vs. user knowledge).

Implementation: NotebookLM's checkbox model for source filtering ("only draw from these captures"), combined with Perplexity's inline numbered citations and hover previews. Every response becomes a navigable map back into the user's own thinking.

**Why #2**: Trust is the foundation of a personal knowledge tool. If the AI says something, the user must be able to trace it back to their own capture. This also makes the chat a discovery mechanism -- citations surface captures the user may have forgotten.

### 3. Context Pills and Visible Context Scope (from Cursor + Claude Projects)

**Rank: Critical for trust**

The chat interface should always show what context the AI is drawing from -- visible, auditable, adjustable. Small pills or tags at the top of the chat showing "Drawing from: [Capture A] [Capture B] [Cluster: Morning Reflections] [+12 related]." Users can remove pills to narrow context or add new ones.

Implementation: Cursor's context pills showing which files the agent uses, combined with Claude Projects' bounded scope model. The user sees the AI's "reading list" at all times. When auto-retrieved captures are included, they appear as suggested pills that the user can confirm or dismiss.

**Why #3**: The opposite of trust is opacity. If the user cannot see what the AI is using, they cannot trust the response. Context pills make the invisible visible and give the user control without requiring them to manage context proactively.

### 4. Drag-from-Landscape-into-Chat (from Drag-and-Drop Patterns + Claude Artifacts)

**Rank: High relevance for landscape product**

Users should be able to grab a capture (or a spatial cluster of captures) from the landscape view and drag it into the chat panel to explicitly add context. The ghost element shows capture content preview. The drop zone is the entire chat panel. When a cluster is dragged, related/connected captures are shown as "also included" with the option to exclude.

Implementation: Full-window drop zone (Slack pattern), ghost elements with content preview, and a "context expansion" animation showing which connected captures are being implicitly included. On mobile, replace with tap-to-add or long-press context menu. The split-screen model (landscape left, chat right) from Claude's artifact panel enables this spatial relationship.

**Why #4**: This is the interaction that makes Lumen's spatial metaphor tangible. The landscape is not just a visualization -- it is an interaction surface. Dragging knowledge into a conversation is a gesture that feels like the physical act of pulling reference material off a shelf.

### 5. Authorship Distinction and Verification Drill-Down (from Granola + NotebookLM)

**Rank: Important for personal knowledge integrity**

AI responses should visually distinguish between direct quotes from the user's captures (high confidence, shown in the user's own voice) and AI synthesis/interpretation (lower confidence, shown differently). Users should be able to "zoom in" on any AI-generated claim to see the exact capture text that supports it.

Implementation: Granola's color-coding pattern (user's own words in one style, AI synthesis in another), combined with NotebookLM's citation-to-source navigation. In Lumen, a "from your captures" block style vs. an "AI interpretation" block style, with a one-click drill-down to the source capture in the landscape.

**Why #5**: In a personal knowledge tool, the user's own words are sacred. The AI should amplify and connect the user's thinking, not overwrite it. Making the distinction visible preserves the user's relationship with their own ideas while still benefiting from AI synthesis.

---

## Summary Matrix

| Pattern | Source Products | Core Principle | Implementation Complexity |
|---------|----------------|----------------|--------------------------|
| Ambient indexing | Cursor, Notion | Landscape IS context | High (requires embedding pipeline) |
| Inline citations | NotebookLM, Perplexity | Every claim traceable to user's captures | Medium (RAG + citation rendering) |
| Context pills | Cursor, Claude | Visible, auditable AI context scope | Medium (context tracking UI) |
| Drag-from-landscape | Drag-and-drop patterns, Claude artifacts | Spatial knowledge as interaction surface | Medium (drag-and-drop + split panel) |
| Authorship distinction | Granola, NotebookLM | User words vs. AI synthesis, always visible | Low (styling + source linking) |

---

*Research compiled April 2026 for Lumen Mindscape. Sources include direct product analysis, design documentation, UX pattern libraries, and product release notes from ChatGPT, Claude, Notion AI, Cursor, NotebookLM, Perplexity, Granola, and Lex.*
