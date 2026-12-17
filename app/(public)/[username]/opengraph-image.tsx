import { ImageResponse } from "next/og";
import { db } from "@/prisma/db";
import { getLocale } from "@/lib/get-locale";
import { getDictionary } from "@/i18n/get-dictionary";

export const runtime = "nodejs";
export const alt = "Oul public profile / الملف الشخصي على قول";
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
  const dict = await getDictionary(await getLocale());
  const user = await db.orm.public.User.where({ username }).first();

  const displayName = user?.username || username;
  const bio =
    user?.bio && user.bio.trim().length > 0
      ? user.bio.length > 100
        ? user.bio.slice(0, 100) + "..."
        : user.bio
      : dict.social.profileImageDefaultBio;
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
            "linear-gradient(135deg, #070b14 0%, #0b1b38 45%, #142045 100%)",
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
                background: "linear-gradient(135deg, #3b6ef6, #2b56db)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "24px",
                fontWeight: "bold",
              }}
            >
              {dict.common.appName === "قول" ? "ق" : "O"}
            </div>
            <span
              style={{
                fontSize: "28px",
                fontWeight: "800",
                letterSpacing: "-0.5px",
                background: "linear-gradient(to right, #ffffff, #67e8f9)",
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
            {dict.social.profileImageEncrypted}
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
                border: "4px solid rgba(59, 110, 246, 0.6)",
                boxShadow: "0 0 40px rgba(43, 86, 219, 0.4)",
                objectFit: "cover",
              }}
            />
          ) : (
            <div
              style={{
                width: "130px",
                height: "130px",
                borderRadius: "999px",
                background: "linear-gradient(135deg, #3b6ef6, #2b56db)",
                border: "4px solid rgba(59, 110, 246, 0.6)",
                boxShadow: "0 0 40px rgba(43, 86, 219, 0.4)",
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
            background: "linear-gradient(90deg, #3b6ef6, #2b56db)",
            boxShadow: "0 10px 30px rgba(43, 86, 219, 0.4)",
            fontSize: "22px",
            fontWeight: "700",
            color: "#ffffff",
            gap: "10px",
          }}
        >
          <span>💬</span>
          <span>{dict.social.profileImageCta}</span>
        </div>
      </div>
    ),
    {
      ...size,
    },
  );
}
