---
name: "optimize_app"
description: "Use when user uploads design docs, asks to optimize code, wants to refactor based on architecture, or mentions graphify for code optimization."
---

# Optimize App

This skill provides an end-to-end workflow for optimizing application code based on design documents. It uses graphify to analyze component relationships, applies optimizations, and automatically updates the relationship graph.

## When to Invoke

**Trigger this skill when:**
- User uploads a design document (markdown, PDF, etc.)
- User asks to "optimize the code" or "refactor based on architecture"
- User wants to align implementation with design specifications
- User mentions "graphify" in the context of code optimization

## ⚠️ CRITICAL: Skill Invocation Rules

**You MUST invoke the following skills at their respective phases:**

| Phase | Required Skill | Trigger |
|-------|---------------|---------|
| Phase 1 | `design_creator` | If design doc needs parsing/validation |
| Phase 2 | `graphify` | If graph doesn't exist or needs update |
| **Phase 3** | **`writing-plans`** | **ALWAYS - MUST invoke before generating plan** |
| Phase 3 | `brainstorming` | If exploring multiple optimization options |
| Phase 4 | `executing-plans` | When executing optimizations |
| Phase 4 | `subagent-driven-development` | If optimizations can run in parallel |
| Phase 5 | `verification-before-completion` | Before finalizing changes |
| Phase 6 | `graphify --update` | After code changes |

**相关性 ≥ 1% 即触发** - If a skill has ANY relevance (≥1%), you MUST invoke it.

## Complete Workflow

### Phase 1: Design Document Analysis

**MUST invoke `design_creator` skill if:**
- Design document needs parsing
- Requirements need validation
- Document structure is unclear

1. **Read the uploaded design document**
   - Extract key requirements and constraints
   - Identify affected components and modules
   - Note any performance or architectural requirements

2. **Parse design specifications**
   - Component relationships
   - Data flow patterns
   - API contracts
   - Performance targets

### Phase 2: Graphify Analysis

**MUST invoke `graphify` skill if:**
- Graph doesn't exist (`graphify-out/graph.json` missing)
- Graph is outdated
- Need fresh analysis

1. **Check if graph exists**
   ```
   graphify-out/graph.json
   ```

2. **If no graph exists, run full graphify:**
   ```bash
   python -c "
   from graphify.detect import detect
   from graphify.extract import extract
   from graphify.build import build_from_json
   from graphify.cluster import cluster
   from graphify.export import to_json, to_html
   # ... full pipeline
   "
   ```

3. **If graph exists, run incremental update:**
   ```bash
   python -m graphify --update
   ```

4. **Query relevant subgraphs:**
   - Find nodes matching design document concepts
   - Extract community structure
   - Identify cross-community bridges (high betweenness nodes)
   - Detect potential bottlenecks

### Phase 3: Optimization Planning

**⚠️ MANDATORY: You MUST invoke `writing-plans` skill BEFORE generating any plan document.**

**Do NOT:**
- Generate plan documents directly without invoking `writing-plans`
- Skip skill invocation because "the task is simple"
- Write plans in your own format

**You MUST:**
1. **Invoke `writing-plans` skill first**
2. **Follow the skill's guidance for plan structure**
3. **Use the skill's templates and best practices**

After invoking `writing-plans` skill:

1. **Compare design vs. implementation**
   - Map design components to graph nodes
   - Identify gaps and inconsistencies
   - Find optimization opportunities

2. **Generate optimization plan:**
   - Priority-ranked optimization tasks
   - Estimated impact per optimization
   - Risk assessment for each change

3. **Key metrics to analyze:**
   - **God Nodes**: Components with too many connections (potential refactoring targets)
   - **Low Cohesion Communities**: Modules that should be split
   - **Surprising Connections**: Unexpected dependencies to review
   - **Isolated Nodes**: Undocumented or orphaned components

**Optional: Invoke `brainstorming` skill if:**
- Multiple optimization approaches exist
- Need to explore trade-offs
- User wants creative solutions

### Phase 4: Implementation

**MUST invoke `executing-plans` or `subagent-driven-development` skill**

1. **Execute optimizations in priority order:**
   - High-impact, low-risk changes first
   - Parallelize independent optimizations
   - Track changes for rollback

2. **Common optimization patterns:**
   - Extract god nodes into smaller services
   - Reduce cross-community coupling
   - Add missing abstractions
   - Remove dead code (isolated nodes with no purpose)

### Phase 5: Verification

**MUST invoke `verification-before-completion` skill**

1. **Run tests:**
   ```bash
   npm run test
   npm run typecheck
   npm run build
   ```

2. **Verify design compliance:**
   - All design requirements implemented
   - No regressions introduced
   - Performance targets met

### Phase 6: Graphify Update

**MUST invoke `graphify --update` after code changes**

1. **Re-run graphify after changes:**
   ```bash
   python -m graphify . --update
   ```

2. **Compare before/after metrics:**
   - Node count changes
   - Edge count changes
   - Community structure changes
   - Betweenness centrality shifts

3. **Generate diff report:**
   - What improved
   - What degraded (if any)
   - New surprising connections

### Phase 7: Final Report

1. **Summarize optimizations made:**
   - Files changed
   - Components refactored
   - Metrics improved

2. **Show graph changes:**
   - Before/after community structure
   - New god nodes (if any)
   - Resolved issues

## Example Usage

### Scenario: User uploads a design document

```
User: [uploads design-v2.md] "Please optimize the code based on this design"

AI Actions:
1. Invoke design_creator skill (if needed)
2. Invoke graphify skill
3. Invoke writing-plans skill ← MANDATORY
4. Generate optimization plan
5. Invoke executing-plans skill
6. Invoke verification-before-completion skill
7. Invoke graphify --update
8. Report results
```

### Scenario: User asks to optimize based on architecture

```
User: "Optimize the authentication module based on the architecture"

AI Actions:
1. Invoke graphify skill
2. Invoke writing-plans skill ← MANDATORY
3. Generate optimization plan
4. Invoke executing-plans skill
5. Invoke verification-before-completion skill
6. Invoke graphify --update
```

## Graphify Query Templates

### Find god nodes (refactoring targets)
```python
from graphify.analyze import god_nodes
gods = god_nodes(G)  # Returns nodes with highest degree
```

### Find low-cohesion communities
```python
from graphify.cluster import score_all
cohesion = score_all(G, communities)
low_cohesion = {k: v for k, v in cohesion.items() if v < 0.2}
```

### Find surprising connections
```python
from graphify.analyze import surprising_connections
surprises = surprising_connections(G, communities)
```

### Query specific concept
```python
import networkx as nx
subgraph = nx.bfs_tree(G, source=node_id, depth_limit=3)
```

## Integration with Other Skills

| Phase | Skill | Purpose | Required |
|-------|-------|---------|----------|
| 1 | `design_creator` | Parse/validate design documents | If needed |
| 2 | `graphify` | Analyze code relationships | If graph missing/outdated |
| **3** | **`writing-plans`** | **Create optimization plan** | **✅ ALWAYS** |
| 3 | `brainstorming` | Explore optimization options | Optional |
| 4 | `executing-plans` | Execute optimizations | If executing |
| 4 | `subagent-driven-development` | Parallel optimization tasks | If parallelizable |
| 5 | `verification-before-completion` | Verify changes | If code changed |
| 6 | `graphify --update` | Update relationship graph | If code changed |

## Output Artifacts

After running this skill, the following artifacts are generated:

```
graphify-out/
├── graph.json           # Updated relationship graph
├── graph.html           # Updated visualization
├── GRAPH_REPORT.md      # Updated analysis report
└── optimization-log.md  # New: optimization summary

docs/
└── optimization/
    └── <timestamp>/
        ├── plan.md      # Optimization plan (generated by writing-plans)
        ├── before.json  # Graph state before
        └── after.json   # Graph state after
```

## Best Practices

1. **Always invoke required skills** - Never skip skill invocation
2. **Always verify before committing** - Use `verification-before-completion`
3. **Update graphify after changes** - Keep the graph in sync
4. **Preserve high betweenness nodes** - They're critical paths
5. **Monitor cohesion scores** - Low scores indicate need for refactoring
6. **Review surprising connections** - They may reveal hidden coupling

## Error Handling

- **If graphify fails**: Fall back to manual code analysis
- **If tests fail**: Rollback changes and report issue
- **If design is ambiguous**: Ask user for clarification
- **If optimization is risky**: Require explicit user approval
- **If skill invocation fails**: Report error and suggest manual approach

---

**Note**: This skill orchestrates multiple other skills automatically. The user only needs to provide the design document or optimization request. **You MUST invoke the required skills at each phase.**
