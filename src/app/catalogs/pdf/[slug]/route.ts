import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { S3Client, GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

export const dynamic = "force-dynamic";

function extractPdfKey(catalogUrl: string): string | null {
  if (!catalogUrl) return null;

  if (catalogUrl.includes("/api/pdf")) {
    const queryIndex = catalogUrl.indexOf("?");
    if (queryIndex !== -1) {
      const params = new URLSearchParams(catalogUrl.slice(queryIndex + 1));
      const file = params.get("file");
      if (file) return file;
    }
  }

  if (catalogUrl.includes("backblazeb2.com")) {
    const filename = catalogUrl.split("/").pop()?.split("?")[0];
    if (filename) return decodeURIComponent(filename);
  }

  return null;
}

export async function GET(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const cleanSlug = decodeURIComponent(slug).replace(/\.pdf$/i, "");

  const { searchParams } = new URL(request.url);
  const isDownload =
    searchParams.get("action") === "download" ||
    searchParams.get("download") === "1";

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !supabaseKey) {
    return NextResponse.json(
      { error: "Server configuration missing" },
      { status: 500 }
    );
  }

  const supabase = createClient(supabaseUrl, supabaseKey);
  const { data: catalog, error } = await supabase
    .from("page_catalogs")
    .select("name, slug, url")
    .eq("slug", cleanSlug)
    .maybeSingle();

  if (error || !catalog || !catalog.url) {
    return NextResponse.json({ error: "Catalog not found" }, { status: 404 });
  }

  try {
    const pdfKey = extractPdfKey(catalog.url);
    let upstreamUrl = catalog.url;

    if (pdfKey) {
      const s3Client = new S3Client({
        endpoint: "https://s3.ca-east-006.backblazeb2.com",
        region: "ca-east-006",
        credentials: {
          accessKeyId: process.env.B2_KEY_ID as string,
          secretAccessKey: process.env.B2_APP_KEY as string,
        },
      });

      const command = new GetObjectCommand({
        Bucket: "goals-floors-pdf",
        Key: pdfKey,
      });

      upstreamUrl = await getSignedUrl(s3Client, command, { expiresIn: 3600 });
    }

    const upstreamRes = await fetch(upstreamUrl);
    if (!upstreamRes.ok || !upstreamRes.body) {
      return NextResponse.json(
        { error: "Failed to fetch catalog PDF" },
        { status: upstreamRes.status || 502 }
      );
    }

    const safeFileName = `${cleanSlug}.pdf`;
    const disposition = isDownload
      ? `attachment; filename="${safeFileName}"`
      : `inline; filename="${safeFileName}"`;

    return new NextResponse(upstreamRes.body, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": disposition,
        "Cache-Control": "public, max-age=86400, s-maxage=86400",
        "X-Robots-Tag": "all",
      },
    });
  } catch (err: any) {
    console.error("Error streaming catalog PDF:", err);
    return NextResponse.json(
      { error: "Failed to load PDF", details: err?.message || String(err) },
      { status: 500 }
    );
  }
}
