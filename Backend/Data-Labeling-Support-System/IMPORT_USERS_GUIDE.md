# Import Users from Excel

## Endpoint
`POST /admin/users/import`

## Authentication
Requires ADMIN role

## Request
- **Content-Type**: `multipart/form-data`
- **Parameter**: `file` - Excel file (.xlsx)

## Excel File Format

### Column Structure (Row 1 - Header):
| username | email | password | fullName | roleName |
|----------|-------|----------|----------|----------|

### Data Rows (Starting from Row 2):
| username | email | password | fullName | roleName |
|----------|-------|----------|----------|----------|
| john.doe | john@example.com | password123 | John Doe | MANAGER |
| jane.smith | jane@example.com | pass456 | Jane Smith | ANNOTATOR |
| bob.wilson | bob@example.com | secure789 | Bob Wilson | REVIEWER |

## Field Requirements

### username
- **Required**: Yes
- **Type**: String
- **Description**: Unique username for the user
- **Must be unique**: Yes

### email
- **Required**: Yes
- **Type**: String
- **Description**: User's email address
- **Must be unique**: Yes

### password
- **Required**: Yes
- **Type**: String
- **Description**: User's password (will be encrypted)

### fullName
- **Required**: No
- **Type**: String
- **Description**: User's full name

### roleName
- **Required**: Yes
- **Type**: String
- **Allowed values**: 
  - `MANAGER`
  - `ANNOTATOR`
  - `REVIEWER`
- **Note**: `ADMIN` role is **NOT** allowed for import

## Response Format

```json
{
  "success": true,
  "message": "Import completed: 2 successful, 1 failed out of 3 total rows",
  "data": {
    "totalRows": 3,
    "successCount": 2,
    "failureCount": 1,
    "successfulUsers": [
      {
        "id": 1,
        "username": "john.doe",
        "email": "john@example.com",
        "fullName": "John Doe",
        "status": "ACTIVE",
        "roleId": 2,
        "roleName": "MANAGER",
        "createdAt": "2026-02-03T10:30:00"
      }
    ],
    "errors": [
      {
        "row": 3,
        "username": "duplicate.user",
        "email": "duplicate@example.com",
        "error": "Username already exists"
      }
    ]
  }
}
```

## Common Errors

1. **Username already exists**: The username is already taken
2. **Email already exists**: The email is already registered
3. **Role not found**: Invalid role name provided
4. **Cannot import user with ADMIN role**: Attempted to import ADMIN user (not allowed)
5. **Username is required**: Missing username in a row
6. **Email is required**: Missing email in a row
7. **Password is required**: Missing password in a row
8. **Role name is required**: Missing role name in a row

## Example cURL Command

```bash
curl -X POST "http://localhost:8080/admin/users/import" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -F "file=@users.xlsx"
```

## Important Notes

1. **Header row is mandatory**: First row must contain column headers
2. **Data starts from row 2**: Actual user data should start from the second row
3. **All validations apply**: Same validation rules as single user creation
4. **Transaction handling**: Each user is created independently; failures don't affect successful imports
5. **No ADMIN imports**: Cannot import users with ADMIN role for security reasons
6. **Password encryption**: All passwords are automatically encrypted before storage
7. **Default status**: All imported users are set to ACTIVE status

## Tips for Best Results

1. Use the exact column names in the header row
2. Ensure all required fields are filled
3. Check for duplicate usernames/emails before import
4. Use valid role names (case-insensitive, will be converted to uppercase)
5. Review the error list in the response to fix any failed imports
