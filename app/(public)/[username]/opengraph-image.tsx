import { ImageResponse } from "next/og";
import { db } from "@/prisma/db";

export const runtime = "nodejs";
export const alt = "الملف الشخصي على منصة قول";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default async function Image({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const user = await db.orm.public.User.where({ username }).first();

  const displayName = user?.username || username;
  const bio =
    user?.bio && user.bio.trim().length > 0
      ? user.bio.length > 100
        ? user.bio.slice(0, 100) + "..."
        : user.bio
      : "أرسل لي رسالة صريحة ومجهولة بدون معرفة هويتك! 💬";
  const avatarUrl = user?.avatarUrl;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "space-between",
          background:
            "linear-gradient(135deg, #09090b 0%, #1e1b4b 45%, #3b0764 100%)",
          color: "#ffffff",
          fontFamily: "system-ui, -apple-system, sans-serif",
          padding: "60px 48px",
          position: "relative",
        }}
      >
        {/* Header Branding */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            width: "100%",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "12px",
            }}
          >
            <div
              style={{
                width: "44px",
                height: "44px",
                borderRadius: "14px",
                background: "linear-gradient(135deg, #6366f1, #9333ea)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "24px",
                fontWeight: "bold",
              }}
            >
              ق
            </div>
            <span
              style={{
                fontSize: "28px",
                fontWeight: "800",
                letterSpacing: "-0.5px",
                background: "linear-gradient(to right, #ffffff, #c084fc)",
                backgroundClip: "text",
                color: "transparent",
              }}
            >
              قول • Oul
            </span>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              padding: "8px 18px",
              borderRadius: "999px",
              backgroundColor: "rgba(255, 255, 255, 0.1)",
              border: "1px solid rgba(255, 255, 255, 0.15)",
              fontSize: "18px",
              color: "#e2e8f0",
            }}
          >
            🔒 رسائل مجهولة مشفرة
          </div>
        </div>

        {/* Center Profile Info */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            textAlign: "center",
            maxWidth: "900px",
            gap: "20px",
          }}
        >
          {/* Avatar or Initial */}
          {avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={avatarUrl}
              alt={displayName}
              width="130"
              height="130"
              style={{
                borderRadius: "999px",
                border: "4px solid rgba(168, 85, 247, 0.6)",
                boxShadow: "0 0 40px rgba(147, 51, 234, 0.4)",
                objectFit: "cover",
              }}
            />
          ) : (
            <div
              style={{
                width: "130px",
                height: "130px",
                borderRadius: "999px",
                background: "linear-gradient(135deg, #4f46e5, #7e22ce)",
                border: "4px solid rgba(168, 85, 247, 0.6)",
                boxShadow: "0 0 40px rgba(147, 51, 234, 0.4)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "56px",
                fontWeight: "bold",
                color: "#ffffff",
              }}
            >
              {displayName.slice(0, 1).toUpperCase()}
            </div>
          )}

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: "6px",
            }}
          >
            <h1
              style={{
                fontSize: "44px",
                fontWeight: "900",
                margin: "0",
                letterSpacing: "-1px",
              }}
            >
              @{displayName}
            </h1>
            <p
              style={{
                fontSize: "22px",
                color: "#cbd5e1",
                margin: "0",
                maxWidth: "700px",
                lineHeight: "1.4",
              }}
            >
              {bio}
            </p>
          </div>
        </div>

        {/* Footer Call to Action Pill */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px 36px",
            borderRadius: "20px",
            background: "linear-gradient(90deg, #4f46e5, #9333ea)",
            boxShadow: "0 10px 30px rgba(126, 34, 206, 0.4)",
            fontSize: "22px",
            fontWeight: "700",
            color: "#ffffff",
            gap: "10px",
          }}
        >
          <span>💬</span>
          <span>صارحني برسالة سرية ومجهولة الآن!</span>
        </div>
      </div>
    ),
    {
      ...size,
    },
  );
}
