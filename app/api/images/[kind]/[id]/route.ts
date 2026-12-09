import { env } from "@/shared/config/env";

type ImageKind = "professionals" | "categories";

const imageSources: Record<ImageKind, { endpoint: string; field: string }> = {
  professionals: { endpoint: "professional-profiles", field: "user_profile_pic" },
  categories: { endpoint: "service-categories", field: "icon" },
};

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ kind: string; id: string }> }
) {
  const { kind, id } = await params;
  if (!(kind in imageSources) || !/^\d+$/.test(id)) {
    return new Response(null, { status: 404 });
  }

  const source = imageSources[kind as ImageKind];
  try {
    const profileResponse = await fetch(
      `${env.apiBaseUrl}/webapp/${source.endpoint}/${id}/`,
      { cache: "no-store" }
    );
    if (!profileResponse.ok) return new Response(null, { status: 404 });
    const data = await profileResponse.json();
    const imageUrl = data[source.field];
    if (typeof imageUrl !== "string" || !imageUrl) {
      return new Response(null, { status: 404 });
    }

    const imageResponse = await fetch(new URL(imageUrl, env.apiBaseUrl), {
      cache: "no-store",
    });
    if (!imageResponse.ok || !imageResponse.body) {
      return new Response(null, { status: 502 });
    }
    const contentType = imageResponse.headers.get("content-type") ?? "";
    if (!contentType.startsWith("image/")) {
      return new Response(null, { status: 502 });
    }
    return new Response(imageResponse.body, {
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=86400, s-maxage=86400",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response(null, { status: 502 });
  }
}
