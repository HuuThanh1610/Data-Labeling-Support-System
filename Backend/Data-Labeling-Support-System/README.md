# Data Labeling Support System - Backend

## Cấu hình và Hướng dẫn Sử dụng

### 1. Cấu hình Database PostgreSQL

Trước khi chạy ứng dụng, cần cài đặt và cấu hình PostgreSQL:

```sql
CREATE DATABASE data_labeling_db;
```

Hoặc tạo database bằng psql:
```bash
psql -U postgres
CREATE DATABASE data_labeling_db;
\q
```

### 2. Cấu hình application.properties

File `application.properties` đã được cấu hình đầy đủ:
- **Database**: PostgreSQL (localhost:5432)
- **Username**: postgres
- **Password**: postgres (thay đổi theo cấu hình của bạn)
- **Hibernate DDL**: update (tự động tạo/cập nhật bảng)
- **JWT Secret**: Đã cấu hình sẵn (nên thay đổi trong production)
- **JWT Expiration**: 1 giờ cho access token, 24 giờ cho refresh token

### 3. Roles trong Hệ thống

Hệ thống có 4 roles chính:
- **ADMIN**: Toàn quyền quản trị hệ thống
- **MANAGER**: Quản lý dự án và người dùng
- **REVIEWER**: Xem xét và duyệt dữ liệu đã được label
- **ANNOTATOR**: Thực hiện việc gán nhãn dữ liệu (role mặc định khi đăng ký)

### 4. Phân quyền API

#### Public endpoints (không cần authentication):
- `POST /api/auth/register` - Đăng ký tài khoản mới
- `POST /api/auth/login` - Đăng nhập
- Swagger UI: `/api/swagger-ui.html`
- API Docs: `/api/v3/api-docs`

#### Protected endpoints (cần authentication):
- `GET /api/profile` - Xem thông tin cá nhân (tất cả user đã đăng nhập)
- `GET /api/annotator/label` - Label dữ liệu (tất cả user)

#### Admin only:
- `GET /api/admin/dashboard` - Dashboard quản trị

#### Manager & Admin:
- `GET /api/manager/projects` - Quản lý dự án

#### Reviewer, Manager & Admin:
- `GET /api/reviewer/review` - Xem xét dữ liệu

### 5. Cách chạy ứng dụng

```bash
# Build project
mvn clean install

# Run application
mvn spring-boot:run
```

Ứng dụng sẽ chạy tại: `http://localhost:8080/api`

### 6. Truy cập Swagger UI

Sau khi ứng dụng chạy, truy cập:
```
http://localhost:8080/api/swagger-ui.html
```

### 7. Test API với Swagger

#### Bước 1: Đăng ký tài khoản
```json
POST /api/auth/register
{
  "username": "testuser",
  "email": "test@example.com",
  "password": "Test@123",
  "fullName": "Test User"
}
```

#### Bước 2: Đăng nhập
```json
POST /api/auth/login
{
  "username": "testuser",
  "password": "Test@123"
}
```

Response sẽ trả về access token:
```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

#### Bước 3: Authorize trong Swagger
1. Click nút **Authorize** trên Swagger UI
2. Nhập: `Bearer <access_token>` (thay `<access_token>` bằng token nhận được)
3. Click **Authorize**

#### Bước 4: Test các API khác
Bây giờ bạn có thể gọi các API protected như `/api/profile`, `/api/annotator/label`

### 8. Database Schema

Hệ thống sẽ tự động tạo các bảng sau:

#### Table: roles
- `id` (bigint, primary key, auto increment)
- `name` (varchar, unique) - ADMIN, MANAGER, REVIEWER, ANNOTATOR

#### Table: users
- `id` (bigint, primary key, auto increment)
- `username` (varchar, unique, not null)
- `email` (varchar, unique, not null)
- `password_hash` (varchar, not null)
- `full_name` (varchar)
- `status` (varchar) - ACTIVE, DISABLED
- `role_id` (bigint, foreign key -> roles.id)
- `created_at` (timestamp)

#### Table: refresh_tokens
- `id` (bigint, primary key)
- `user_id` (bigint, foreign key -> users.id)
- `token_hash` (varchar)
- `expires_at` (timestamp)
- `revoked` (boolean)

### 9. Security Features

- **JWT Authentication**: Sử dụng JWT token cho authentication
- **Password Encryption**: BCrypt để mã hóa mật khẩu
- **Role-based Authorization**: Phân quyền theo role
- **Stateless Sessions**: Không lưu session trên server
- **CORS**: Đã cấu hình (có thể điều chỉnh theo nhu cầu)

### 10. Logging

Ứng dụng đã bật logging cho:
- SQL queries (Hibernate)
- Security events
- Application debug logs

Logs sẽ hiển thị trong console khi chạy ứng dụng.

### 11. Development Tips

- Khi thay đổi model, Hibernate sẽ tự động update schema (mode: update)
- Có thể chuyển sang `ddl-auto=create-drop` để reset database mỗi lần chạy (chỉ dùng development)
- Nhớ thay đổi JWT secret trong production
- Cân nhắc dùng environment variables cho sensitive data

### 12. Troubleshooting

**Lỗi kết nối database:**
- Kiểm tra PostgreSQL đang chạy
- Kiểm tra username/password trong application.properties
- Kiểm tra port 5432 không bị chiếm dụng
- Đảm bảo database `data_labeling_db` đã được tạo

**Lỗi 401 Unauthorized:**
- Kiểm tra token đã expired chưa
- Kiểm tra format: `Bearer <token>`
- Kiểm tra role có quyền truy cập endpoint không

**Lỗi 403 Forbidden:**
- User không có role phù hợp để truy cập endpoint
- Kiểm tra annotation `@PreAuthorize` trong controller
