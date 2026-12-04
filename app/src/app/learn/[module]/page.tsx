import { notFound } from "next/navigation";
import { Placeholder } from "@/components/shell/Placeholder";
import { MODULES } from "@/lib/modules";

export function generateStaticParams() {
  return MODULES.filter((m) => m.available).map((m) => ({ module: m.slug }));
}

export default async function ModulePage({ params }: PageProps<"/learn/[module]">) {
  const { module } = await params;
  const meta = MODULES.find((m) => m.slug === module && m.available);
  if (!meta) notFound();
  return <Placeholder title={`Module ${meta.n}: ${meta.title}`} />;
}
