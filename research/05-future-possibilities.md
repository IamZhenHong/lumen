# The Future of the Product: What Becomes Possible in 3–5 Years

*Research compiled April 2026 for Lumen*

---

## 1. Multimodal AI Advances

### Current State (2026)

Multimodal models that process text, images, audio, and video together became production-ready in 2025. The current frontier:

- **Claude Opus 4.6, Sonnet 4.6:** 1M token context, strong vision and document understanding
- **GPT-5:** 256K tokens, native multimodal, persistent memory
- **Gemini 3.1 Pro / Gemini 3 Flash:** 1M tokens, strong multimodal reasoning
- **Llama 4 Scout:** 10M token context, 17B active parameters (16 experts), runs on a single GPU. Industry-leading context window with multimodal capability.
- **Qwen3-VL:** Strongest open-source vision-language model with agentic capabilities

**What's production-ready now:** Image understanding (diagrams, screenshots, photos of handwritten notes, whiteboards), PDF comprehension (charts, tables, layouts), audio transcription and understanding, basic video understanding (keyframe analysis).

### Near-Term Trajectory (2027–2028)

**Real-time video understanding:** Models will be able to process continuous video streams, enabling true observation of intellectual work — watching someone read, annotate, sketch, code, or think at a whiteboard and understanding what they're doing semantically.

**Multi-modal synthesis:** Not just understanding each modality separately, but genuinely integrating information across modalities — connecting a sketch on a whiteboard to a passage in a paper to a comment in a meeting to a line of code.

**Handwriting and gesture understanding:** Reliable interpretation of handwritten notes, annotations, and spatial gestures. This would allow Lumen to capture intellectual work in its most natural forms.

### What This Means for Lumen

**Capture becomes universal.** Rather than requiring users to type or explicitly save information, the system can observe and understand intellectual work happening in any medium. A user reading a physical book, sketching on paper, talking through ideas on a walk — all of these become capturable without explicit action.

**The input problem dissolves.** The biggest friction in knowledge management is getting information into the system. Multimodal AI eliminates this friction: the system can understand and capture information from any source in any format.

**Timeline:** Universal multimodal capture at acceptable quality: 2027–2028. High-quality, nuanced understanding across all modalities: 2028–2030.

---

## 2. Ambient Capture and Screen Observation

### Current Technical State

Always-on screen and audio capture is technically feasible today (Rewind/Limitless demonstrated it). The constraints are:

**Privacy and legal:** Two-party consent laws in many jurisdictions make always-on audio capture of conversations legally complex. The Ambriz v. Google LLC (2025) ruling established that an AI vendor can be liable as a third-party eavesdropper if it merely possesses the *technical capability* to use intercepted data, regardless of whether it actually exercises that capability.

**Regulatory trajectory:**
- EU AI Act enforcement is strengthening with stricter requirements for data minimisation
- US state privacy laws are proliferating — the "compliance splinternet" means the same AI feature can be legal in one jurisdiction and illegal in another
- American Bar Association flagged ambient AI scribes for "emerging privacy and cybersecurity risks" (2026)
- OSHA inspectors using AI glasses for workplace inspections raised consent and observation boundary questions

**Storage and processing:** Continuous screen capture generates enormous amounts of data. At 1 screenshot/second at reasonable resolution, a full workday generates ~30GB. This requires sophisticated compression, indexing, and selective retention.

### Trajectory for Intellectual Work Observation

The viable path for Lumen is not always-on recording of everything, but **intelligent, consent-based observation of the user's own work:**

**Phase 1 (Now–2027): Explicit capture with smart processing.** User explicitly shares documents, highlights, notes. AI processes deeply.

**Phase 2 (2027–2028): Opt-in screen understanding.** With user permission, the AI observes what the user is reading, writing, and researching on their computer. Uses on-device processing for privacy. Captures context without recording content.

**Phase 3 (2028–2030): Ambient intellectual capture.** With user permission and on-device processing, the AI understands the user's full intellectual workflow — what they read, what they write, what they discuss, what they sketch. All processing local, with only extracted concepts and connections sent to cloud (encrypted).

**Key design principle:** The user must always know what is being captured and have instant, granular control. Ambient capture should feel like an extension of the user's own awareness, not surveillance.

### The On-Device Processing Requirement

Privacy-viable ambient capture *requires* on-device processing — sending continuous screen or audio data to the cloud is both a privacy and bandwidth problem. Apple's approach (3B parameter on-device model with Private Cloud Compute fallback) is the template:

- **On-device:** Continuous observation, entity extraction, concept identification, activity classification
- **Cloud (encrypted):** Deep synthesis, cross-reference, complex reasoning on extracted concepts (not raw capture data)

**Hardware trajectory:** Apple Silicon NPUs, Qualcomm AI Engine, and dedicated AI accelerators are improving rapidly. By 2028, on-device models should be capable enough for sophisticated ambient understanding.

---

## 3. Long-Context Model Trajectory

### Current State

- **1M tokens:** Claude Opus 4.6, Gemini 3.1 Pro (production, widely available)
- **10M tokens:** Llama 4 Scout (production, single GPU)
- **Theoretical:** Research toward 100M+ tokens

### What 10M–100M Token Context Enables

**Your entire knowledge base in context.** At 10M tokens, a personal knowledge system containing thousands of notes, hundreds of papers, and years of conversation history could fit *entirely* within a single context window. This eliminates the retrieval problem — the AI doesn't need to decide what's relevant because everything is available.

**True longitudinal understanding.** With 100M tokens, the AI could process years of the user's intellectual output — every paper they've written, every note they've taken, every conversation they've had — in a single inference. This would enable genuine understanding of the user's intellectual trajectory, not just their current state.

**Elimination of chunking artifacts.** Current RAG systems split documents into chunks, losing cross-chunk context. Long-context models can process entire documents, entire corpora, without fragmentation.

### What Long Context Does NOT Solve

**Attention degradation:** Current long-context models suffer from "lost in the middle" effects — information in the middle of very long contexts receives less attention than information at the beginning or end. This is improving but not solved.

**Cost and latency:** Processing 10M tokens is expensive and slow. Real-time interactive use requires either very efficient models or hybrid approaches (pre-process for indexing, use shorter context for interaction).

**Memory vs context:** Having information in context is not the same as having integrated it into understanding. A 10M token context window is a very large RAM, not a knowledge graph.

### Implication for Lumen

Long-context models are a powerful component but not a replacement for structured memory architecture. The optimal approach:

1. **Long context for synthesis tasks:** When the user asks a question that requires cross-referencing multiple sources, load relevant material into a large context window for reasoning
2. **Structured memory for persistent understanding:** Maintain knowledge graphs, concept maps, and user models as persistent structures that outlive any single context window
3. **Hybrid architecture:** Use long context to periodically "reconsolidate" the structured memory — re-processing the user's knowledge with each new model generation to update understanding

**Timeline:** 10M tokens affordable for consumer use: 2027. 100M tokens practical: 2028–2029. But structured memory remains necessary regardless of context length.

---

## 4. AI-Generated Insight: Beyond Retrieval

### The Current Ceiling

Current AI knowledge tools operate at the **retrieval and connection** level: find relevant information, surface related notes, highlight semantic similarities. This is useful but doesn't generate genuine insight — it doesn't produce understanding that the user could not have reached by reading the same material themselves (given infinite time).

### Research Directions Toward Genuine Synthesis

**Analogical reasoning at scale:** Using structure-mapping principles (Gentner) to detect structural analogies across the user's entire knowledge base. This is the most promising near-term direction — the AI identifies that a pattern in the user's research on topic A has the same relational structure as a pattern they encountered in topic B, despite surface dissimilarity. Humans struggle with this (the retrieval problem) but can evaluate the analogy once it's presented.

**Contradiction and tension detection:** Identifying cases where the user's beliefs, findings, or assumptions in one area are in tension with their beliefs in another area. This requires the AI to have a deep model of the user's intellectual commitments and to reason about consistency across them.

**Gap identification:** Analysing the user's knowledge base to identify areas where understanding is thin, where important questions remain unasked, or where evidence is missing. This is different from "you haven't read about X" — it's "your model of Y has a structural gap at Z."

**Hypothesis generation:** Based on the patterns in the user's knowledge, generating novel hypotheses that are consistent with the user's existing understanding but extend it in new directions. This is the most speculative capability but also the most transformative.

### The Fundamental Challenge

Genuine insight requires understanding, not just pattern matching. Current LLMs excel at surface-level pattern matching (semantic similarity) but struggle with deep structural reasoning. The research on LLMs and analogical reasoning shows mixed results — models can generate plausible analogies but often rely on surface features rather than deep structure.

**Promising approach:** Combine LLM language understanding with explicit structural reasoning (knowledge graphs, structure-mapping engines). The LLM handles natural language comprehension and generation; the structured reasoning system handles relational analysis and analogy detection.

**Timeline:** Reliable structural analogy detection: 2027–2028. Useful contradiction and gap detection: 2026–2027 (simpler, more feasible). Genuine hypothesis generation: 2029+ (requires deeper understanding capabilities than current models possess).

---

## 5. Personalised AI Models

### Current Approaches

**Fine-tuning:** Training a model on the user's data to learn their patterns. Technical challenges:
- Requires substantial data (minimum thousands of examples)
- Risk of overfitting to the user's existing patterns (reinforcing rather than expanding)
- Expensive: proper fine-tuning takes ~2 weeks and the economics work at 10M+ tokens/month
- Model updates require re-fine-tuning

**Mixture-of-LoRAs:** Lightweight adapters that can be trained on personal data while keeping the base model frozen. Different adapters can handle different aspects of the user (writing style, domain knowledge, reasoning patterns). This is the most promising near-term approach — it's efficient, composable, and preserves the base model's general capabilities.

**In-context learning:** Using very long context windows to provide examples of the user's thinking, writing, and reasoning. No parameter updates needed — the model adapts through the examples in its context. Limited by context window size and the depth of adaptation possible without parameter changes.

**Retrieval-augmented personalisation:** Retrieving relevant examples of the user's prior work and using them to condition the model's responses. This is what Mem0 and similar systems do. Effective for surface-level personalisation (tone, vocabulary, preferences) but limited for deep understanding.

### What a 5-Year Personalised Model Could Do

Imagine an AI that has been processing a researcher's intellectual output for five years — every paper they've written, every note they've taken, every conversation about their work, every research direction they've explored and abandoned.

**What it could do that a general model cannot:**

1. **Reason within the user's theoretical framework.** Not just knowing the framework's vocabulary but understanding its assumptions, implications, and edge cases — the way a close collaborator would.

2. **Predict the user's reactions.** Knowing which findings would surprise the user, which arguments they would find compelling, which methodological choices they would approve of.

3. **Identify drift and evolution.** Tracking how the user's thinking has changed over time — which beliefs have been revised, which methods have been refined, which questions have been answered and which remain open.

4. **Generate in the user's voice.** Not just mimicking writing style but generating arguments, framings, and analyses that reflect the user's intellectual commitments and aesthetic preferences.

5. **Serve as a genuine sounding board.** Engaging with new ideas from the user's specific perspective — not generic "that's interesting" responses but substantive intellectual engagement informed by deep familiarity with the user's work.

### Technical Trajectory

**2026–2027:** Reliable LoRA-based personalisation for writing style and domain vocabulary. Basic intellectual modelling through retrieval-augmented personalisation.

**2027–2028:** Deep in-context personalisation using 10M+ token windows containing substantial personal corpora. The model can reason within the user's framework with reasonable fidelity.

**2028–2030:** Continuous personalised adaptation — the model updates its understanding of the user in near-real-time as new information arrives. The personal model becomes a living, evolving representation of the user's intellectual state.

---

## 6. Speculative Possibilities

### Intellectual Digital Twins

The convergence of persistent memory, personalised models, and long context could produce an AI that is, in a meaningful sense, a model of a specific person's intellectual mind. This is not sentience or consciousness — it's a functional model that can predict, emulate, and extend a person's thinking within their domain.

**Applications:**
- Test ideas against a model of yourself at a different career stage
- Have your "digital twin" review new work from your perspective when you're unavailable
- Explore how your current thinking applies to unfamiliar domains
- Model intellectual development trajectories: "if I pursue this direction for three years, where does my framework lead?"

### Collaborative Intellectual Graphs

If multiple users of a system like Lumen opt in (with explicit consent), their individual knowledge graphs could be connected — not sharing raw data, but identifying structural overlaps and potential intellectual synergies. "Your work on X shares structural patterns with another user's work on Y" — enabling discovery of collaborators whose work is structurally related but superficially dissimilar.

**Privacy challenge:** This requires sophisticated privacy-preserving computation (federated learning, secure multi-party computation, or differential privacy) to identify structural similarities without exposing individual knowledge.

### Temporal Knowledge Archaeology

With years of accumulated intellectual data, the AI could perform "archaeology" on the user's intellectual development — tracing how ideas evolved, identifying the sources and experiences that shaped specific beliefs, mapping the genealogy of the user's current understanding. This would be a tool for intellectual self-knowledge.

### Generative Research Assistants

Rather than responding to user queries, the AI could autonomously explore the user's knowledge landscape, identifying promising but unexplored connections, generating research questions, and producing preliminary analyses. The user would wake up to a set of "overnight insights" — connections and questions the AI identified while they were away.

**Prerequisite:** This requires the AI to have a deep enough model of the user's interests, values, and taste to generate insights the user would actually find valuable — not just interesting-looking connections but ones that matter for their specific intellectual project.

### Embodied Intellectual Environments

With AR/VR advances, the knowledge landscape could become a literal landscape — a spatial environment the user walks through, where ideas are places, connections are paths, and the topology reflects the structure of understanding. The AI would manage this environment, ensuring that the spatial arrangement supports the user's current thinking and evolves with their understanding.

### Cross-Generational Knowledge Transfer

A personal AI that has deeply internalised a practitioner's intellectual framework could serve as a bridge for knowledge transfer — helping mentees, students, or successors understand not just *what* the practitioner knew but *how* they thought. This addresses the fundamental problem of tacit knowledge transfer that plagues every field.

---

## Timeline Summary

| Capability | Current State | 2027–2028 | 2029–2030 |
|------------|--------------|-----------|-----------|
| Multimodal capture | Text + images + audio | Universal (video, handwriting, sketches) | Ambient, seamless |
| Context window | 1M (frontier), 10M (research) | 10M (consumer), 100M (frontier) | 100M+ (consumer) |
| On-device processing | 3B models, basic tasks | 7B+ models, sophisticated understanding | Full ambient processing locally |
| Personalisation | Retrieval-augmented, basic LoRA | Deep in-context, reliable LoRA | Continuous adaptive models |
| Structural analogy detection | Semantic similarity only | Reliable cross-domain analogies | Integrated with personal model |
| Genuine insight generation | Connection surfacing | Gap and contradiction detection | Novel hypothesis generation |
| Ambient capture | Opt-in audio (Limitless) | Opt-in screen + audio | Full ambient with on-device privacy |
| Privacy architecture | Cloud-first or local-only | Hybrid (local capture, encrypted cloud reasoning) | Fully local with cloud quality |

---

## Strategic Implications for Lumen

### Build for the trajectory, not just the present

The capabilities available in 2028–2030 will be dramatically more powerful than today. Lumen's architecture should be designed to take advantage of:
- 10M+ token context windows for deep personal reasoning
- On-device processing for privacy-preserving ambient capture
- Personalised LoRA adapters for deep intellectual modelling
- Multimodal understanding across all forms of intellectual work

### The moat is in the data and the model, not the features

As base model capabilities improve, the defensible value in a product like Lumen is not the AI features themselves (any competitor can use the same models) but the *accumulated understanding of the user*. A user who has used Lumen for three years has a personalised intellectual model that cannot be replicated by switching to a competitor. **The persistent knowledge graph and personal intellectual model are the moat.**

### Privacy architecture must be future-proof

The regulatory trajectory is clearly toward stricter data protection. Lumen's architecture should assume the most restrictive privacy regime and build from there. On-device processing for capture, end-to-end encryption for cloud reasoning, and user sovereignty over all data are not just ethical choices — they're strategic choices that align with the regulatory trajectory.

### The "overnight insight" paradigm is the endgame

The most transformative capability — and the one that would genuinely differentiate Lumen from everything else — is an AI that generates valuable intellectual insights autonomously, based on deep understanding of the user's work. This requires the convergence of several capabilities (long context, personalisation, structural reasoning) that won't be simultaneously available until 2028–2030. But it's the capability to build toward.

---

*Sources: Meta AI Blog (Llama 4), Apple ML Research (Foundation Models 2025), Anthropic, OpenAI, arXiv papers on long-context models, Elvex context length comparison, Clarifai AI trends 2026, Nature (multimodal learning), Codingscape LLM comparisons, GLACIS ambient AI compliance guide, American Bar Association, Ambriz v. Google LLC (2025)*
