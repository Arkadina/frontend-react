import { useEffect, useState } from "react";
import { Loader2, Plus } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import type { Question } from "@/types";
import { getAllSubjects, getCategoriesBySubject, getSubcategoriesByCategory } from "@/utils/subjects";
import { createClient } from "@/utils/supabase/client";

type CreateQuestionDialogProps = {
  examId: string;
  nextQuestionNumber: number;
  year: number;
  institution: string | number | null | undefined;
  onCreated: (question: Question) => void;
};

type FormState = {
  type: Question["type"];
  correctAnswer: string;
  content: string;
  examQuestionNumber: string;
  subject: string;
  category: string;
  subcategory: string;
  statement: string;
  answerExplanation: string;
  alternatives: string[];
};

const emptyForm = (nextQuestionNumber: number): FormState => ({
  type: "objective",
  correctAnswer: "0",
  examQuestionNumber: String(nextQuestionNumber),
  content: "",
  subject: "",
  category: "",
  subcategory: "",
  statement: "",
  answerExplanation: "",
  alternatives: ["", "", "", "", ""],
});

export default function CreateQuestionDialog({
  examId,
  nextQuestionNumber,
  year,
  institution,
  onCreated,
}: CreateQuestionDialogProps) {
  const [open, setOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [form, setForm] = useState<FormState>(() => emptyForm(nextQuestionNumber));
  const subjects = getAllSubjects();
  const categories = form.subject ? getCategoriesBySubject(form.subject) : [];
  const subcategories = form.subject && form.category ? getSubcategoriesByCategory(form.subject, form.category) : [];
  const supabase = createClient();

  useEffect(() => {
    if (open) setForm(emptyForm(nextQuestionNumber));
  }, [open, nextQuestionNumber]);

  const updateForm = <Key extends keyof FormState>(key: Key, value: FormState[Key]) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const updateAlternative = (index: number, value: string) => {
    setForm((current) => {
      const alternatives = [...current.alternatives];
      alternatives[index] = value;
      return { ...current, alternatives };
    });
  };

  const handleCreate = async () => {
    const examQuestionNumber = Number(form.examQuestionNumber);
    const correctAnswer = Number(form.correctAnswer);
    const alternatives = form.alternatives.map((alternative) => alternative.trim());

    if (!form.statement.trim()) {
      toast.error("Informe o enunciado da questão.");
      return;
    }

    if (!Number.isInteger(examQuestionNumber) || examQuestionNumber < 1) {
      toast.error("Informe um número de questão válido.");
      return;
    }

    if (
      !Number.isInteger(correctAnswer) ||
      correctAnswer < 0 ||
      (form.type === "objective" && correctAnswer >= alternatives.length)
    ) {
      toast.error("Informe um gabarito válido.");
      return;
    }

    if (form.type === "objective" && alternatives.some((alternative) => !alternative)) {
      toast.error("Preencha todas as alternativas.");
      return;
    }

    setIsSaving(true);
    const { data, error } = await supabase
      .from("questions")
      .insert({
        exam_id: examId,
        type: form.type,
        correct_answer: correctAnswer,
        exam_question_number: examQuestionNumber,
        year: year ? String(year) : null,
        institution: institution ? String(institution) : null,
        subject: form.subject || null,
        category: form.category || null,
        sub_category: form.subcategory || null,
        statement: form.statement.trim(),
        content: form.content.trim(),
        answer_explanation: form.answerExplanation.trim() || null,
        alternatives: form.type === "objective" ? alternatives : [],
      })
      .select("*")
      .single();

    setIsSaving(false);

    if (error || !data) {
      toast.error("Não foi possível criar a questão.");
      return;
    }

    const { error: linkError } = await supabase.from("exams_questions").insert({
      exam_id: examId,
      question_id: data.id,
      exam_question_number: examQuestionNumber,
    });

    if (linkError) {
      console.error("Não foi possível vincular a questão à prova:", linkError);
      await supabase.from("questions").delete().eq("id", data.id);
      toast.error("A questão foi criada, mas não pôde ser vinculada à prova.");
      return;
    }

    onCreated(data as Question);
    setOpen(false);
    toast.success("Questão criada com sucesso.");
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button size="sm" className="gap-2">
            <Plus className="h-4 w-4" />
            Nova questão
          </Button>
        }
      />

      <DialogContent className="max-h-[90vh] sm:max-w-3xl overflow-y-auto ">
        <DialogHeader>
          <DialogTitle>Criar questão</DialogTitle>
          <DialogDescription>Cadastre uma questão diretamente nesta prova.</DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>Tipo</Label>
            <Select value={form.type} onValueChange={(value) => value && updateForm("type", value)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="objective">Objetiva</SelectItem>
                <SelectItem value="dissertative">Dissertativa</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="create-question-number">Número na prova</Label>
            <Input
              id="create-question-number"
              type="number"
              min="1"
              value={form.examQuestionNumber}
              onChange={(event) => updateForm("examQuestionNumber", event.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label>Resposta correta</Label>
            {form.type === "objective" ? (
              <Select value={form.correctAnswer} onValueChange={(value) => updateForm("correctAnswer", value ?? "")}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {form.alternatives.map((_, index) => (
                    <SelectItem key={index} value={String(index)}>
                      Alternativa {String.fromCharCode(65 + index)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <Input
                type="number"
                min="0"
                value={form.correctAnswer}
                onChange={(event) => updateForm("correctAnswer", event.target.value)}
              />
            )}
          </div>

          <div className="space-y-2">
            <Label>Assunto</Label>
            <Select
              value={form.subject}
              onValueChange={(value) =>
                setForm((current) => ({ ...current, subject: value ?? "", category: "", subcategory: "" }))
              }
            >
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
              value={form.category}
              disabled={!form.subject}
              onValueChange={(value) => setForm((current) => ({ ...current, category: value ?? "", subcategory: "" }))}
            >
              <SelectTrigger>
                <SelectValue placeholder="Selecione a categoria" />
              </SelectTrigger>
              <SelectContent>
                {categories.map((category) => (
                  <SelectItem key={category.category} value={category.category}>
                    {category.category}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Subcategoria</Label>
            <Select
              value={form.subcategory}
              disabled={!form.category}
              onValueChange={(value) => updateForm("subcategory", value ?? "")}
            >
              <SelectTrigger>
                <SelectValue placeholder="Selecione a subcategoria" />
              </SelectTrigger>
              <SelectContent>
                {subcategories.map((subcategory) => (
                  <SelectItem key={subcategory} value={subcategory}>
                    {subcategory}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="create-question-content">Conteúdo</Label>
            <Textarea
              id="create-question-content"
              value={form.content}
              onChange={(event) => updateForm("content", event.target.value)}
              className="min-h-32 resize-y"
              placeholder="Digite o conteúdo da questão"
            />
          </div>

          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="create-question-statement">Enunciado</Label>
            <Textarea
              id="create-question-statement"
              value={form.statement}
              onChange={(event) => updateForm("statement", event.target.value)}
              className="min-h-16 resize-y"
              placeholder="Digite o enunciado da questão"
            />
          </div>

          {form.type === "objective" && (
            <div className="space-y-3 sm:col-span-2">
              <Label>Alternativas</Label>
              {form.alternatives.map((alternative, index) => (
                <div key={index} className="flex items-center gap-3">
                  <span className="w-6 text-center text-sm font-semibold text-muted-foreground">
                    {String.fromCharCode(65 + index)}
                  </span>
                  <Input
                    value={alternative}
                    onChange={(event) => updateAlternative(index, event.target.value)}
                    placeholder={`Alternativa ${String.fromCharCode(65 + index)}`}
                  />
                </div>
              ))}
            </div>
          )}

          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="create-question-explanation">Explicação da resposta</Label>
            <Textarea
              id="create-question-explanation"
              value={form.answerExplanation}
              onChange={(event) => updateForm("answerExplanation", event.target.value)}
              className="min-h-24 resize-y"
              placeholder="Digite a explicação do gabarito"
            />
          </div>
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => setOpen(false)}>
            Cancelar
          </Button>
          <Button type="button" onClick={handleCreate} disabled={isSaving} className="gap-2">
            {isSaving && <Loader2 className="h-4 w-4 animate-spin" />}
            Criar questão
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
