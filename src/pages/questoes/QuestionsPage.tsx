import PageHeader from "@/components/shared/PageHeader";
import { usePageTitle } from "@/hooks/usePageTitle";
import QuestionList from "@/pages/questoes/components/QuestionList";

export default function QuestionsPage() {
  usePageTitle("Questões");

  return (
    <div className="w-full">
      <PageHeader
        breadcrumb={[{ label: "Questões" }]}
        title="Questões"
        description="Filtre por disciplina, banca ou dificuldade e responda no seu ritmo."
        className="print:hidden"
        variant="attached"
      />
      <QuestionList />
    </div>
  );
}
