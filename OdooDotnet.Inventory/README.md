# OdooDotnet Inventory

Hệ thống **quản lý nhập xuất kho** được xây dựng bằng **ASP.NET Core 9 + Entity Framework Core + SQL Server**.

Ứng dụng cung cấp REST API và giao diện SPA để quản lý sản phẩm, kho, giao dịch nhập/xuất và theo dõi tồn kho theo thời gian thực.

---

## Tính năng chính

* Quản lý **sản phẩm** (`Product`) — SKU, tên, đơn vị
* Quản lý **kho** (`Warehouse`) — mã, tên, thành phố / quận-xã / địa chỉ cụ thể
* Ghi nhận **giao dịch nhập / xuất kho** (`StockTransaction`) với ngày giao dịch (date picker)
* **Chặn xuất âm kho** (không đủ tồn sẽ báo lỗi)
* Xem **tồn kho hiện tại** theo sản phẩm / kho
* Xem **lịch sử giao dịch (ledger)** với bộ lọc
* **Xác thực JWT** và phân quyền (`Admin`, `User`)
* CRUD đầy đủ cho sản phẩm, kho, giao dịch, tài khoản
* Quản lý **tài khoản người dùng** (chỉ `Admin`)
* Admin có thể chọn **Preferred SQL Engine** trong trang hệ thống
* Admin tạo **link reset mật khẩu có hiệu lực 5 phút**
* **Bảng quản lý hóa đơn nhập/xuất dạng Kanban** (Backlog → In Progress → Review → Done) — kéo thả giống Jira
* **Dashboard KPI**: tổng sản phẩm, kho, tồn kho, nhập/xuất hôm nay
* **Đa ngôn ngữ** Tiếng Việt / English
* **Form editor dạng modal** với layout dọc, label rõ ràng, validate input
* **Responsive** — hoạt động trên desktop và mobile

---

## Công nghệ sử dụng

| Layer    | Công nghệ                                          |
| -------- | --------------------------------------------------- |
| Backend  | .NET 9 Web API, Entity Framework Core 9, SQL Server |
| Frontend | Bootstrap 5.3.3, Bootstrap Icons 1.11.3, Vanilla JS |
| Font     | Google Fonts (Manrope, Nunito Sans)                  |
| Auth     | JWT Bearer Token                                     |
| Deploy   | Docker Compose (SQL Server + API)                    |

---

## Kiến trúc (Clean Architecture)

```
OdooDotnet.Inventory/
├── Domain/
│   ├── Entities/         # Product, Warehouse, StockTransaction, AppUser, ...
│   └── Enums/            # TransactionType, TransactionStage, UserRole
├── Application/
│   ├── Dtos/             # Request/Response records
│   └── Services/         # PasswordHasher, JwtTokenService, ...
├── Infrastructure/
│   └── Persistence/      # InventoryDbContext, DatabaseInitializer
├── Presentation/
│   ├── Controllers/      # API Controllers (Auth, Products, Warehouses, ...)
│   ├── ViewComponents/   # Razor ViewComponents cho các module
│   └── ViewModels/       # ShellConfigViewModel
├── Views/                # Razor views + shared layouts
├── wwwroot/              # SPA frontend (xem chi tiết bên dưới)
└── Program.cs            # Composition Root
```

### Frontend (SPA)

```
wwwroot/
├── index.html                    # Shell SPA — async template loader
├── templates/                    # 12 HTML fragments
│   ├── topbar.html, sidebar.html, toolbar.html
│   ├── auth.html, editor-modal.html
│   ├── products.html, warehouses.html, transactions.html
│   ├── stocks.html, ledger.html, users.html, system.html
├── css/
│   ├── app.css                   # CSS import aggregator
│   ├── base/                     # variables.css, layout.css
│   ├── components/               # forms, kanban, cards, tables, sidebar, ...
│   └── responsive.css
├── js/
│   ├── app.js                    # Entry point — initApp()
│   ├── base/widgets.js           # Toast, dialog, inline alert
│   ├── core/                     # state, api, ui, utils
│   └── views/                    # forms, actions, products, warehouses, ...
└── locales/
    ├── vi.json
    └── en.json
```

---

## Chạy dự án

### Chạy local (yêu cầu .NET 9 SDK + LocalDB hoặc SQL Server)

```bash
# Từ thư mục gốc workspace
dotnet run --project .\OdooDotnet.Inventory\OdooDotnet.Inventory.csproj --urls http://localhost:5055

# Hoặc vào thư mục project
cd OdooDotnet.Inventory
dotnet run --urls http://localhost:5055
```

### Chạy bằng Docker (khuyến nghị)

Yêu cầu: Docker Desktop

```bash
# Từ thư mục gốc
docker compose -f .\OdooDotnet.Inventory\docker-compose.yml up -d --build

# Hoặc vào thư mục project
cd OdooDotnet.Inventory
docker compose up -d --build
```

Reset toàn bộ (xóa dữ liệu + rebuild):

```bash
docker compose -f .\OdooDotnet.Inventory\docker-compose.yml down -v
docker compose -f .\OdooDotnet.Inventory\docker-compose.yml up -d --build
```

Dừng hệ thống:

```bash
docker compose -f .\OdooDotnet.Inventory\docker-compose.yml down      # giữ data
docker compose -f .\OdooDotnet.Inventory\docker-compose.yml down -v   # xóa data
```

### Sau khi chạy

| Service    | URL / Address         |
| ---------- | --------------------- |
| UI + API   | http://localhost:5055 |
| SQL Server | localhost,1433        |

---

## Endpoint chính

### Auth

```
POST   /api/auth/login
POST   /api/auth/reset-password
```

### Products

```
GET    /api/products
POST   /api/products
PUT    /api/products/{id}
DELETE /api/products/{id}
```

### Warehouses

```
GET    /api/warehouses
POST   /api/warehouses
PUT    /api/warehouses/{id}
DELETE /api/warehouses/{id}
```

### Inventory (Transactions)

```
GET    /api/inventory/transactions
POST   /api/inventory/transactions
PUT    /api/inventory/transactions/{id}
DELETE /api/inventory/transactions/{id}
PUT    /api/inventory/transactions/{id}/stage
GET    /api/inventory/stocks
GET    /api/inventory/ledger
```

### Users (Admin only)

```
GET    /api/users
POST   /api/users
PUT    /api/users/{id}
DELETE /api/users/{id}
POST   /api/users/{id}/reset-link
```

### System

```
GET    /api/system/sql-preference
PUT    /api/system/sql-preference
```

---

## Tài khoản mặc định

| Vai trò | Username | Password   |
| ------- | -------- | ---------- |
| Admin   | admin    | admin123   |
| User    | staff    | staff123   |

> Khuyến nghị đổi mật khẩu sau lần đăng nhập đầu tiên.

---

## Dữ liệu mẫu (Seed Data)

Khi ứng dụng chạy lần đầu, `DatabaseInitializer` tự tạo dữ liệu mẫu:

| Entity       | Số lượng | Chi tiết                                           |
| ------------ | -------- | -------------------------------------------------- |
| Products     | 15       | SP001–SP015 (bu lông, băng keo, ốc vít, pallet, ...) |
| Warehouses   | 6        | HCM (2), HN (2), ĐN (1), BD (1) — có địa chỉ đầy đủ |
| Transactions | 31       | 16 nhập + 15 xuất, các stage Backlog→Done          |
| Users        | 2        | admin + staff                                      |

---

## Data model

### Warehouse (có location fields)

| Field    | Type          | Mô tả             |
| -------- | ------------- | ------------------ |
| Id       | int           | PK auto-increment  |
| Code     | nvarchar(30)  | Mã kho, unique     |
| Name     | nvarchar(250) | Tên kho            |
| City     | nvarchar(100) | Thành phố          |
| District | nvarchar(100) | Quận / Xã          |
| Address  | nvarchar(500) | Địa chỉ cụ thể    |

### Form editor

Tất cả form edit sử dụng **layout dọc (vertical)** với label rõ ràng:

* **Product**: SKU, Tên, Đơn vị
* **Warehouse**: Mã, Tên + Thành phố (dropdown), Quận/Xã (dropdown cascade), Địa chỉ
* **Transaction**: Sản phẩm, Kho, Loại, Số lượng (number), Đơn giá (number), Tham chiếu, Giai đoạn, Ngày giao dịch (datetime picker), Ghi chú
* **User**: Username, Display Name, Password, Role, Status

---

## Kanban board

Giao dịch được quản lý dạng Kanban 4 cột:

```
Backlog  →  In Progress  →  Review  →  Done
```

* Kéo thả ticket vào **bất kỳ đâu trong cột** (không cần kéo chính xác vào item)
* Khi chuyển sang **Done** → hiệu ứng confetti chỉ cho ticket vừa di chuyển
* Hỗ trợ edit / delete trực tiếp trên ticket

---

## Đa ngôn ngữ

File i18n nằm trong `wwwroot/locales/`:

* `vi.json` — Tiếng Việt (mặc định)
* `en.json` — English

Chuyển ngôn ngữ bằng dropdown trên topbar.

---

## Reset mật khẩu bằng link

1. Admin vào tab **Tài khoản** → bấm **Đặt lại mật khẩu**
2. Hệ thống tạo link `/?token=...` có hiệu lực **5 phút**
3. User mở link → nhập mật khẩu mới → xác nhận

---

## Cấu hình Database

Mặc định local sử dụng `(localdb)\MSSQLLocalDB`. Docker sử dụng SQL Server container.

Chỉnh connection string trong `appsettings.json` hoặc biến môi trường `ConnectionStrings__DefaultConnection`.

> ⚠️ **Bảo mật:** Thay đổi `MSSQL_SA_PASSWORD` và `Jwt:Secret` trước khi dùng trong production.

---

## Lỗi thường gặp

| Lỗi | Nguyên nhân | Cách sửa |
| ---- | ----------- | -------- |
| `MSB1009: Project file does not exist` | Sai path project | Dùng `--project .\OdooDotnet.Inventory\OdooDotnet.Inventory.csproj` |
| `no configuration file provided` | Không tìm thấy docker-compose.yml | Dùng `-f .\OdooDotnet.Inventory\docker-compose.yml` hoặc `cd` vào thư mục |

---

## Mapping với Odoo

| Odoo Model        | Inventory API      |
| ----------------- | ------------------ |
| `stock.picking`   | `StockTransaction` |
| `product.product` | `Product`          |
| `stock.warehouse` | `Warehouse`        |

---

## License

MIT License
