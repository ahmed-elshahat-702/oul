import { db } from "@/prisma/db";

export { db };

// Fallback compatibility alias for any code expecting { prisma }
export const prisma = {
  user: {
    findUnique: async ({ where }: { where: { id?: string; email?: string } }) => {
      if (where.email) return db.orm.public.User.where({ email: where.email }).first();
      if (where.id) return db.orm.public.User.where({ id: where.id }).first();
      return null;
    },
  },
};
