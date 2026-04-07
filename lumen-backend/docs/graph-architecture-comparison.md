# Graph Architecture Comparison

## Three Options Evaluated

### Option A: LightRAG (arXiv:2410.05779)

**Architecture:** Dual-level retrieval — entity-level (specific facts) + theme-level (global patterns). Builds a knowledge graph from text using LLM extraction, supports incremental updates.

**Pros:**
- Open source, designed for RAG pipelines
- Handles continuous ingestion without full rebuild
- Dual-level retrieval maps well to Lumen's needs (concepts = entities, coherence = themes)

**Cons:**
- Python-native but adds significant infrastructure (graph store, vector store, LLM extraction pipeline)
- Opinionated about graph construction — may conflict with Lumen's existing concept extraction
- Relatively new, less battle-tested at scale

**Verdict:** Interesting but over-engineered for current needs. Worth revisiting when Lumen's graph exceeds 10K nodes.

---

### Option B: pgvector + connections table (IMPLEMENTED)

**Architecture:** Uses the existing `connections` table as a lightweight adjacency list. Application-side BFS for traversal. All data stays in PostgreSQL.

**Implementation:**
- `find_reachable_concepts(concept_id, max_hops=2)` — BFS via iterative Supabase queries
- `find_shortest_path(start, end, max_hops=5)` — BFS pathfinding
- `find_bridge_nodes(craft_id)` — betweenness approximation via connection counting
- `get_neighborhood(node_id, depth)` — full subgraph extraction

**Latency benchmarks (estimated):**
| Query | Estimated Latency | Notes |
|-------|-------------------|-------|
| 2-hop reachability | 200-500ms | Depends on frontier size |
| Shortest path (3 hops) | 300-800ms | Depends on graph density |
| Bridge nodes | 100-200ms | Single query + in-memory |
| Neighborhood (depth=1) | 100-300ms | 2 queries per node |

**Pros:**
- No additional infrastructure — everything in existing Supabase
- Zero operational overhead
- Transactional consistency with the rest of the data
- Good enough for graphs < 5,000 nodes

**Cons:**
- N+1 query problem for multi-hop traversal (1 query per frontier node per hop)
- No native graph query language — all traversal logic in application code
- Performance degrades beyond 2-3 hops
- Cannot efficiently do complex graph algorithms (PageRank, community detection)

---

### Option C: Neo4j (AuraDB or Docker)

**Architecture:** Native property graph database. Nodes = captures + concepts. Edges = connections with types and weights. Cypher query language for traversal.

**Equivalent queries in Cypher:**
```cypher
// 2-hop reachability
MATCH (start:Concept {id: $conceptId})-[*1..2]-(reachable)
RETURN reachable

// Shortest path
MATCH path = shortestPath(
  (a:Concept {id: $startId})-[*..5]-(b:Concept {id: $endId})
)
RETURN path

// Bridge nodes (betweenness centrality)
CALL gds.betweenness.stream('craftGraph')
YIELD nodeId, score
RETURN gds.util.asNode(nodeId).name, score
ORDER BY score DESC LIMIT 10
```

**Pros:**
- Native graph traversal — multi-hop queries are trivial and fast
- Cypher is expressive and readable
- Built-in graph algorithms (betweenness, PageRank, community detection)
- AuraDB free tier: 200K nodes, 400K relationships

**Cons:**
- Separate service to manage (Docker or AuraDB)
- Data sync needed — must mirror Supabase writes to Neo4j
- Additional latency for sync operations
- AuraDB free tier has limitations (auto-pause after 72h inactivity)
- Adds deployment complexity

**Latency benchmarks (estimated):**
| Query | Estimated Latency | Notes |
|-------|-------------------|-------|
| 2-hop reachability | 10-50ms | Native traversal |
| Shortest path (3 hops) | 20-100ms | Native algorithm |
| Bridge nodes (betweenness) | 50-500ms | GDS library |
| Community detection | 100-1000ms | GDS library |

---

## Recommendation

### Now (MVP, < 1,000 nodes): Option B
The connections table + application-side BFS is sufficient. No infrastructure overhead. The bridge detection and coherence detection don't require deep graph traversal — 2-hop is enough.

### Soon (1,000–10,000 nodes): Option B + caching
Add a Redis cache for frequently traversed subgraphs. Pre-compute bridge nodes daily. This extends Option B's useful life significantly.

### Later (10,000+ nodes): Option C (Neo4j)
At this scale, the N+1 query problem becomes real and graph algorithms (community detection, influence propagation) become valuable. Neo4j's Cypher queries will be 10-50x faster than application-side BFS.

### Not recommended: Option A (LightRAG)
LightRAG solves a different problem (RAG retrieval) and adds complexity without proportional benefit. Lumen's concept extraction pipeline is already purpose-built; replacing it with LightRAG's generic approach would lose domain specificity.

---

## Integration with Power Functions

Graph traversal currently enhances bridge detection:
- Standard bridge: vector similarity only (semantic proximity)
- Graph-enhanced bridge: 2-hop traversal finds structurally-linked concepts that aren't semantically similar

Future integration opportunities:
- **Coherence:** Use community detection to find concept clusters instead of DBSCAN on embeddings
- **Articulation:** Follow connection chains to identify recurring traversal patterns
- **Edge:** Use graph centrality to identify which knowledge areas are "islands" vs "hubs"
