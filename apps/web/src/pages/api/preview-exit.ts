import type { APIRoute } from "astro";

export const GET: APIRoute = async () => {
  return new Response(null, {
    status: 302,
    headers: {
      "Set-Cookie": "radio-preview=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0",
      Location: "/",
    },
  });
};
