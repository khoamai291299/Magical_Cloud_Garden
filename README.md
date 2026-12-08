# Vườn Mây Lơ Đễnh 🌱☁️

Game nông trại chơi ngay trên trình duyệt (HTML5 + WebGL, không cần Flash hay cài đặt).
Cây đậu thần mọc chọc trời, mỗi nhánh đỡ một tầng mây — gieo hạt, thu hoạch, giao hàng cho Bác Gấu,
nâng cấp chậu và đất, nuôi tằm lấy tơ, nuôi ong lấy mật và thuê trợ thủ tự chăm vườn.

## Chơi
- Bản web: GitHub Pages của repo (tự cập nhật mỗi lần đẩy code lên `main`).
- Máy tính: lăn chuột để lên/xuống tầng (lăn nhẹ 1 tầng, lăn mạnh nhiều tầng), phím ↑ ↓ PageUp PageDown Home End.
- Điện thoại: xoay ngang, vuốt để chuyển tầng; chạm lần đầu sẽ vào toàn màn hình. Có thể "Thêm vào màn hình chính" như app (PWA).

## Phát triển
```bash
npm install
npm run dev      # chạy thử tại http://localhost:5173
npm run build    # xuất bản vào dist/
```

| Thư mục | Nội dung |
|---|---|
| `src/config.ts` | Toàn bộ số liệu: cây, tầng, chậu, đất, công thức sản xuất, trợ thủ, thành tích |
| `src/state.ts` | Trạng thái & luật chơi, lưu tiến độ vào trình duyệt |
| `src/garden.ts` | Cảnh vườn (Phaser): cây đậu thần, tầng mây, cây uốn theo gió, cuộn tầng |
| `src/ui.ts`, `src/style.css` | Giao diện HTML: HUD, bảng gỗ, hướng dẫn tân thủ |
| `public/assets/` | Hình vẽ tay (WebP) |
| `tools/art/` | Kịch bản tách nền & cắt bảng hình gốc |

Công nghệ: Phaser 3, TypeScript, Vite.
