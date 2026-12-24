import { cop } from "@/lib/format";

export default function PriceTag({
  value,
  className = "",
}: {
  value: number;
  className?: string;
  align?: "left" | "right";
}) {
  return <span className={className}>{cop(value)}</span>;
}
