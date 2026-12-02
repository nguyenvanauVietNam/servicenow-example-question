"use strict";

// One row per public Exam Scope bullet. Each row names the question objectives
// required in every form. A "+" requires evidence for both objectives.
const blueprintCoverage = {
  CSA: `
1 | Nền tảng ServiceNow | Shared platform data model
1 | Khả năng và dịch vụ của nền tảng | Platform workflow capabilities
1 | Instance ServiceNow | ServiceNow instance environments
1 | Điều hướng Next Experience | All menu
2 | Cài ứng dụng và plugin | Application Manager + Plugin activation
2 | Cá nhân hóa và tùy chỉnh instance | User preferences + Instance system property
2 | Các giao diện nền tảng thường dùng | Configurable Workspace
3 | Danh sách, bộ lọc và thẻ | List filters and record tags
3 | Thành phần danh sách và biểu mẫu | List and form anatomy
3 | Cấu hình biểu mẫu | Form view
3 | Mẫu biểu mẫu và thao tác lưu | Form template and save actions
3 | Cấu hình biểu mẫu nâng cao | Related list + Conditional reference qualifier on a form
3 | Quản lý công việc | Task assignment group
3 | Visual Task Board | Visual Task Board
3 | Biểu đồ, dashboard và Platform Analytics | Dashboard + Platform Analytics indicator
3 | Thông báo | Email notification
4 | Quản lý Knowledge | Knowledge Base user criteria + Knowledge article lifecycle
4 | Service Catalog | Catalog item + Record Producer + Order Guide
4 | Workflow Studio | Flow trigger + Data pill + Ask for Approval action
4 | Virtual Agent | Virtual Agent topic
5 | Lược đồ dữ liệu | Table extension + System Dictionary
5 | Quyền truy cập và ACL | Table-level ACL + Field-level ACL
5 | Nhập dữ liệu | Import set staging table + Transform map + Coalesce
5 | CMDB và CSDM | Configuration item + CI relationship + Common Service Data Model
5 | Security Center | ServiceNow Security Center
5 | Mô hình trách nhiệm chung | Shared Responsibility Model
6 | UI Policy | UI Policy
6 | Business Rule | Before Business Rule + After Business Rule
6 | System Update Set | Update Set + Preview retrieved update set
6 | Scripting trong ServiceNow | Client Script
  `,
  CAD: `
1 | Đánh giá ứng dụng phù hợp với ServiceNow | Flow-based application fit assessment
1 | Thiết kế và triển khai mô hình dữ liệu | Reference field + Many-to-many table
1 | Tạo module | List module with a filter + New Record module
1 | Dùng application scope | Scoped application
2 | Tạo, thiết kế và tùy chỉnh form | Form layout + Form view rules
2 | Thêm hoặc gỡ trường ở form và bảng | Form field placement versus table schema
2 | Viết, kiểm thử và gỡ lỗi script desktop phía client | onChange Client Script + onSubmit Client Script
2 | Viết, kiểm thử và gỡ lỗi script phía máy chủ | Before server-side validation + Display Business Rule and g_scratchpad
2 | Record Producer làm giao diện ứng dụng | Record Producer variables
3 | Giới hạn quyền vào ứng dụng và module | Application and module roles
3 | Tạo ACL tự động hoặc thủ công, kiểm thử và debug | Generated and manual ACLs + Debug Security Rules
3 | Dùng phương thức GlideSystem cho bảo mật | gs.hasRole in server logic
3 | Bảo vệ thành phần ứng dụng bằng application scope | Table Application Access + Cross-Scope Privilege
4 | Viết, thử và debug workflow hoặc flow | Record-triggered flow + Workflow execution details + Classic Workflow Editor on an upgraded instance
4 | Tạo và dùng thuộc tính ứng dụng | Application properties with gs.getProperty
4 | Event, Scheduled Job và Script Include tiện ích | Event Registry and gs.eventQueue + Scheduled Script Execution + Server-side Script Include
4 | Gửi và nhận email | Event-triggered email notification + Inbound email action
5 | Nhập dữ liệu CSV hoặc Excel | Import Set and staging + Explicit transform field mapping
5 | Tích hợp REST, thử và gỡ lỗi | REST Message record and method + RESTMessageV2 and response inspection
6 | Tải và cài ứng dụng | Application Repository + Application Manager install or upgrade
6 | Phân quyền phát triển, quản lý nguồn và review | Delegated Development + Delegated source control permission
6 | Tích hợp Git để quản lý nguồn | Git commit in Studio + Git pull and conflict review
  `,
  "CIS-DF": `
1 | Dùng CI Class Manager cho bảng, thuộc tính và phân cấp | CI Class Manager + Parent and child CI class design
1 | Dùng Identification and Reconciliation Engine | Identification rule + Reconciliation rule
1 | Cấu hình và dùng CMDB 360 | CMDB 360 / Multisource CMDB + CMDB 360 collection setup
2 | Nạp quan hệ tự động và thủ công | Automatically populated CI relationship + Manually maintained CI relationship
2 | Cơ hội tự động hóa tích hợp CMDB | IntegrationHub ETL for CMDB
2 | Chọn phương thức nạp phù hợp tình huống | Horizontal Discovery + Service Mapping + Service Graph Connector
2 | Hạn chế nợ kỹ thuật và tăng khả năng nâng cấp | Supported CMDB ingestion design
2 | Duy trì CI và thuộc tính không thể discovery | Managed manual CI maintenance + Source-enrichment model for nondiscoverable attributes
2 | Theo dõi mã bảo mật, tuân thủ trên đối tượng CSDM | Regulatory identifier tied to a governed service object
2 | Mối liên hệ Asset và CI | Linked asset record + Asset–CI field synchronization
3 | Sáu chỉ số cấu thành CMDB Health | Correctness KPI + Completeness KPI + Compliance KPI
3 | Mục đích và điều kiện của Data Manager | Data Manager policy design + Active retirement definition
3 | Mục tiêu quản trị CMDB | CMDB governance goals and controls
3 | Điều kiện để quản trị CMDB | CMDB governance goals and controls + Operational CMDB review cadence
3 | Vai trò triển khai và quản trị CMDB | Role accountability in CMDB governance
3 | Cấu hình Health Dashboard để hỗ trợ KPI và CSF | Health KPI and CSF design + Health inclusion conditions
3 | Nguyên nhân CI trùng và cách xử lý | Duplicate metric + Duplicate CI Remediator
3 | Khi nào và cách dùng trình khử trùng | Duplicate CI Remediator + De-duplication task review
3 | Đưa CMDB vào quy trình vận hành | Operational CMDB review cadence
3 | Dùng tính năng quản trị trong CMDB Workspace | CMDB Workspace governance view
3 | Xác định các lớp principal | Principal class designation
3 | Chọn chính sách Data Manager theo tình huống | Data Manager Retire policy + Data Manager Archive policy + Data Manager Delete policy + Certification policy + Attestation policy
3 | Kiểm tra chất lượng và tuân thủ trong Health Dashboard | Compliance KPI + Health scheduled jobs
3 | Cấu hình Data Manager quản trị CMDB | Data Manager policy design
3 | Cải thiện chất lượng qua Data Foundations Dashboard | Data Foundations gap remediation
3 | Quản lý trạng thái vòng đời giữa các CI | Dependent CI lifecycle management
4 | Giá trị nghiệp vụ của CMDB | Change impact assessment with CMDB dependencies
4 | Dùng Natural Language Query | Natural Language Query in CMDB Workspace
4 | Báo cáo tùy chỉnh bằng dữ liệu CMDB 360 và truy vấn đã lưu | Saved query for CMDB 360 reporting
4 | Truy vấn quan hệ phức tạp và kiểm tra tập kết quả | Multi-class CMDB Query Builder query + Relationship type and direction in a query + Query filters on class nodes
4 | Thành phần và cách dùng Unified Map hoặc Dependency View | Unified Map + Dependency View for a CI
4 | Kết quả khi sản phẩm ServiceNow sử dụng CMDB | Incident service context from CMDB
4 | Lợi ích của các dashboard nền tảng | CMDB Data Foundations Dashboard
4 | Dùng playbook khắc phục cho chỉ số nền tảng | Remediation playbook for a foundation indicator
5 | Phối hợp các bên để ánh xạ CI vào miền CSDM | Stakeholder alignment for CSDM mapping + Foundation domain + Business Application + Service Instance (Application Service in earlier terminology) + Business Service Offering
5 | Cách triển khai theo CSDM | Phased CSDM implementation
5 | Lợi ích của việc dùng CSDM | Shared CSDM relationships and terminology
  `
};
