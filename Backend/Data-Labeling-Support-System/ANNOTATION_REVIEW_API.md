# Annotation & Review API Documentation

## Overview
This document describes the complete annotation and review workflow APIs that have been implemented to support the data labeling process.

## Architecture

### Components Created

#### 1. DTOs (Data Transfer Objects)

**Annotation DTOs:**
- `SaveAnnotationRequest` - Request to create/update annotation
- `AnnotationResponse` - Response containing annotation details
- `DataItemResponse` - Response containing data item with annotation status
- `AnnotationStatsResponse` - Statistics about annotation progress

**Review DTOs:**
- `ReviewRequest` - Request to submit a review decision
- `ReviewResponse` - Response containing review details
- `PendingAnnotationResponse` - Response for annotations awaiting review
- `ReviewStatsResponse` - Statistics about review progress

#### 2. Services

**AnnotationService:**
- Handles all annotation business logic
- Manages permission checking for annotators
- Tracks annotation status and statistics

**ReviewService:**
- Handles all review business logic
- Manages permission checking for reviewers
- Tracks review status and statistics

#### 3. Controllers

**AnnotationController:**
- Exposes REST endpoints for annotation operations
- Base path: `/api/annotations`

**ReviewController:**
- Exposes REST endpoints for review operations
- Base path: `/api/reviews`

#### 4. Model Updates

**Project.java:**
- Added `datasets` collection for easy navigation

**Dataset.java:**
- Added `dataItems` collection for easy navigation

#### 5. Exception Handling

- `ResourceNotFoundException` - For resources not found (404)
- `UnauthorizedException` - For unauthorized access (403)
- Updated `GlobalExceptionHandler` to handle new exceptions

---

## API Endpoints

### Annotation APIs

#### 1. Get Data Items to Annotate
```
GET /api/annotations/projects/{projectId}/datasets/{datasetId}/items
```
**Description:** Get list of data items available for annotation in a dataset

**Authorization:** Project member with ANNOTATOR role

**Response:**
```json
{
  "success": true,
  "message": "Data items retrieved successfully",
  "data": [
    {
      "id": 1,
      "datasetId": 1,
      "fileName": "image001.jpg",
      "fileUrl": "/uploads/projects/1/datasets/1/image001.jpg",
      "metadata": {},
      "hasAnnotation": false,
      "existingAnnotationId": null
    }
  ]
}
```

#### 2. Save Annotation
```
POST /api/annotations/projects/{projectId}
```
**Description:** Create or update an annotation for a data item

**Authorization:** Project member with ANNOTATOR role

**Request Body:**
```json
{
  "dataItemId": 1,
  "resultData": {
    "labels": ["cat"],
    "boundingBox": {
      "x": 100,
      "y": 100,
      "width": 200,
      "height": 200
    }
  },
  "timeSpentSeconds": 45
}
```

**Response:**
```json
{
  "success": true,
  "message": "Annotation saved successfully",
  "data": {
    "id": 1,
    "dataItemId": 1,
    "dataItemFileName": "image001.jpg",
    "dataItemFileUrl": "/uploads/projects/1/datasets/1/image001.jpg",
    "annotatorId": 5,
    "annotatorName": "John Doe",
    "resultData": {...},
    "timeSpentSeconds": 45,
    "createdAt": "2026-02-24T10:30:00",
    "reviewStatus": "NOT_REVIEWED",
    "reviewComment": null
  }
}
```

#### 3. Get Annotation by ID
```
GET /api/annotations/{annotationId}
```
**Description:** Get details of a specific annotation

**Authorization:** Project member

**Response:** Same as Save Annotation response

#### 4. Get My Annotations
```
GET /api/annotations/projects/{projectId}/my-annotations
```
**Description:** Get all annotations created by current user in a project

**Authorization:** Project member

**Response:** Array of AnnotationResponse objects

#### 5. Get Annotation Statistics
```
GET /api/annotations/projects/{projectId}/stats
```
**Description:** Get annotation progress statistics for a project

**Authorization:** Project member

**Response:**
```json
{
  "success": true,
  "message": "Annotation statistics retrieved successfully",
  "data": {
    "totalItems": 100,
    "annotatedItems": 45,
    "pendingItems": 30,
    "approvedItems": 10,
    "rejectedItems": 2,
    "needFixItems": 3,
    "completionPercentage": 45.0
  }
}
```

#### 6. Delete Annotation
```
DELETE /api/annotations/{annotationId}
```
**Description:** Delete an annotation (only if not reviewed)

**Authorization:** Annotation owner

**Response:**
```json
{
  "success": true,
  "message": "Annotation deleted successfully",
  "data": null
}
```

---

### Review APIs

#### 1. Get Pending Annotations for Review
```
GET /api/reviews/projects/{projectId}/pending
```
**Description:** Get list of annotations waiting for review in a project

**Authorization:** Project member with REVIEWER role

**Response:**
```json
{
  "success": true,
  "message": "Pending annotations retrieved successfully",
  "data": [
    {
      "annotationId": 1,
      "dataItemId": 1,
      "dataItemFileName": "image001.jpg",
      "dataItemFileUrl": "/uploads/projects/1/datasets/1/image001.jpg",
      "annotatorId": 5,
      "annotatorName": "John Doe",
      "resultData": {...},
      "timeSpentSeconds": 45,
      "annotatedAt": "2026-02-24T10:30:00",
      "projectId": 1,
      "projectName": "Image Classification Project"
    }
  ]
}
```

#### 2. Get All Pending Annotations
```
GET /api/reviews/pending/all
```
**Description:** Get all annotations waiting for review across all projects where user is a reviewer

**Authorization:** Authenticated user with REVIEWER role in any project

**Response:** Array of PendingAnnotationResponse objects

#### 3. Submit Review
```
POST /api/reviews
```
**Description:** Submit a review decision for an annotation

**Authorization:** Project member with REVIEWER role (cannot review own annotations)

**Request Body:**
```json
{
  "annotationId": 1,
  "status": "APPROVED",
  "comment": "Great work! Accurate labeling."
}
```

**Status Options:**
- `APPROVED` - Annotation is correct
- `REJECTED` - Annotation is incorrect and needs to be redone
- `NEED_FIX` - Annotation needs minor corrections
- `PENDING` - Review is pending

**Validation:**
- `comment` is required when status is `REJECTED` or `NEED_FIX`

**Response:**
```json
{
  "success": true,
  "message": "Review submitted successfully",
  "data": {
    "id": 1,
    "annotationId": 1,
    "reviewerId": 3,
    "reviewerName": "Jane Smith",
    "status": "APPROVED",
    "comment": "Great work! Accurate labeling.",
    "reviewedAt": "2026-02-24T11:00:00"
  }
}
```

#### 4. Get Review History
```
GET /api/reviews/annotations/{annotationId}/history
```
**Description:** Get all reviews for a specific annotation

**Authorization:** Project member

**Response:** Array of ReviewResponse objects

#### 5. Get My Reviews
```
GET /api/reviews/projects/{projectId}/my-reviews
```
**Description:** Get all reviews submitted by current user in a project

**Authorization:** Project member

**Response:** Array of ReviewResponse objects

#### 6. Get Review Statistics
```
GET /api/reviews/projects/{projectId}/stats
```
**Description:** Get review progress statistics for a project

**Authorization:** Project member

**Response:**
```json
{
  "success": true,
  "message": "Review statistics retrieved successfully",
  "data": {
    "totalAnnotations": 100,
    "pendingReview": 45,
    "approved": 40,
    "rejected": 10,
    "needFix": 5,
    "reviewCompletionRate": 50.0
  }
}
```

#### 7. Update Review
```
PUT /api/reviews/{reviewId}
```
**Description:** Update an existing review

**Authorization:** Review owner

**Request Body:** Same as Submit Review

**Response:** ReviewResponse object

---

## Workflow

### Typical Annotation Workflow

1. **Project Manager** creates a project with datasets
2. **Project Manager** assigns team members:
   - Annotators to label data
   - Reviewers to review annotations
3. **Annotator:**
   - Gets list of data items to annotate
   - Creates annotations for each data item
   - Can update annotations before review
   - Views their annotation statistics
4. **Reviewer:**
   - Gets list of pending annotations
   - Reviews each annotation
   - Approves, rejects, or requests fixes
   - Can update reviews if needed
5. **Annotator** (if fixes needed):
   - Sees annotation marked as NEED_FIX
   - Updates annotation based on feedback
   - Annotation goes back to review queue

### State Transitions

**Annotation States:**
1. `NOT_REVIEWED` - Initial state after creation
2. `PENDING` - Waiting for review
3. `APPROVED` - Review approved
4. `REJECTED` - Review rejected
5. `NEED_FIX` - Needs corrections

**Protected Operations:**
- Cannot update annotation after APPROVED
- Cannot review own annotations
- Cannot delete annotation after review
- Only project members with correct role can perform actions

---

## Permission Model

### Role-Based Access Control

#### ANNOTATOR
- Can view data items in assigned projects
- Can create/update annotations
- Can delete own annotations (if not reviewed)
- Can view own annotation statistics

#### REVIEWER
- Can view all annotations in assigned projects
- Can submit reviews
- Can update own reviews
- Cannot review own annotations
- Can view review statistics

#### MANAGER
- Has all ANNOTATOR and REVIEWER permissions
- Can assign team members
- Can manage project settings

---

## Error Handling

### Common Error Responses

**400 Bad Request:**
```json
{
  "success": false,
  "message": "Invalid request data",
  "errors": {
    "dataItemId": "Data item ID is required"
  }
}
```

**403 Forbidden:**
```json
{
  "success": false,
  "message": "You must be a ANNOTATOR to perform this action"
}
```

**404 Not Found:**
```json
{
  "success": false,
  "message": "Annotation not found: 123"
}
```

---

## Testing the APIs

### Prerequisites
1. Create a project with datasets and data items
2. Add users to the project with appropriate roles
3. Use JWT token for authentication

### Example cURL Commands

**Get data items to annotate:**
```bash
curl -X GET "http://localhost:8080/api/annotations/projects/1/datasets/1/items" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

**Save annotation:**
```bash
curl -X POST "http://localhost:8080/api/annotations/projects/1" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "dataItemId": 1,
    "resultData": {"label": "cat"},
    "timeSpentSeconds": 30
  }'
```

**Submit review:**
```bash
curl -X POST "http://localhost:8080/api/reviews" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "annotationId": 1,
    "status": "APPROVED",
    "comment": "Looks good!"
  }'
```

---

## Implementation Notes

### Permission Checking
Both services implement role-based permission checking:
- `verifyProjectMember()` - Checks user has specific role
- `verifyProjectAccess()` - Checks user is any project member

### Transaction Management
All write operations use `@Transactional` to ensure data consistency.

### Lazy Loading
Models use lazy loading for relationships to optimize performance. Collections are only loaded when accessed.

### Future Enhancements
1. **Task Assignment:** Link annotations to specific tasks
2. **Consensus:** Support multiple annotators per item
3. **Quality Metrics:** Track annotator accuracy
4. **Batch Operations:** Support bulk review/approval
5. **Notifications:** Alert users of review status changes
6. **Export:** Export annotations in various formats
