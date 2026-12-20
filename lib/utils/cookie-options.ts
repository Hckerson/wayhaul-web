import { serverEnv } from "@/lib/validations/env";

export const cookieOptions = (maxAge: number) => ({
    httpOnly: true,
    secure: serverEnv().NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge,
});
