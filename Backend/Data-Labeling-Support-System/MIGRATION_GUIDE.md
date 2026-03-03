# Migration: Remove project_id from datasets table

## Tại sao phải xóa?

Dataset và Project hiện đang dùng quan hệ **Many-to-Many (N-N)** thông qua bảng join `project_datasets`:

```
datasets (id, name, is_deleted)
    ↕ (Many-to-Many)
project_datasets (project_id, dataset_id)  ← Bảng join
    ↕
projects (id, name, ...)
```

Cột `project_id` trực tiếp trong bảng `datasets` là thiết kế cũ (One-to-Many) và **gây conflict** khi tạo independent dataset.

## Lỗi hiện tại

```
ERROR: null value in column "project_id" of relation "datasets" violates not-null constraint
Detail: Failing row contains (f, 66, null, cat, null).
```

→ Application không thể tạo dataset độc lập vì database bắt buộc `project_id` phải có giá trị.

## Cách chạy migration

### Option 1: Dùng psql (Nhanh nhất)
```bash
cd Backend/Data-Labeling-Support-System
psql -U postgres -d your_database_name -f migration_remove_project_id.sql
```

### Option 2: Dùng pgAdmin / DBeaver
1. Mở file `migration_remove_project_id.sql`
2. Copy toàn bộ nội dung
3. Paste vào SQL Query window
4. Execute (F5)

### Option 3: Chạy từng lệnh thủ công
```sql
-- Xóa constraint NOT NULL
ALTER TABLE datasets ALTER COLUMN project_id DROP NOT NULL;

-- Xóa foreign key constraint
-- (Tên constraint có thể khác, check bằng \d datasets)
ALTER TABLE datasets DROP CONSTRAINT IF EXISTS fk_datasets_projects;

-- Xóa cột project_id
ALTER TABLE datasets DROP COLUMN project_id;
```

## Kiểm tra sau migration

```sql
-- Xem cấu trúc bảng datasets
\d datasets;

-- Hoặc
SELECT column_name, data_type, is_nullable 
FROM information_schema.columns 
WHERE table_name = 'datasets';
```

**Kết quả mong đợi:**
```
 column_name | data_type              | is_nullable
-------------+------------------------+-------------
 id          | bigint                 | NO
 name        | character varying(255) | NO
 is_deleted  | boolean                | NO
```

Không còn cột `project_id` ✓

## Sau khi chạy migration

1. Restart Spring Boot application
2. Test tạo independent dataset → Không còn lỗi
3. Test tạo dataset cho project → Vẫn hoạt động bình thường (dùng bảng join)

## Rollback (nếu cần)

⚠️ **Không nên rollback** vì đã chuyển sang thiết kế Many-to-Many. Nếu cần thiết:

```sql
-- Thêm lại cột project_id (nullable)
ALTER TABLE datasets ADD COLUMN project_id BIGINT;

-- Thêm foreign key
ALTER TABLE datasets 
ADD CONSTRAINT fk_datasets_projects 
FOREIGN KEY (project_id) REFERENCES projects(id);
```

Nhưng điều này sẽ phá vỡ tính năng independent dataset và multi-project dataset.
