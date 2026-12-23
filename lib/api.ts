import { auth } from "@clerk/nextjs/server";
import { z } from "zod";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export async function requireUser() {
  const { userId } = await auth();
  if (!userId) throw new ApiError(401, "Sign in to continue.");
  return userId;
}

export function parseId(value: string) {
  const id = Number(value);
  if (!Number.isSafeInteger(id) || id < 1) throw new ApiError(404, "Not found.");
  return id;
}

export async function readJson(req: Request) {
  try {
    return await req.json();
  } catch {
    throw new ApiError(400, "Send a JSON body.");
  }
}

export function route<Context>(
  handler: (req: Request, context: Context) => Promise<Response>,
) {
  return async (req: Request, context: Context) => {
    try {
      return await handler(req, context);
    } catch (err) {
      if (err instanceof ApiError) {
        return Response.json({ error: err.message }, { status: err.status });
      }
      if (err instanceof z.ZodError) {
        return Response.json({ error: err.issues[0].message }, { status: 400 });
      }

      console.error(err);
      const { message, stack, cause } = err as Error;
      return Response.json(
        { error: message, cause: cause ? String(cause) : undefined, stack },
        { status: 500 },
      );
    }
  };
}
