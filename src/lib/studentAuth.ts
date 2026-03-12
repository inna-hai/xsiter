import jwt from "jsonwebtoken";
import { NextRequest } from "next/server";
import { prisma } from "./db";

const JWT_SECRET = process.env.JWT_SECRET || "xsiter-secret-key-change-in-production";

interface StudentTokenPayload {
  customerId: string;
  email: string;
  subdomain: string;
  sessionId: string;
}

export function createStudentToken(customer: { id: string; email: string | null }, subdomain: string, sessionId: string): string {
  return jwt.sign(
    { customerId: customer.id, email: customer.email || "", subdomain, sessionId } as StudentTokenPayload,
    JWT_SECRET,
    { expiresIn: "30d" }
  );
}

export function verifyStudentToken(token: string): StudentTokenPayload | null {
  try {
    return jwt.verify(token, JWT_SECRET) as StudentTokenPayload;
  } catch {
    return null;
  }
}

/**
 * Register a new device session for a customer.
 * If max devices exceeded, removes the oldest session (Netflix-style).
 * Returns the new session ID.
 */
export async function registerDeviceSession(
  customerId: string,
  token: string,
  deviceInfo: string | null,
  maxDevices: number = 3
): Promise<string> {
  // Create new session
  const session = await prisma.customerSession.create({
    data: {
      customerId,
      token,
      deviceInfo,
    },
  });

  // Count active sessions
  const sessions = await prisma.customerSession.findMany({
    where: { customerId },
    orderBy: { lastUsed: "asc" },
  });

  // If over limit, remove oldest sessions
  if (sessions.length > maxDevices) {
    const toRemove = sessions.slice(0, sessions.length - maxDevices);
    await prisma.customerSession.deleteMany({
      where: { id: { in: toRemove.map((s) => s.id) } },
    });
  }

  return session.id;
}

export async function getStudentFromRequest(req: NextRequest, subdomain: string) {
  const cookieHeader = req.cookies.get("student_token")?.value;
  if (!cookieHeader) return null;

  const payload = verifyStudentToken(cookieHeader);
  if (!payload) return null;

  // Verify subdomain matches
  if (payload.subdomain !== subdomain) return null;

  // Verify session still exists (not kicked by device limit)
  if (payload.sessionId) {
    const session = await prisma.customerSession.findUnique({
      where: { id: payload.sessionId },
    });
    if (!session) return null;

    // Update lastUsed
    await prisma.customerSession.update({
      where: { id: payload.sessionId },
      data: { lastUsed: new Date() },
    }).catch(() => {}); // ignore errors
  }

  const customer = await prisma.customer.findUnique({
    where: { id: payload.customerId },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      avatarUrl: true,
      userId: true,
      user: { select: { subdomain: true } },
    },
  });

  if (!customer) return null;

  // Verify this customer belongs to the correct creator (subdomain)
  if (customer.user.subdomain !== subdomain) return null;

  return customer;
}
