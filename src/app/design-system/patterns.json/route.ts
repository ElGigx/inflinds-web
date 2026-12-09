import patterns from "@/content/design-system/patterns.json";
import rules from "@/content/design-system/rules.json";
import navigation from "@/content/design-system/navigation.json";

export const dynamic = "force-static";

export function GET() {
  return Response.json({ ...patterns, rules: rules.rules, navigation });
}
