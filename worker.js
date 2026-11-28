
export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // API identifikasi produk
    if (url.pathname === "/api/identify" && request.method === "POST") {
      try {
        if (!env.AI) {
          return Response.json(
            { error: "Cloudflare AI belum terhubung." },
            { status: 503 }
          );
        }

        const body = await request.json();
        const image = body?.image;

        // Validasi foto
        if (
          typeof image !== "string" ||
          !/^data:image\/(jpeg|jpg|png|webp);base64,/i.test(image)
        ) {
          return Response.json(
            {
              error: "Foto produk tidak valid atau format tidak didukung."
            },
            { status: 400 }
          );
        }

        // Proses identifikasi AI
        const result = await env.AI.run(
          "@cf/moondream/moondream3.1-9B-A2B",
          {
            task: "query",
            image,
            reasoning: false,
            stream: false,
            temperature: 0.1,
            max_tokens: 1200,
            question: `Identifikasi satu produk utama pada foto untuk katalog toko kelontong Indonesia.

Kembalikan HANYA JSON valid dengan struktur berikut:
{
  "name": "nama produk lengkap",
  "brand": "merek atau string kosong",
  "variant": "varian atau rasa atau string kosong",
  "size": "berat atau isi kemasan atau string kosong",
  "barcode": "angka barcode atau string kosong",
  "category": "salah satu kategori resmi",
  "unit": "salah satu satuan resmi",
  "notes": "catatan singkat atau string kosong"
}

ATURAN WAJIB:

1. Baca nama produk, merek, varian dan ukuran dari tulisan kemasan.
2. Jangan mengarang informasi yang tidak terlihat.
3. Barcode hanya boleh diisi jika angka barcode benar-benar terlihat dan terbaca.
4. Barcode harus berupa angka saja, tanpa huruf, simbol, atau tulisan harga.
5. Jangan menganggap tulisan harga seperti Rp2500 sebagai barcode.
6. Jika barcode tidak terlihat, isi string kosong.
7. Jangan menggunakan nama jenis produk sebagai kategori.
8. Pilih SATU kategori yang paling sesuai dari daftar berikut:

- Obat-obatan: obat, vitamin, minyak angin, obat luar.
- Bumbu Dapur: penyedap, garam, kecap, saus, bumbu masak.
- Showcase: air mineral, minuman botol, minuman kotak, minuman dingin.
- Minuman Sachetan: kopi, teh, susu bubuk, minuman serbuk sachet.
- Snack: keripik, biskuit, wafer, permen, makanan ringan.
- Sembako: beras, gula, minyak goreng, tepung, mie instan, telur.
- Perawatan & kebersihan: sabun, sampo, deodoran, pasta gigi, deterjen.
- Perlengkapan rumah: alat kebersihan, peralatan dapur, perlengkapan rumah.
- Lainnya: produk yang tidak cocok dengan kategori di atas.

9. Kategori harus ditulis persis seperti nama kategori resmi.
10. Satuan harus memilih salah satu:
Pcs, Dus, Renteng, Pack, Botol, Kaleng, Sachet, Kg, atau Liter.

11. Jika ragu, gunakan string kosong untuk informasi yang tidak diketahui.
12. Jangan menambahkan penjelasan di luar JSON.`
          }
        );

        // Membaca respons Cloudflare AI
        const answer =
          result?.result?.answer ?? result?.answer;

        if (typeof answer !== "string" || !answer.trim()) {
          throw new Error(
            "Respons AI: " + JSON.stringify(result)
          );
        }

        // Mengambil JSON dari jawaban AI
        const jsonText = answer
          .replace(/```json/gi, "")
          .replace(/```/g, "")
          .trim();

        const start = jsonText.indexOf("{");
        const end = jsonText.lastIndexOf("}");

        if (start === -1 || end === -1 || end < start) {
          throw new Error("Jawaban AI bukan JSON valid.");
        }

        const product = JSON.parse(
          jsonText.slice(start, end + 1)
        );

        // Daftar kategori resmi
        const categories = [
          "Obat-obatan",
          "Bumbu Dapur",
          "Showcase",
          "Minuman Sachetan",
          "Snack",
          "Sembako",
          "Perawatan & kebersihan",
          "Perlengkapan rumah",
          "Lainnya"
        ];

        // Daftar satuan resmi
        const units = [
          "Pcs",
          "Dus",
          "Renteng",
          "Pack",
          "Botol",
          "Kaleng",
          "Sachet",
          "Kg",
          "Liter"
        ];

        // Pemeriksaan barcode
        let barcode = String(product.barcode || "").trim();

        if (!/^\d{8,14}$/.test(barcode)) {
          barcode = "";
        }

        // Memastikan kategori dan satuan sesuai pilihan toko
        const category = categories.includes(product.category)
          ? product.category
          : "Lainnya";

        const unit = units.includes(product.unit)
          ? product.unit
          : "Pcs";

        // Hasil akhir
        const cleanProduct = {
          name: String(product.name || "").trim(),
          brand: String(product.brand || "").trim(),
          variant: String(product.variant || "").trim(),
          size: String(product.size || "").trim(),
          barcode,
          category,
          unit,
          notes: String(product.notes || "").trim()
        };

        return Response.json({
          product: cleanProduct
        });

      } catch (error) {
        return Response.json(
          {
            error: "Gagal mengenali produk.",
            detail: error.message || String(error)
          },
          { status: 500 }
        );
      }
    }

    // Menampilkan halaman website
    if (env.ASSETS) {
      return env.ASSETS.fetch(request);
    }

    return new Response("Waroeng Kita AI Scanner", {
      status: 200
    });
  }
};
          
