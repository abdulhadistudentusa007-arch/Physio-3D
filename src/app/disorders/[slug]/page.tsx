import { notFound } from "next/navigation";
import DisorderDetailClient from "@/components/DisorderDetailClient";
import { getDisorderDetail } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function DisorderPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const detail = await getDisorderDetail(slug);
  if (!detail) notFound();

  const { createdAt, ...disorder } = detail.disorder;

  return (
    <DisorderDetailClient
      detail={{
        disorder,
        stages: detail.stages,
        weeks: detail.weeks,
        exercises: detail.exercises,
        related: detail.related,
      }}
    />
  );
}
