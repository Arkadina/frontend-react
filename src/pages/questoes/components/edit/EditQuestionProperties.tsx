import { useEffect, useState } from "react";
import { Check, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { Question } from "@/types";
import { getAllSubjects, getCategoriesBySubject, getSubcategoriesByCategory } from "@/utils/subjects";
import { createClient } from "@/utils/supabase/client";

type QuestionProperties = {
  correctAnswer: string;
  examQuestionNumber: string;
  category: string;
  subcategory: string;
  subject: string;
  statement: string;
  answerExplanation: string;
};

function EditQuestionProperties({ question }: { question: Question }) {
  const [fields, setFields] = useState<QuestionProperties>({
    correctAnswer: String(question.correct_answer ?? ""),
    examQuestionNumber: String(question.exam_question_number ?? ""),
    category: question.category ?? "",
    subcategory: question.sub_category ?? "",
    subject: question.subject ?? "",
    statement: question.statement ?? "",
    answerExplanation: question.answer_explanation ?? "",
  });
  const [isSaving, setIsSaving] = useState(false);
  const subjects = getAllSubjects();
  const categories = fields.subject ? getCategoriesBySubject(fields.subject) : [];
  const subcategories =
    fields.subject && fields.category ? getSubcategoriesByCategory(fields.subject, fields.category) : [];
  const supabase = createClient();

  useEffect(() => {
    setFields({
      correctAnswer: String(question.correct_answer ?? ""),
      examQuestionNumber: String(question.exam_question_number ?? ""),
      category: question.category ?? "",
      subcategory: question.sub_category ?? "",
      subject: question.subject ?? "",
      statement: question.statement ?? "",
      answerExplanation: question.answer_explanation ?? "",
    });
  }, [question]);

  const updateField = (field: keyof QuestionProperties, value: string) => {
    setFields((current) => ({ ...current, [field]: value }));
  };

  const handleSubjectChange = (subject: string) => {
    setFields((current) => ({ ...current, subject, category: "", subcategory: "" }));
  };

  const handleCategoryChange = (category: string) => {
    setFields((current) => ({ ...current, category, subcategory: "" }));
  };

  const handleSave = async () => {
    const correctAnswer = Number(fields.correctAnswer);
    const examQuestionNumber = fields.examQuestionNumber ? Number(fields.examQuestionNumber) : null;

    if (!Number.isInteger(correctAnswer) || correctAnswer < 0) {
      toast.error("Informe um gabarito válido.");
      return;
    }

    if (examQuestionNumber !== null && (!Number.isInteger(examQuestionNumber) || examQuestionNumber < 1)) {
      toast.error("Informe um número de questão válido.");
      return;
    }

    setIsSaving(true);
    const { error } = await supabase
      .from("questions")
      .update({
        correct_answer: correctAnswer,
        exam_question_number: examQuestionNumber,
        category: fields.category || null,
        sub_category: fields.subcategory || null,
        subject: fields.subject || null,
        statement: fields.statement || null,
        answer_explanation: fields.answerExplanation || null,
      })
      .eq("id", question.id);

    setIsSaving(false);

    if (error) {
      toast.error("Não foi possível salvar as propriedades da questão.");
      return;
    }

    toast.success("Propriedades da questão salvas.");
  };

  return (
    <div className="mt-4 space-y-5 rounded-xl border border-border bg-card p-5">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-semibold text-foreground">Propriedades da questão</h2>
          <p className="text-xs text-muted-foreground">Atualize os dados usados na classificação e correção.</p>
        </div>
        <Button size="sm" onClick={handleSave} disabled={isSaving} className="gap-2">
          {isSaving ? <Loader2 size={15} className="animate-spin" /> : <Check size={15} />}
          Salvar
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor={`correct-answer-${question.id}`}>Resposta correta</Label>
          {question.type === "objective" ? (
            <Select value={fields.correctAnswer} onValueChange={(value) => updateField("correctAnswer", value ?? "")}>
              <SelectTrigger id={`correct-answer-${question.id}`}>
                <SelectValue placeholder="Selecione a alternativa" />
              </SelectTrigger>
              <SelectContent>
                {question.alternatives.map((_, index) => (
                  <SelectItem key={index} value={String(index)}>
                    Alternativa {String.fromCharCode(65 + index)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : (
            <Input
              id={`correct-answer-${question.id}`}
              type="number"
              min="0"
              value={fields.correctAnswer}
              onChange={(event) => updateField("correctAnswer", event.target.value)}
            />
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor={`exam-number-${question.id}`}>Número na prova</Label>
          <Input
            id={`exam-number-${question.id}`}
            type="number"
            min="1"
            value={fields.examQuestionNumber}
            onChange={(event) => updateField("examQuestionNumber", event.target.value)}
            placeholder="Sem número"
          />
        </div>

        <div className="space-y-2">
          <Label>Assunto</Label>
          <Select value={fields.subject} onValueChange={(value) => handleSubjectChange(value ?? "")}>
            <SelectTrigger>
              <SelectValue placeholder="Selecione o assunto" />
            </SelectTrigger>
            <SelectContent>
              {subjects.map((subject) => (
                <SelectItem key={subject.name} value={subject.name}>
                  {subject.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label>Categoria</Label>
          <Select
            value={fields.category}
            onValueChange={(value) => handleCategoryChange(value ?? "")}
            disabled={!fields.subject}
          >
            <SelectTrigger>
              <SelectValue placeholder="Selecione a categoria" />
            </SelectTrigger>
            <SelectContent>
              {categories.map((item) => (
                <SelectItem key={item.category} value={item.category}>
                  {item.category}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2 sm:col-span-2">
          <Label>Subcategoria</Label>
          <Select
            value={fields.subcategory}
            onValueChange={(value) => updateField("subcategory", value ?? "")}
            disabled={!fields.category}
          >
            <SelectTrigger>
              <SelectValue placeholder="Selecione a subcategoria" />
            </SelectTrigger>
            <SelectContent>
              {subcategories.map((item) => (
                <SelectItem key={item} value={item}>
                  {item}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor={`statement-${question.id}`}>Statement</Label>
          <Textarea
            id={`statement-${question.id}`}
            value={fields.statement}
            onChange={(event) => updateField("statement", event.target.value)}
            placeholder="Digite o statement da questão"
            className="min-h-[90px] resize-y"
          />
        </div>

        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor={`answer-explanation-${question.id}`}>Explicação da resposta</Label>
          <Textarea
            id={`answer-explanation-${question.id}`}
            value={fields.answerExplanation}
            onChange={(event) => updateField("answerExplanation", event.target.value)}
            placeholder="Digite a explicação do gabarito"
            className="min-h-[120px] resize-y"
          />
        </div>
      </div>
    </div>
  );
}

export default EditQuestionProperties;
