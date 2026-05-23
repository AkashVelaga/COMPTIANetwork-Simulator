import { AppShell } from "@/components/layout/AppShell";
import { ExamRunner } from "@/components/exam/ExamRunner";

export default async function ExamPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <AppShell>
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <ExamRunner examId={id} />
      </div>
    </AppShell>
  );
}
