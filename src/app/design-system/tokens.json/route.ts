import { tokenData } from "@/lib/ds/model";

export const dynamic = "force-static";

export function GET() {
  return Response.json(tokenData());
}
