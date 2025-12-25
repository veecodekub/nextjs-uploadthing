import { db } from "@/db";
import { fileTable } from "@/db/schema";
import { inArray } from "drizzle-orm";
import { createRouteHandler } from "uploadthing/next";
import { UTApi } from "uploadthing/server";
import { ourFileRouter } from "./core";

export const { GET, POST } = createRouteHandler({
  router: ourFileRouter,
});

const utapi = new UTApi();

export async function DELETE(request: Request) {
  const data = await request.json();

  if (!data.urls || !Array.isArray(data.urls)) {
    return Response.json(
      { message: "Invalid request, URLs are required" },
      { status: 400 }
    );
  }

  const urls = data.urls.map((url: string) =>
    url.substring(url.lastIndexOf("/") + 1)
  );
  const { success } = await utapi.deleteFiles(urls);

  if (success) {
    await db.delete(fileTable).where(inArray(fileTable.url, data.urls));
    return Response.json({ message: "ok" });
  }

  return Response.json({ message: "failed to delete" }, { status: 500 });
}
