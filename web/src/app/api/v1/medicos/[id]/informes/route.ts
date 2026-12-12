import { NextRequest, NextResponse } from "next/server";
import { API_UUID, LIST_PAGE_SIZE, notFound, requestedPage } from "@/lib/api-http";
import { isApiDenial, requireApiPermission } from "@/lib/auth";
import { queryMedicoAtenciones } from "@/lib/medico-data";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const gate = await requireApiPermission("medicos.read");
  if (isApiDenial(gate)) return gate;

  const { id } = await context.params;
  if (!API_UUID.test(id)) return notFound();

  const result = await queryMedicoAtenciones(
    id,
    "informe",
    requestedPage(request.nextUrl.searchParams.get("page")),
    LIST_PAGE_SIZE,
  );
  if (!result) return notFound();

  return NextResponse.json({
    total: result.total,
    page: result.page,
    pageSize: LIST_PAGE_SIZE,
    rows: result.rows,
  });
}
