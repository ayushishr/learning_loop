import { NextResponse } from "next/server";
import { Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { Card } from "@/models/Card";
import { ReviewLog } from "@/models/ReviewLog";
import { cardUpdateSchema } from "@/lib/validators";
import { requireUserId, badRequest, notFound } from "@/lib/api";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: Ctx) {
  const auth = await requireUserId();
  if (!auth.ok) return auth.response;
  const { id } = await params;
  if (!Types.ObjectId.isValid(id)) return notFound();

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return badRequest("Invalid JSON");
  }

  const parsed = cardUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return badRequest("Validation failed", { issues: parsed.error.flatten().fieldErrors });
  }

  await connectDB();
  const card = await Card.findOneAndUpdate(
    { _id: id, userId: auth.userId },
    parsed.data,
    { new: true }
  ).lean();

  if (!card) return notFound("Card not found");

  return NextResponse.json({
    id: String(card._id),
    front: card.front,
    back: card.back,
    updatedAt: card.updatedAt,
  });
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const auth = await requireUserId();
  if (!auth.ok) return auth.response;
  const { id } = await params;
  if (!Types.ObjectId.isValid(id)) return notFound();

  await connectDB();
  const card = await Card.findOneAndDelete({ _id: id, userId: auth.userId });
  if (!card) return notFound("Card not found");

  await ReviewLog.deleteMany({ cardId: id, userId: auth.userId });

  return NextResponse.json({ ok: true });
}
