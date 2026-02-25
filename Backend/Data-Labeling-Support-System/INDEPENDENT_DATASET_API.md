# Independent Dataset API Documentation

## Tổng quan

Hệ thống đã được cập nhật để hỗ trợ **dataset độc lập** (independent datasets) - datasets có thể được tạo trước mà không cần gắn với project ngay lập tức. Sau đó, dataset này có thể được gắn vào project khi cần.

## Luồng mới

### Cũ (trước đây):
1. Tạo project
2. Tạo dataset trực tiếp trong project (bắt buộc phải có project trước)

### Mới (hiện tại):
**Option 1: Tạo dataset độc lập trước**
1. Tạo dataset độc lập (không cần project)
2. Upload ảnh vào dataset
3. Tạo project
4. Gắn dataset vào project

**Option 2: Vẫn giữ cách cũ**
1. Tạo project
2. Tạo dataset trực tiếp trong project (như cũ)

## Thay đổi Database

### Dataset Entity
- `project_id`: Đã thay đổi từ `nullable = false` thành `nullable = true`
- Dataset có thể tồn tại độc lập mà không cần project

## API Endpoints

### 1. Tạo Dataset Độc Lập
```http
POST /datasets
Content-Type: multipart/form-data

Parameters:
- name (String, required): Tên dataset
- storageUrl (String, optional): Storage URL
- files (MultipartFile[], optional): File ZIP hoặc nhiều file ảnh
```

**Response:**
```json
{
  "id": 1,
  "projectId": null,
  "name": "Traffic Signs Dataset",
  "storageUrl": "",
  "itemCount": 0
}
```

### 2. Lấy Tất Cả Datasets
```http
GET /datasets
```

**Response:** Array of datasets (cả independent và attached)

### 3. Lấy Chỉ Independent Datasets
```http
GET /datasets/independent
```

**Response:** Array of independent datasets (chưa gắn vào project)

### 4. Lấy Dataset Theo ID
```http
GET /datasets/{id}
```

### 5. Cập Nhật Dataset
```http
PUT /datasets/{id}
Content-Type: application/json

Body:
{
  "name": "Updated Dataset Name",
  "storageUrl": "/new/path"
}
```

### 6. Gắn Dataset Vào Project
```http
POST /datasets/{id}/attach-to-project/{projectId}
```

**Chức năng:**
- Gắn một independent dataset vào một project cụ thể
- Tự động cập nhật storageUrl để phản ánh việc gắn vào project
- Throw error nếu dataset đã được gắn vào project khác

**Response:**
```json
{
  "id": 1,
  "projectId": 5,
  "name": "Traffic Signs Dataset",
  "storageUrl": "/uploads/projects/5/datasets/1",
  "itemCount": 150
}
```

### 7. Upload Files Vào Independent Dataset
```http
POST /datasets/{id}/upload-files
Content-Type: multipart/form-data

Parameters:
- files (MultipartFile[], required): File ZIP hoặc nhiều file ảnh
```

**Lưu ý:** Chỉ dùng cho independent datasets. Nếu dataset đã được gắn vào project, sử dụng endpoint project-specific.

### 8. Lấy Data Items Của Dataset
```http
GET /datasets/{id}/items
```

### 9. Xóa Dataset
```http
DELETE /datasets/{id}
```

**Chức năng:**
- Soft delete dataset và tất cả data items
- Xóa physical files (tự động xác định thư mục "independent" hoặc "projects/{projectId}")

## API Project-Based (Giữ nguyên)

Các API này vẫn hoạt động bình thường cho việc tạo dataset trực tiếp trong project:

```http
POST   /projects/{projectId}/datasets
GET    /projects/{projectId}/datasets
GET    /projects/{projectId}/datasets/{datasetId}
GET    /projects/{projectId}/datasets/{datasetId}/items
POST   /projects/{projectId}/datasets/{datasetId}/upload-files
DELETE /projects/{projectId}/datasets/{datasetId}
```

## DTOs Mới

### AttachDatasetToProjectRequest.java
```java
public class AttachDatasetToProjectRequest {
    @NotNull
    private Long projectId;
}
```

### UpdateDatasetRequest.java
```java
public class UpdateDatasetRequest {
    @NotBlank
    private String name;
    private String storageUrl;
}
```

## Service Methods Mới

### DatasetService.java

Các methods mới được thêm vào:

1. **createIndependentDataset(CreateDatasetRequest)**: Tạo dataset không gắn với project
2. **getAllDatasets()**: Lấy tất cả datasets
3. **getIndependentDatasets()**: Lấy chỉ independent datasets
4. **updateDataset(Long, UpdateDatasetRequest)**: Cập nhật thông tin dataset
5. **attachDatasetToProject(Long, Long)**: Gắn dataset vào project
6. **uploadFilesToIndependentDataset(Long, List<MultipartFile>)**: Upload files cho independent dataset

## Repository Methods Mới

### DatasetRepository.java

```java
List<Dataset> findByIsDeletedFalse();
List<Dataset> findByProjectIsNullAndIsDeletedFalse();
```

## File Storage

### Independent Datasets
- Thư mục lưu trữ: `/uploads/independent/{datasetId}/`

### Project-Based Datasets
- Thư mục lưu trữ: `/uploads/projects/{projectId}/datasets/{datasetId}/`

Khi gắn independent dataset vào project, storageUrl sẽ được cập nhật tự động.

## Use Cases

### Use Case 1: Chuẩn bị dataset trước khi có project

```
1. POST /datasets (name="Traffic Signs", files=[...])
   -> Response: { id: 10, projectId: null, ... }

2. POST /datasets/10/upload-files (files=[more images...])
   -> Thêm ảnh vào dataset

3. POST /projects (name="Traffic Sign Detection Project")
   -> Response: { id: 25, ... }

4. POST /datasets/10/attach-to-project/25
   -> Gắn dataset vào project
```

### Use Case 2: Tạo dataset trực tiếp cho project (như cũ)

```
1. POST /projects (name="My Project")
   -> Response: { id: 30, ... }

2. POST /projects/30/datasets (name="Dataset 1", files=[...])
   -> Tạo dataset ngay trong project
```

### Use Case 3: Quản lý dataset library

```
1. GET /datasets/independent
   -> Lấy danh sách datasets chưa dùng

2. PUT /datasets/15 (name="Updated Name")
   -> Cập nhật thông tin

3. POST /datasets/15/attach-to-project/20
   -> Gắn vào project khi cần
```

## Security

- Tất cả endpoints tạo/sửa/xóa đều yêu cầu: `@PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")`
- Endpoints đọc dữ liệu không yêu cầu role đặc biệt

## Migration Notes

- Các dataset hiện có trong database vẫn hoạt động bình thường
- Database schema chỉ thay đổi constraint của `project_id` từ NOT NULL thành NULL
- Không cần migration data vì tất cả datasets hiện tại đều đã có project_id
