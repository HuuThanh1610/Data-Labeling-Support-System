# Admin User CRUD API Documentation

## Overview
This document describes the Admin User Management API endpoints. These endpoints allow administrators to perform CRUD operations on user accounts.

## Base URL
```
http://localhost:8080/api
```

## Authentication
All endpoints require JWT Bearer token authentication with ADMIN role.

```
Authorization: Bearer <your_jwt_token>
```

## Endpoints

### 1. Get All Users (with Pagination)

**GET** `/admin/users`

Get a paginated list of all users in the system.

**Query Parameters:**
- `page` (optional, default: 0) - Page number (0-based)
- `size` (optional, default: 10) - Number of items per page
- `sortBy` (optional, default: "id") - Field to sort by
- `direction` (optional, default: "ASC") - Sort direction (ASC/DESC)

**Example Request:**
```bash
GET /api/admin/users?page=0&size=10&sortBy=username&direction=ASC
Authorization: Bearer <token>
```

**Example Response:**
```json
{
  "success": true,
  "message": "Users retrieved successfully",
  "data": {
    "content": [
      {
        "id": 1,
        "username": "john_doe",
        "email": "john@example.com",
        "fullName": "John Doe",
        "status": "ACTIVE",
        "roleId": 1,
        "roleName": "ADMIN",
        "createdAt": "2026-01-23T10:30:00"
      },
      {
        "id": 2,
        "username": "jane_smith",
        "email": "jane@example.com",
        "fullName": "Jane Smith",
        "status": "ACTIVE",
        "roleId": 2,
        "roleName": "MANAGER",
        "createdAt": "2026-01-23T11:00:00"
      }
    ],
    "pageable": {
      "pageNumber": 0,
      "pageSize": 10
    },
    "totalElements": 2,
    "totalPages": 1
  }
}
```

---

### 2. Get User by ID

**GET** `/admin/users/{id}`

Get detailed information about a specific user.

**Path Parameters:**
- `id` (required) - User ID

**Example Request:**
```bash
GET /api/admin/users/1
Authorization: Bearer <token>
```

**Example Response:**
```json
{
  "success": true,
  "message": "User retrieved successfully",
  "data": {
    "id": 1,
    "username": "john_doe",
    "email": "john@example.com",
    "fullName": "John Doe",
    "status": "ACTIVE",
    "roleId": 1,
    "roleName": "ADMIN",
    "createdAt": "2026-01-23T10:30:00"
  }
}
```

**Error Response (User Not Found):**
```json
{
  "success": false,
  "message": "User not found with id: 999",
  "data": null
}
```

---

### 3. Create New User

**POST** `/admin/users`

Create a new user account.

**Request Body:**
```json
{
  "username": "new_user",
  "email": "newuser@example.com",
  "password": "securePassword123",
  "fullName": "New User",
  "roleId": 3
}
```

**Validation Rules:**
- `username`: Required, 3-50 characters
- `email`: Required, valid email format
- `password`: Required, minimum 6 characters
- `fullName`: Required, max 255 characters
- `roleId`: Required, must be a valid role ID

**Example Request:**
```bash
POST /api/admin/users
Authorization: Bearer <token>
Content-Type: application/json

{
  "username": "annotator1",
  "email": "annotator1@example.com",
  "password": "password123",
  "fullName": "Annotator One",
  "roleId": 4
}
```

**Example Response:**
```json
{
  "success": true,
  "message": "User created successfully",
  "data": {
    "id": 5,
    "username": "annotator1",
    "email": "annotator1@example.com",
    "fullName": "Annotator One",
    "status": "ACTIVE",
    "roleId": 4,
    "roleName": "ANNOTATOR",
    "createdAt": "2026-01-23T14:30:00"
  }
}
```

**Error Response (Duplicate Username):**
```json
{
  "success": false,
  "message": "Username already exists: annotator1",
  "data": null
}
```

---

### 4. Update User

**PUT** `/admin/users/{id}`

Update an existing user's information.

**Path Parameters:**
- `id` (required) - User ID

**Request Body (all fields optional):**
```json
{
  "email": "newemail@example.com",
  "password": "newPassword123",
  "fullName": "Updated Full Name",
  "roleId": 2,
  "status": "DISABLED"
}
```

**Example Request:**
```bash
PUT /api/admin/users/5
Authorization: Bearer <token>
Content-Type: application/json

{
  "fullName": "Annotator One Updated",
  "roleId": 3
}
```

**Example Response:**
```json
{
  "success": true,
  "message": "User updated successfully",
  "data": {
    "id": 5,
    "username": "annotator1",
    "email": "annotator1@example.com",
    "fullName": "Annotator One Updated",
    "status": "ACTIVE",
    "roleId": 3,
    "roleName": "REVIEWER",
    "createdAt": "2026-01-23T14:30:00"
  }
}
```

---

### 5. Update User Status (Soft Delete)

**PATCH** `/admin/users/{id}/status`

Update user status (enable/disable account). This endpoint replaces the delete operation.

**Path Parameters:**
- `id` (required) - User ID

**Query Parameters:**
- `status` (required) - New status: `ACTIVE` or `DISABLED`

**Example Request (Disable User):**
```bash
PATCH /api/admin/users/5/status?status=DISABLED
Authorization: Bearer <token>
```

**Example Response:**
```json
{
  "success": true,
  "message": "User status updated successfully",
  "data": {
    "id": 5,
    "username": "annotator1",
    "email": "annotator1@example.com",
    "fullName": "Annotator One",
    "status": "DISABLED",
    "roleId": 4,
    "roleName": "ANNOTATOR",
    "createdAt": "2026-01-23T14:30:00"
  }
}
```

**Example Request (Re-enable User):**
```bash
PATCH /api/admin/users/5/status?status=ACTIVE
Authorization: Bearer <token>
```

---

## User Status Enum

- `ACTIVE` - User can login and access the system
- `DISABLED` - User cannot login (soft deleted)

---

## Role IDs Reference

Based on your database schema:
- 1: ADMIN
- 2: MANAGER
- 3: REVIEWER
- 4: ANNOTATOR

---

## Error Codes

| Status Code | Description |
|-------------|-------------|
| 200 | Success |
| 201 | Created successfully |
| 400 | Bad request (validation error, duplicate data) |
| 401 | Unauthorized (no token or invalid token) |
| 403 | Forbidden (insufficient permissions) |
| 404 | Not found |
| 500 | Internal server error |

---

## Testing with cURL

### Get All Users
```bash
curl -X GET "http://localhost:8080/api/admin/users?page=0&size=10" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### Get User by ID
```bash
curl -X GET "http://localhost:8080/api/admin/users/1" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### Create User
```bash
curl -X POST "http://localhost:8080/api/admin/users" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "username": "testuser",
    "email": "test@example.com",
    "password": "password123",
    "fullName": "Test User",
    "roleId": 4
  }'
```

### Update User
```bash
curl -X PUT "http://localhost:8080/api/admin/users/5" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "fullName": "Updated Name",
    "roleId": 3
  }'
```

### Disable User
```bash
curl -X PATCH "http://localhost:8080/api/admin/users/5/status?status=DISABLED" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### Enable User
```bash
curl -X PATCH "http://localhost:8080/api/admin/users/5/status?status=ACTIVE" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

---

## Swagger UI

Access the interactive API documentation at:
```
http://localhost:8080/swagger-ui.html
```

---

## Notes

1. **Soft Delete**: The DELETE operation has been replaced with status update (PATCH `/admin/users/{id}/status`). This allows administrators to disable users instead of permanently deleting them.

2. **Password Security**: Passwords are automatically hashed using BCrypt before storage.

3. **Pagination**: All list endpoints support pagination to handle large datasets efficiently.

4. **Role-Based Access**: All endpoints require ADMIN role authentication.

5. **Validation**: Request validation is performed automatically using Jakarta Validation annotations.

6. **Transaction Management**: Create and Update operations are wrapped in transactions to ensure data consistency.
