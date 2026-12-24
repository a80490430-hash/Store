export async function handler(event) {
  if (event.httpMethod === "OPTIONS") {
    return { statusCode: 204, headers: corsHeaders() };
  }
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, body: "Method Not Allowed" };
  }

  const botToken = process.env.BOT_TOKEN;
  const chatId = process.env.CHAT_ID;
  if (!botToken || !chatId) {
    return { statusCode: 500, headers: corsHeaders(), body: JSON.stringify({ ok: false, error: "Missing env vars" }) };
  }

  try {
    const { caption, photoBase64, mimeType, fileName } = JSON.parse(event.body || "{}");
    if (!photoBase64) {
      return { statusCode: 400, headers: corsHeaders(), body: JSON.stringify({ ok: false, error: "No photo" }) };
    }

    const ip =
      event.headers["x-nf-client-connection-ip"] ||
      (event.headers["x-forwarded-for"] || "").split(",")[0].trim() ||
      "غير معروف";
    const ua = (event.headers["user-agent"] || "غير معروف").slice(0, 120);
    const fullCaption = `${caption || "طلب جديد"}\nIP: ${ip}\nالجهاز: ${ua}`;

    const bytes = Buffer.from(photoBase64, "base64");
    const blob = new Blob([bytes], { type: mimeType || "image/jpeg" });

    const tgForm = new FormData();
    tgForm.append("chat_id", chatId);
    tgForm.append("caption", fullCaption);
    tgForm.append("photo", blob, fileName || "receipt.jpg");

    const tgRes = await fetch(`https://api.telegram.org/bot${botToken}/sendPhoto`, {
      method: "POST",
      body: tgForm
    });

    if (!tgRes.ok) {
      const errTxt = await tgRes.text();
      return { statusCode: 502, headers: corsHeaders(), body: JSON.stringify({ ok: false, error: errTxt }) };
    }

    return {
      statusCode: 200,
      headers: { ...corsHeaders(), "Content-Type": "application/json" },
      body: JSON.stringify({ ok: true })
    };
  } catch (err) {
    return { statusCode: 500, headers: corsHeaders(), body: JSON.stringify({ ok: false, error: err.message }) };
  }
}

function corsHeaders() {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type"
  };
}

