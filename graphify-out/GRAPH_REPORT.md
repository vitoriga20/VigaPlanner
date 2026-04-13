# Graph Report - .  (2026-04-12)

## Corpus Check
- 124 files ， ~81,269 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 245 nodes ， 319 edges ， 26 communities detected
- Extraction: 100% EXTRACTED ， 0% INFERRED ， 0% AMBIGUOUS
- Token cost: 0 input ， 0 output

## God Nodes (most connected - your core abstractions)
1. `RecordCRUDService` - 12 edges
2. `TaskService` - 10 edges
3. `TaskQueryService` - 9 edges
4. `RecordController` - 8 edges
5. `RecordEventService` - 8 edges
6. `RecordService` - 8 edges
7. `TaskController` - 7 edges
8. `AuthController` - 6 edges
9. `UserController` - 6 edges
10. `AuthService` - 6 edges

## Surprising Connections (you probably didn't know these)
- None detected - all connections are within the same source files.

## Communities

### Community 0 - "Community 0"
Cohesion: 0.09
Nodes (1): AchievementController

### Community 1 - "Community 1"
Cohesion: 0.1
Nodes (3): formatDate(), getEarliestHybridConditionMetDate(), getTaskDates()

### Community 2 - "Community 2"
Cohesion: 0.12
Nodes (5): AuthController, toUserResponse(), AuthService, parseExpiresInToSeconds(), signAccessToken()

### Community 3 - "Community 3"
Cohesion: 0.12
Nodes (0): 

### Community 4 - "Community 4"
Cohesion: 0.16
Nodes (7): computeRecordPoints(), getLevelByPoints(), getPointsToNextLevel(), getProgressToNextLevel(), getScoreRatio(), recomputeTaskPointsAndUpdateUser(), RecordPointsService

### Community 5 - "Community 5"
Cohesion: 0.16
Nodes (3): toUserResponse(), UserController, UserService

### Community 6 - "Community 6"
Cohesion: 0.18
Nodes (1): RecordCRUDService

### Community 7 - "Community 7"
Cohesion: 0.25
Nodes (5): AchievementService, getUserMonthCompletionRate(), getUserStreakDays(), parseYMD(), subtractDays()

### Community 8 - "Community 8"
Cohesion: 0.22
Nodes (0): 

### Community 9 - "Community 9"
Cohesion: 0.2
Nodes (1): TaskCRUDService

### Community 10 - "Community 10"
Cohesion: 0.2
Nodes (1): TaskService

### Community 11 - "Community 11"
Cohesion: 0.33
Nodes (4): getClientRecordTaskId(), getClientTaskId(), getRecordDate(), SyncService

### Community 12 - "Community 12"
Cohesion: 0.25
Nodes (1): TaskQueryService

### Community 13 - "Community 13"
Cohesion: 0.25
Nodes (1): RecordController

### Community 14 - "Community 14"
Cohesion: 0.46
Nodes (1): RecordEventService

### Community 15 - "Community 15"
Cohesion: 0.29
Nodes (1): RecordService

### Community 16 - "Community 16"
Cohesion: 0.29
Nodes (1): TaskController

### Community 17 - "Community 17"
Cohesion: 0.6
Nodes (3): getLevelByPoints(), getPointsToNextLevel(), getProgressToNextLevel()

### Community 18 - "Community 18"
Cohesion: 0.5
Nodes (1): SyncController

### Community 19 - "Community 19"
Cohesion: 1.0
Nodes (0): 

### Community 20 - "Community 20"
Cohesion: 1.0
Nodes (0): 

### Community 21 - "Community 21"
Cohesion: 1.0
Nodes (0): 

### Community 22 - "Community 22"
Cohesion: 1.0
Nodes (0): 

### Community 23 - "Community 23"
Cohesion: 1.0
Nodes (0): 

### Community 24 - "Community 24"
Cohesion: 1.0
Nodes (0): 

### Community 25 - "Community 25"
Cohesion: 1.0
Nodes (0): 

## Knowledge Gaps
- **Thin community `Community 19`** (1 nodes): `run_graphify_update.py`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 20`** (1 nodes): `vite.config.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 21`** (1 nodes): `main.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 22`** (1 nodes): `Achievement.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 23`** (1 nodes): `jest.config.js`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 24`** (1 nodes): `bcryptjs.d.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 25`** (1 nodes): `supertest.d.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.