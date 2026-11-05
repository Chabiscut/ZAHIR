import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import { connectDB } from "@/lib/db";
import User from "@/models/User";

export const { handlers, signIn, signOut, auth } = NextAuth({
  providers: [
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    }),
  ],
  session: { strategy: "jwt" },
  callbacks: {
    async signIn({ user, account }) {
      try {
        await connectDB();
        const existing = await User.findOne({ email: user.email });
        if (!existing) {
          await User.create({
            name: user.name,
            email: user.email,
            image: user.image,
            provider: "google",
            providerId: account?.providerAccountId,
            role: "customer",
          });
        } else {
          existing.name = user.name;
          existing.image = user.image;
          await existing.save();
        }
        return true;
      } catch (err) {
        console.error("signIn error:", err);
        return true; // still allow sign-in even if DB fails
      }
    },
    async jwt({ token }) {
      try {
        await connectDB();
        const dbUser = await User.findOne({ email: token.email }).lean();
        token.role = dbUser?.role || "customer";
        token.userId = dbUser?._id?.toString() || null;
      } catch (err) {
        console.error("jwt error:", err);
        token.role = "customer";
        token.userId = null;
      }
      return token;
    },
    async session({ session, token }) {
      session.user.role = token.role || "customer";
      session.user.id = token.userId || null;
      return session;
    },
  },
  pages: {
    signIn: "/login",
  },
});
