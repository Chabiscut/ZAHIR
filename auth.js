import NextAuth from "next-auth";
import { connectDB } from "@/lib/db";
import User from "@/models/User";
import authConfig from "@/auth.config";

export const { handlers, signIn, signOut, auth } = NextAuth({
  ...authConfig,
  callbacks: {
    ...authConfig.callbacks,
    async signIn({ user, account }) {
      if (!user.email) {
        console.error("signIn error: OAuth provider did not provide an email address");
        return false;
      }

      try {
        await connectDB();
        const email = user.email.trim().toLowerCase();
        const existing = await User.findOne({ email });
        if (!existing) {
          await User.create({
            name: user.name,
            email,
            image: user.image,
            provider: account?.provider || "google",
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
        return false;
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
  },
});
