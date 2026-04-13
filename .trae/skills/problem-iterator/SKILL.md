---
name: "problem-iterator"
description: "Analyzes and iterates on problem-solving documents. Invoke when user reports browser/UI bugs, asks to improve solution documents, or when debugging efforts fail."
---

# Problem Analysis and Document Iteration Skill

This skill helps systematically analyze problems, create solution documents, and iterate through multiple versions when initial solutions fail.

## When to Invoke

**Trigger this skill when:**
- User reports a bug that cannot be reproduced or fixed
- User asks to create a problem analysis document
- User says "previous solutions didn't work" or "try again"
- User asks to optimize/improve an existing solution document
- Debugging efforts have failed and you need a new approach

## Critical Investigation Flow (MUST FOLLOW)

### Phase 1: Environment Testing (Highest Priority)

**ALWAYS test these FIRST before any code analysis:**

| Step | Test | Purpose |
|------|------|---------|
| 1.1 | Test in **multiple browsers** | Chrome, Firefox, Edge, Safari |
| 1.2 | Test in **incognito/private mode** | Isolate extension issues |
| 1.3 | Test **with cache cleared** | Isolate cache issues |
| 1.4 | Test on **different devices** | Isolate hardware/system issues |

**NEVER assume the problem is in your code until you've verified it exists across multiple browsers in normal mode.**

### Phase 2: Code Analysis

Only proceed to code analysis after Phase 1 confirms:
- Problem exists in multiple browsers (not browser-specific)
- Problem exists in normal mode (not incognito-only)

### Phase 3: Solution Implementation

After confirming the root cause, create solution documents following the version迭代 pattern.

## Key Questions to Ask

When a user reports a problem, always ask:

```markdown
1. **Browser**: Which browser are you using? Have you tried other browsers?
2. **Incognito test**: Does the problem exist in incognito/private mode?
3. **Extensions**: Do you have browser extensions installed?
4. **Reproduction**: What exact steps reproduce the problem?
5. **Console errors**: Are there any console errors?
```

## Document Version Pattern

When creating solution documents, follow this structure:

### Version Naming
- `v1.md` - Initial analysis and solution
- `v2.md` - Improvements based on review
- `v3.md` - Further refinements
- `vN.md` - Continue iterating until resolved

### Document Template

```markdown
# [Problem Name] Analysis

## 一、问题现象描述
- Core symptoms
- Impact scope
- Reproduction conditions

## 二、根因分析
### 2.1 Known Facts
### 2.2 Possible Causes (with confidence levels)
### 2.3 Verification Methods

## 三、解决方案
- Complete code examples
- Rollback plans

## 四、验证测试
- Test cases
- Browser compatibility matrix

## 五、风险评估
- Risk matrix
- Rollback plan
- Degradation strategy
```

## Iteration Process

When a solution fails:

```
1. Document what was tried and what happened
2. Ask new diagnostic questions
3. Return to Phase 1 - re-test environment factors
4. Don't assume the same approach will work
5. Consider: "Is this really a code problem?"
```

## What to Do When All Solutions Fail

If you've gone through multiple versions and nothing works:

1. **Re-verify the problem** - Test again in different browsers/modes
2. **Ask: Is this a browser-specific issue?**
   - Test in Firefox, Chrome, Edge, Safari
   - If only one browser has the problem → It's a browser issue, not code
3. **Ask: Does incognito mode work?**
   - If incognito works but normal mode doesn't → Extension or cached data issue
4. **Accept the limitation**
   - Document the finding
   - Provide workarounds for users

## Lessons Learned (Case Study)

From the VigaPlanner browser-minimize-problem case:

| What Went Wrong | What We Learned |
|-----------------|-----------------|
| Started with code analysis | ALWAYS test browser differences first |
| Assumed visibilitychange was key | Test in incognito mode first |
| Made 4 versions of code fixes | Problem was browser-specific (Edge only) |
| v4 had comprehensive code fixes | All failed because it's not a code issue |

**Key Insight**: The problem only existed in Microsoft Edge normal mode, not in Firefox, not in Chrome, not in incognito mode. This definitively proves it's an Edge-specific behavior, NOT a code defect.

## Summary Checklist

Before declaring a problem unsolvable or moving to implementation:

- [ ] Tested in Chrome
- [ ] Tested in Firefox  
- [ ] Tested in Edge
- [ ] Tested in incognito/private mode
- [ ] Cleared cache and tested again
- [ ] Verified the problem exists across browsers (or confirmed it's browser-specific)
- [ ] Asked user for console errors
- [ ] Documented all test results

If all above pass and it's a genuine code issue → Proceed with implementation

If it's browser-specific → Document findings, provide workarounds
