---
name: security-audit
description: Audit celah keamanan (XSS, RLS Supabase, eksposur env key, validasi URL/input, dan dependency) pada proyek Next.js + Supabase ini tanpa mengubah UI 3D.
---

# Security Audit Checklist (Hemat Token)

Saat skill ini dipanggil, lakukan audit cepat pada folder `src/` dan konfigurasi proyek:
1. **Env & Secrets:** Pastikan tidak ada hardcoded API key, token, atau `service_role` key di dalam kode `src/` maupun `.env.local`.
2. **Validasi URL & XSS:** Periksa semua tag `<a href={...}>` di `src/` agar hanya menerima URL berawalan `http://` atau `https://` (tolak `javascript:`), serta pastikan tidak ada penggunaan `dangerouslySetInnerHTML`.
3. **Validasi Input Form:** Periksa form kontak (`messages`) dan form `/admin` agar memiliki validasi panjang karakter maksimal (`maxLength`) dan sanitasi trim input.
4. **Proteksi Halaman Admin:** Pastikan `src/app/admin/page.tsx` memverifikasi session aktif sebelum merender kontrol edit dan menangani error auth dengan aman.

Laporkan hasil temuan secara ringkas (Aman / Perlu Perbaikan) beserta baris file terkait, lalu tanyakan sebelum melakukan perubahan file.