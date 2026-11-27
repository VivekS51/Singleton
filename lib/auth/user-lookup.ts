import mongoose from "mongoose";
import { connectToDatabase } from "@/database/mongoose";

export interface BasicUserRecord {
  id: string;
  email: string;
  name: string;
}

/**
 * Looks up a user from Better Auth's `user` collection by string id or ObjectId.
 */
export async function findAuthUserById(
  userId: string
): Promise<BasicUserRecord | null> {
  const instance = await connectToDatabase();
  const db = instance.connection.db;
  if (!db) return null;

  const userCollection = db.collection("user");
  const filter = mongoose.Types.ObjectId.isValid(userId)
    ? { $or: [{ id: userId }, { _id: new mongoose.Types.ObjectId(userId) }] }
    : { id: userId };

  const doc = await userCollection.findOne<{
    _id: unknown;
    id?: string;
    email?: string;
    name?: string;
  }>(filter);

  if (!doc || !doc.email) return null;

  return {
    id: doc.id ?? String(doc._id),
    email: doc.email,
    name: doc.name ?? "Investor",
  };
}
