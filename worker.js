
export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (
      url.pathname === "/api/identify" &&
      request.method === "POST"
    ) {
      try {
        if (!env.AI) {
          return Response.json(
            {
              error: "AI Cloudflare belum terhubung."
            },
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
              error: "Foto tidak valid. Gunakan JPG, PNG, atau WebP."
            },
            { status: 400 }
          );
        }

        // Kategori bawaan
        const defaultCategories = [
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

        // Mengambil kategori dari halaman scanner
        let categories = Array.isArray(body?.categories)
          ? body.categories
              .filter(c => typeof c === "string")
              .map(c => c.trim())
              .filter(c => c.length > 0 && c.length <= 50)
              .slice(0, 50)
          : [];

        if (categories.length === 0) {
          categories = defaultCategories;
        }

        // Hilangkan kategori yang sama
        categories = [...new Set(categories)];

        const categoryList = categories
          .map(category => "- " + category)
          .join("\n");

        const question = `
Identifikasi satu produk utama pada foto untuk katalog toko kelontong Indonesia.

PILIH SATU KATEGORI YANG PALING SESUAI DARI DAFTAR BERIKUT.
Jangan membuat kategori baru.

${categoryList}

Berikan hasil HANYA dalam format JSON valid berikut:

{
  "name": "nama produk lengkap",
  "brand": "merek atau string kosong",
  "variant": "varian atau rasa atau string kosong",
  "size": "berat atau isi kemasan atau string kosong",
  "barcode": "angka barcode jika benar-benar terbaca, selain itu string kosong",
  "category": "pilih tepat satu kategori dari daftar",
  "unit": "Pcs, Dus, Renteng, Pack, Botol, Kaleng, Sachet, Kg, atau Liter",
  "notes": "catatan singkat jika ada informasi yang tidak jelas"
}

Petunjuk:
- Baca tulisan pada kemasan dengan teliti.
- Jangan menebak barcode, ukuran, merek, atau varian yang tidak terlihat.
- Barcode hanya boleh berisi angka.
- Jika barcode tidak terbaca, kosongkan.
- Gunakan nama kategori persis seperti daftar di atas.
- Pilih kategori berdasarkan jenis produk, bukan hanya mereknya.
`;

        const result = await env.AI.run(
          "@cf/moondream/moondream3.1-9B-A2B",
          {
            task: "query",
            image,
            reasoning: false,
            stream: false,
            temperature: 0.1,
            max_tokens: 1200,
            question
          }
        );

        const answer =
          result?.result?.answer ?? result?.answer;

        if (
          typeof answer !== "string" ||
          !answer.trim()
        ) {
          throw new Error(
            "AI tidak memberikan jawaban: " +
            JSON.stringify(result)
          );
        }

        const jsonText = answer
          .replace(/```json/gi, "")
          .replace(/```/g, "")
          .trim();

        const start = jsonText.indexOf("{");
        const end = jsonText.lastIndexOf("}");

        if (start === -1 || end < start) {
          throw new Error("Jawaban AI bukan JSON yang valid.");
        }

        const rawProduct = JSON.parse(
          jsonText.slice(start, end + 1)
        );

        // Pastikan kategori sesuai daftar pengguna
        const detectedCategory =
          String(rawProduct.category || "").trim();

        const matchedCategory = categories.find(
          category =>
            category.toLowerCase() ===
            detectedCategory.toLowerCase()
        );

        const fallbackCategory =
          categories.find(
            category => category.toLowerCase() === "lainnya"
          ) || categories[0];

        const barcode = String(
          rawProduct.barcode || ""
        ).replace(/\D/g, "");

        const product = {
          name: String(rawProduct.name || "").trim(),
          brand: String(rawProduct.brand || "").trim(),
          variant: String(rawProduct.variant || "").trim(),
          size: String(rawProduct.size || "").trim(),
          barcode: /^\d{8,14}$/.test(barcode)
            ? barcode
            : "",
          category: matchedCategory || fallbackCategory,
          unit: [
            "Pcs",
            "Dus",
            "Renteng",
            "Pack",
            "Botol",
            "Kaleng",
            "Sachet",
            "Kg",
            "Liter"
          ].includes(rawProduct.unit)
            ? rawProduct.unit
            : "Pcs",
          notes: String(rawProduct.notes || "").trim()
        };

        return Response.json({ product });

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

    return new Response(
      "Waroeng Kita AI Scanner",
      { status: 200 }
    );
  }
};
          
