export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // API untuk mengenali foto produk menggunakan Cloudflare AI
    if (url.pathname === "/api/identify" && request.method === "POST") {
      try {
        if (!env.AI) {
          return Response.json(
            { error: "AI Cloudflare belum terhubung. Periksa pengaturan AI binding." },
            { status: 503 }
          );
        }

        const body = await request.json();
        const image = body?.image;

        if (
          typeof image !== "string" ||
          !image.startsWith("data:image/")
        ) {
          return Response.json(
            { error: "Foto produk tidak valid." },
            { status: 400 }
          );
        }

        const result = await env.AI.run(
          "@cf/moondream/moondream3.1-9B-A2B",
          {
            task: "query",
            image,
            reasoning: false,
            temperature: 0.1,
            max_tokens: 1200,
            question: `Identifikasi satu produk utama pada foto untuk katalog toko kelontong Indonesia.

Berikan hasil HANYA dalam format JSON valid berikut:
{
  "name": "nama produk lengkap",
  "brand": "merek atau string kosong",
  "variant": "varian atau rasa atau string kosong",
  "size": "berat atau isi kemasan atau string kosong",
  "barcode": "angka barcode jika benar-benar terbaca, selain itu string kosong",
  "category": "Sembako, Bumbu Dapur, Showcase, Minuman Sachetan, Snack, Obat-obatan, Perawatan & kebersihan, Perlengkapan rumah, atau Lainnya",
  "unit": "Pcs, Dus, Renteng, Pack, Botol, Kaleng, Sachet, Kg, atau Liter",
  "notes": "catatan singkat jika ada informasi yang tidak jelas"
}

Baca tulisan pada kemasan dengan teliti. Jangan menebak barcode, ukuran, merek, atau varian yang tidak terlihat.`
          }
        );

        const answer = result?.answer;

        if (typeof answer !== "string" || !answer.trim()) {
          throw new Error("AI tidak memberikan jawaban.");
        }

        const jsonText = answer
          .replace(/```json/gi, "")
          .replace(/```/g, "")
          .trim();

        const start = jsonText.indexOf("{");
        const end = jsonText.lastIndexOf("}");

        if (start === -1 || end === -1 || end < start) {
          throw new Error("Jawaban AI bukan JSON.");
        }

        const product = JSON.parse(
          jsonText.slice(start, end + 1)
        );

        return Response.json({ product });

      } catch (error) {
        return Response.json(
          {
            error: "Gagal mengenali produk. Coba foto yang lebih jelas atau periksa kuota AI Cloudflare."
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
