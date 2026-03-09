# OdooDotnet Inventory API

Hệ thống **quản lý nhập xuất kho** được xây dựng bằng **ASP.NET Core 9 + Entity Framework Core + SQL Server**.

Ứng dụng cung cấp REST API để quản lý sản phẩm, kho, giao dịch nhập/xuất và theo dõi tồn kho theo thời gian thực.

---

# Tính năng chính

* Quản lý **sản phẩm** (`Product`)
* Quản lý **kho** (`Warehouse`)
* Ghi nhận **giao dịch nhập / xuất kho** (`StockTransaction`)
* **Chặn xuất âm kho** (không đủ tồn sẽ báo lỗi)
* Xem **tồn kho hiện tại** theo sản phẩm / kho
* Xem **lịch sử giao dịch (ledger)**
* **Xác thực JWT** và phân quyền (`Admin`, `User`)
* CRUD đầy đủ cho:

  * Sản phẩm
  * Kho
  * Giao dịch
* Quản lý **tài khoản người dùng** (chỉ `Admin`)
* Admin có thể chọn **Preferred SQL Engine** trong trang hệ thống
* Admin tạo **link reset mật khẩu có hiệu lực 5 phút**
* **Bảng quản lý hóa đơn nhập/xuất dạng Kanban**

  * Backlog
  * In Progress
  * Review
  * Done
    Có thể **kéo thả giống Jira**

---

# Công nghệ sử dụng

## Backend

* .NET 9 Web API
* Entity Framework Core 9
* SQL Server

## Frontend

* Bootstrap 5
* Vanilla JavaScript
* REST API

## Khác

* JWT Authentication
* OpenAPI Specification

---

# Kiến trúc (Base Clean Architecture)

Dự án được tách thành các layer cơ bản để dễ mở rộng:

```
Application/
Infrastructure/
Presentation/
Program.cs
```

## Application

Chứa:

* Business use-case
* Interface service
* Abstraction

## Infrastructure

Chứa:

* EF Core
* Repository
* External services

## Presentation

Chứa:

* API Controllers
* Authentication
* OpenAPI

## Composition Root

`Program.cs`

```csharp
AddApplication();
AddInfrastructure();
AddPresentation();
```

Hiện tại project vẫn nằm trong **1 project**, nhưng có thể tách tiếp thành:

```
Domain
Application
Infrastructure
WebApi
```

khi cần mở rộng hệ thống.

---

# Chạy dự án

```bash
dotnet run --project OdooDotnet.Inventory.csproj --urls http://localhost:5055
```

Sau khi chạy:

| Service | URL                                   |
| ------- | ------------------------------------- |
| API     | http://localhost:5055/api/products    |
| UI      | http://localhost:5055/                |
| OpenAPI | http://localhost:5055/openapi/v1.json |

---

# Chạy bằng Docker

Yêu cầu:

* Docker Desktop

Chạy toàn bộ hệ thống:

```bash
docker compose up -d --build
```

Nếu đã chạy trước đó và thay đổi mật khẩu SQL Server:

```bash
docker compose down -v
docker compose up -d --build
```

Sau khi chạy:

| Service    | Address               |
| ---------- | --------------------- |
| API        | http://localhost:5055 |
| UI         | http://localhost:5055 |
| SQL Server | localhost,1433        |

User mặc định SQL Server:

```
user: sa
password: (xem docker-compose.yml)
```

Dừng hệ thống:

```bash
docker compose down
```

Xóa cả dữ liệu SQL Server:

```bash
docker compose down -v
```

⚠️ **Lưu ý bảo mật:**
Hãy thay đổi biến môi trường `MSSQL_SA_PASSWORD` trước khi dùng trong môi trường production.

---

# Endpoint chính

## Products

```
GET    /api/products
POST   /api/products
```

## Warehouses

```
GET    /api/warehouses
POST   /api/warehouses
```

## Inventory

```
POST   /api/inventory/transactions
GET    /api/inventory/stocks
GET    /api/inventory/ledger
```

---

# UI và Đa ngôn ngữ

UI được serve trực tiếp từ:

```
wwwroot/index.html
```

Giao diện sử dụng:

* Bootstrap 5
* Custom theme (`wwwroot/css/app.css`)

Hỗ trợ **đa ngôn ngữ VI / EN**.

File i18n:

```
wwwroot/locales/vi.json
wwwroot/locales/en.json
```

Frontend gọi trực tiếp API trong cùng host.

---

# Tài khoản mặc định

### Admin

```
username: admin
password: admin123
```

### User

```
username: staff
password: staff123
```

Khuyến nghị **đổi mật khẩu sau lần đăng nhập đầu tiên**.

---

# Reset mật khẩu bằng link

Admin có thể reset mật khẩu cho user.

Quy trình:

1. Vào tab **Tài khoản**
2. Bấm **Đặt lại mật khẩu**
3. Hệ thống tạo link:

```
/?token=...
```

Link có hiệu lực **5 phút**.

User mở link → nhập mật khẩu mới → xác nhận.

---

# Dữ liệu mẫu (Seed Data)

Khi ứng dụng chạy lần đầu, hệ thống sẽ tạo dữ liệu mẫu.

### Products

```
SP001
SP002
```

### Warehouses

```
WH-HCM
WH-HN
```

### Transactions

```
Nhập kho ban đầu SP001 tại WH-HCM
```

---

# Cấu hình Database

Mặc định sử dụng:

```
(localdb)\MSSQLLocalDB
```

Nếu muốn dùng SQL Server khác, chỉnh trong:

```
appsettings.json
```

---

# Mapping với nghiệp vụ Odoo

| Odoo Model        | Inventory API      |
| ----------------- | ------------------ |
| `stock.picking`   | `StockTransaction` |
| `product.product` | `Product`          |
| `stock.warehouse` | `Warehouse`        |

Có thể thêm service **JSON-RPC integration với Odoo** trong layer:

```
Infrastructure/Services
```

---

# License

MIT License
