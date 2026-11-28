WAROENG KITA — AI PRODUCT SCANNER v2
===================================

ISI PAKET
- public/index.html : website untuk HP
- server.js         : server perantara yang memanggil OpenAI
- .env.example     : contoh konfigurasi rahasia API
- package.json     : dependensi

PENTING
1. Ini bukan aplikasi yang dapat berjalan hanya dengan membuka index.html.
2. Jalankan pada hosting/server Node.js yang mendukung HTTPS.
3. Salin .env.example menjadi .env di server.
4. Isi OPENAI_API_KEY di .env server. Jangan pernah menaruh API key di HTML/browser atau membagikannya.
5. Instal dan jalankan:
   npm install
   npm start
6. Buka alamat HTTPS server dari Chrome HP.

CARA PAKAI
- Foto produk, tekan Kenali produk dengan AI.
- Periksa dan koreksi nama/barcode/kategori.
- Isi harga modal jika ingin harga jual rekomendasi.
- Simpan produk dan Ekspor CSV.

CSV
Kolom inti disusun mengikuti contoh data yang pernah digunakan:
Produk, Harga Pokok, Harga Jual, Stok, Grup Produk, Satuan, Barcode,
Kode Produk, Non Stok.
Stok awal 0, Grup Produk 1, Non Stok 0. Pastikan pemetaan Grup Produk
dan Satuan sesuai template impor aplikasi kasir yang sebenarnya.

KEAMANAN & KETERBATASAN
- Foto dikirim ke server Anda lalu ke penyedia API untuk dianalisis.
- Biaya API dapat berlaku sesuai akun dan model yang dipakai.
- AI dapat salah membaca kemasan. Verifikasi sebelum impor.
- Barcode tidak ditebak jika tidak jelas; gunakan pemindai barcode khusus
  atau foto close-up barcode sebagai fitur lanjutan.
- Versi contoh ini belum memiliki login, database permanen, pembatasan
  request, atau penyimpanan arsip foto. Tambahkan sebelum penggunaan publik.
