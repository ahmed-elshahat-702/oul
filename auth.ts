import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import { db, Prisma8Adapter } from "@/lib/prisma";
import bcrypt from "bcryptjs";

export const { handlers, signIn, signOut, auth } = NextAuth({
  // الـ adapter هنا مسؤول فقط عن ربط الحسابات والمستخدمين،
  // مش عن تخزين الجلسات — لأن الجلسة هنا JWT مش database session
  adapter: Prisma8Adapter(),

  session: {
    strategy: "jwt",
  },

  pages: {
    signIn: "/login",
  },

  providers: [
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      authorize: async (credentials) => {
        const email = credentials?.email as string | undefined;
        const password = credentials?.password as string | undefined;

        if (!email || !password) return null;

        const user = await db.orm.public.User.where({ email }).first();
        if (!user || !user.passwordHash) return null;

        const isValid = await bcrypt.compare(password, user.passwordHash);
        if (!isValid) return null;

        // ما نرجع أبدًا أي حقل حساس زي passwordHash
        return {
          id: user.id,
          email: user.email,
          name: user.username,
          username: user.username,
          image: user.avatarUrl,
        };
      },
    }),

    Google({
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      // لا نفعّل allowDangerousEmailAccountLinking: لو فيه حساب credentials
      // بنفس الإيميل، جوجل ينشئ حساب منفصل بدل ما يندمج تلقائيًا — أأمن
    }),
  ],

  callbacks: {
    // يُستدعى عند إنشاء أو تحديث الـ JWT
    async jwt({ token, user, trigger, session }) {
      if (user) {
        token.id = user.id;
        // من Credentials: username موجود دائمًا
        // من Google أول مرة: username = null (المستخدم لسه ما كمّل بروفايله)
        token.username = (user as { username?: string | null }).username ?? null;
      }

      // يُستدعى من الكلايينت عبر update() بعد ما المستخدم يحدد username
      // في صفحة "أكمل بروفايلك" بعد أول تسجيل دخول بجوجل
      if (trigger === "update" && session?.username) {
        token.username = session.username;
      }

      return token;
    },

    // يُستدعى كل مرة يُقرأ فيها session() — هنا ننقل البيانات من token للـ session
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        (session.user as { username?: string | null }).username =
          (token.username as string | null) ?? null;
      }
      return session;
    },
  },
});
