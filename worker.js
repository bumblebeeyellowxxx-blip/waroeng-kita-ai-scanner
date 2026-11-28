export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // API untuk mengenali foto produk
    if (url.pathname === "/api/identify" && request.method === "POST") {
      try {
        if (!env.OPENAI_API_KEY) {
          return Response.json(
            { error: "OPENAI_API_KEY belum diatur di Cloudflare." },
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

        const aiResponse = await fetch(
          "https://api.openai.com/v1/responses",
          {
            method: "POST",
            headers: {
              "Authorization": `Bearer ${env.OPENAI_API_KEY}`,
              "Content-Type": "application/json"
            },
            body: JSON.stringify({
              model: env.OPENAI_MODEL || "gpt-4.1-mini",
              input: [{
                role: "user",
                content: [
                  {
                    type: "input_text",
                    text: `Identifikasi produk pada foto untuk katalog toko kelontong Indonesia.
Kembalikan JSON saja dengan format:
{
"name":"nama produk lengkap",
"brand":"merek atau string kosong",
"variant":"varian/rasa atau string kosong",
"size":"berat/isi atau string kosong",
"barcode":"angka barcode yang benar-benar terbaca atau string kosong",
"category":"Sembako, Bumbu Dapur, Showcase, Minuman Sachetan, Snack, Obat-obatan, Perawatan & kebersihan, Perlengkapan rumah, atau Lainnya",
"unit":"Pcs, Dus, Renteng, Pack, Botol, Kaleng, Sachet, Kg, atau Liter",
"notes":"catatan ketidakpastian singkat"
}
Jangan menebak barcode atau informasi yang tidak terlihat.`
                  },
                  {
                    type: "input_image",
                    image_url: image
                  }
                ]
              }],
              text: {
                format: { type: "json_object" }
              }
            })
          }
        );

        if (!aiResponse.ok) {
          return Response.json(
            { error: "Layanan AI gagal memproses foto. Periksa API key dan saldo API." },
            { status: 502 }
          );
        }

        const result = await aiResponse.json();
        const raw = result.output_text;

        if (!raw) {
          throw new Error("AI tidak memberikan hasil.");
        }

        return Response.json({
          product: JSON.parse(raw)
        });

      } catch (error) {
        return Response.json(
          { error: "Gagal mengenali produk. Periksa foto dan koneksi, lalu coba lagi." },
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
