# Reviewer Flow Matrix

This matrix is a practical checklist for manual E2E verification of the current reviewer flow.

## 1) Start Review Task

| Item | Value |
|---|---|
| Endpoint | `PUT /api/review-tasks/{reviewTaskId}/start` |
| Pre-condition | `review_tasks.status = PENDING_REVIEW` (or backward-compatible `ASSIGNED`) |
| Expected DB | `review_tasks.status -> IN_PROGRESS` |
| Expected FE | Review detail opens with editable decisions |

Request:
```http
PUT /api/review-tasks/101/start
```

Response (example):
```json
{
  "success": true,
  "data": {
    "id": 101,
    "status": "IN_PROGRESS"
  }
}
```

## 2) Submit Decisions (All Approved Path)

| Item | Value |
|---|---|
| Endpoint | `POST /api/reviews` (one call per annotation), or `PUT /api/reviews/{reviewId}` for re-review update |
| Pre-condition | Review task is `IN_PROGRESS` |
| Expected DB | `reviews.status = APPROVED` for all reviewed annotations |
| Expected FE | Submit success, reviewer can click `Complete` |

Create review request example:
```json
{
  "annotationId": 5001,
  "status": "APPROVED",
  "comment": "",
  "errorTypeIds": [],
  "reviewTaskId": 101
}
```

Then complete:
```http
PUT /api/review-tasks/101/complete
```

Expected DB after complete:
- `review_tasks.status -> COMPLETED`

## 3) Reject + Request Relabel Path

| Item | Value |
|---|---|
| Endpoint 1 | `POST /api/reviews` or `PUT /api/reviews/{reviewId}` with `status = REJECTED` |
| Endpoint 2 | `PUT /api/review-tasks/{reviewTaskId}/request-relabel` |
| Pre-condition | Review task is `IN_PROGRESS` and at least one latest review in this task is `REJECTED` |
| Expected DB | `annotator_tasks.status -> REWORK_REQUIRED`, `review_tasks.status -> WAITING_RELABEL_RESULT` |
| Expected WS | `PROJECT_TASK_REFRESH_REQUIRED` with reason `RELABEL_REQUESTED` |
| Expected FE | Redirect back to reviewer queue, no `complete` call in this branch |

Reject request example:
```json
{
  "annotationId": 5002,
  "status": "REJECTED",
  "comment": "Wrong label",
  "errorTypeIds": [3],
  "reviewTaskId": 101
}
```

Relabel request:
```http
PUT /api/review-tasks/101/request-relabel
```

## 4) Annotator Resubmits, Reviewer Re-reviews

| Item | Value |
|---|---|
| Annotator endpoint | `PUT /api/annotator-tasks/{annotatorTaskId}/submit` from `REWORK_REQUIRED` |
| Expected DB | `annotator_tasks.status -> RELABEL_SUBMITTED`, `review_tasks.status -> PENDING_REVIEW` |
| Expected WS | `PROJECT_TASK_REFRESH_REQUIRED` with reason `ANNOTATOR_TASK_SUBMITTED` |
| Reviewer endpoint | Re-open detail, submit reviews again (`POST/PUT /api/reviews`), then `PUT /api/review-tasks/{id}/complete` |

## 5) Negative Checks

1. `PUT /api/review-tasks/{id}/complete` must fail when status is not `IN_PROGRESS`.
2. `PUT /api/review-tasks/{id}/request-relabel` must fail when:
   - review task is not `IN_PROGRESS`, or
   - no latest rejected annotation exists in this review task.
3. Reviewer FE must not auto-call `complete` after successful `request-relabel`.

## Quick Test Checklist

1. New review task starts from `PENDING_REVIEW`.
2. Reviewer opens detail from queue and task moves to `IN_PROGRESS`.
3. Reject path changes to `WAITING_RELABEL_RESULT` and sends relabel refresh event.
4. Annotator relabel submit brings review task back to `PENDING_REVIEW`.
5. Reviewer completes successfully only from `IN_PROGRESS`.
