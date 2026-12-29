# Hướng dẫn nhanh Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Hướng dẫn từng bước trong trang quản trị, theo loại tài khoản và theo trang.

**Architecture:** Nội dung là dữ liệu thuần trong `src/features/quick-guide/guides/`, trỏ tới phần tử qua thuộc tính `data-guide`. `runGuide` bọc driver.js; `useQuickGuide` gắn vào `AdminLayout`.

**Tech Stack:** React 19, driver.js 1.14.0, node:test.

**Spec:** docs/superpowers/specs/2026-12-29-huong-dan-nhanh-design.md

## Global Constraints
- Chỉ thêm một thư viện: `driver.js` 1.14.0. Không sửa backend.
- Chữ tiếng Việt, tên nút trích đúng như trên màn hình.
- `tsc` không thêm lỗi mới so với trước khi sửa (dự án đang có sẵn lỗi).

## Review Focus
- localStorage bị chặn hoặc hỏng: không lỗi, không hiện lặp lại trong cùng phiên.
- Tài khoản Khoa bị tắt quyền: bước tương ứng biến mất.
- Chuyển trang giữa chừng: hướng dẫn đóng, không còn lớp phủ.
- Bấm Tiếp liên tục khi menu điện thoại đang mở: không nhảy sai bước.
- Đổi tên hoặc xoá phần tử có `data-guide`: test báo ngay.

### Task 1: Nền tảng và Bài viết
**Files:** Create `src/features/quick-guide/{types,guideUtils,runGuide,useQuickGuide}.ts`, `quick-guide.css`, `guides/{index,intro,articles}.ts`; Modify `AdminLayout.tsx`, các component Bài viết; Test `tests/quick-guide.test.mjs`.

**Interfaces (Produces):**
- `interface Guide { key: string; path?: RegExp; steps: GuideStep[] }`
- `interface GuideStep { target?: string; optional?: boolean; roles?: UserRole[]; title: string; text: string }`
- `stepsForRole(guide, role): GuideStep[]`, `guideForPath(path): Guide | undefined`, `nextAutoGuide(userId, path): Guide | undefined`, `markSeen(userId, key)`, `hasSeen(userId, key)`
- `runGuide(options): () => void` trả về hàm dừng
- `useQuickGuide(setMenuOpen): { active, pageGuide, startIntro, startPage }`

- [ ] Viết test thất bại, làm, chạy `node --test tests/quick-guide.test.mjs`
- [ ] tsc, eslint, build; chạy thử trên trình duyệt với API giả cho 4 loại tài khoản, máy tính và điện thoại

### Task 2: Các trang còn lại
**Files:** Create `guides/{faculty,admin}.ts`; Modify trang danh sách và form của galleries, departments, programs, teachers, consultations, menus, users.
- [ ] Thêm trường hợp đường dẫn vào test, làm, kiểm tra như Task 1

### Task 3: Kiểm tra tổng thể
- [ ] Toàn bộ test, build, đi hết các trang trên trình duyệt, xem lại toàn bộ thay đổi
