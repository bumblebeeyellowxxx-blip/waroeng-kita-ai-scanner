import express from "express";
import OpenAI from "openai";
import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";
dotenv.config();
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
app.use(express.json({limit:"12mb"}));
app.use(express.static(path.join(__dirname,"public")));
const client = new OpenAI({apiKey:process.env.OPENAI_API_KEY});
app.post("/api/identify", async (req,res) => {
  try {
    const image = req.body?.image;
    if (!image || typeof image !== "string" || !image.startsWith("data:image/")) {
      return res.status(400).json({error:"Foto produk tidak valid."});
    }
    if (!process.env.OPENAI_API_KEY) return res.status(503).json({error:"OPENAI_API_KEY belum diatur di server."});
    const response = await client.responses.create({
      model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
      input: [{
        role: "user",
        content: [
          {type:"input_text", text:`Identifikasi produk pada foto untuk katalog toko kelontong Indonesia. Kembalikan JSON saja dengan schema: {"name":"nama produk lengkap","brand":"merek atau string kosong","variant":"varian/rasa atau string kosong","size":"berat/isi dan satuan atau string kosong","barcode":"angka barcode yang benar-benar terbaca atau string kosong","category":"salah satu dari Sembako, Bumbu Dapur, Showcase, Minuman Sachetan, Snack, Obat-obatan, Perawatan & kebersihan, Perlengkapan rumah, Lainnya","unit":"salah satu dari Pcs, Dus, Renteng, Pack, Botol, Kaleng, Sachet, Kg, Liter","notes":"catatan ketidakpastian singkat"}. Jangan menebak barcode atau detail yang tidak terlihat. Jika ragu, kosongkan field. Nama harus mencakup merek, jenis, varian, dan ukuran bila terbaca.`},
          {type:"input_image", image_url:image}
        ]
      }],
      text: {format:{type:"json_object"}}
    });
    const raw = response.output_text;
    if (!raw) throw new Error("AI tidak mengembalikan hasil.");
    const product = JSON.parse(raw);
    res.json({product});
  } catch (err) {
    console.error(err);
    res.status(500).json({error:"Gagal mengenali produk. Periksa koneksi, konfigurasi API, dan coba lagi."});
  }
});
const port = process.env.PORT || 3000;
app.listen(port,()=>console.log(`Waroeng Kita scanner berjalan di http://localhost:${port}`));
