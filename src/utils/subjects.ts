import matematica from "@/constants/matematica.json";
import portugues from "@/constants/portugues.json";
import ingles from "@/constants/ingles.json";
import espanhol from "@/constants/espanhol.json";
import fisica from "@/constants/fisica.json";
import quimica from "@/constants/quimica.json";
import biologia from "@/constants/biologia.json";
import historia from "@/constants/historia.json";
import geografia from "@/constants/geografia.json";
import filosofia from "@/constants/filosofia.json";
import sociologia from "@/constants/sociologia.json";
import artes from "@/constants/artes.json";
import literatura from "@/constants/literatura.json";
import atualidades from "@/constants/atualidades.json";

export interface Category {
  category: string;
  subcategories: string[];
}

export interface SubjectData {
  name: string;
  categories: Category[];
}

const subjectsData: SubjectData[] = [
  { name: "Matemática", categories: matematica },
  { name: "Português", categories: portugues },
  { name: "Inglês", categories: ingles },
  { name: "Espanhol", categories: espanhol },
  { name: "Física", categories: fisica },
  { name: "Química", categories: quimica },
  { name: "Biologia", categories: biologia },
  { name: "História", categories: historia },
  { name: "Geografia", categories: geografia },
  { name: "Filosofia", categories: filosofia },
  { name: "Sociologia", categories: sociologia },
  { name: "Artes", categories: artes },
  { name: "Literatura", categories: literatura },
  { name: "Atualidades", categories: atualidades },
];

export function getAllSubjects(): SubjectData[] {
  return subjectsData;
}

export function getSubjectByName(name: string): SubjectData | undefined {
  return subjectsData.find((subject) => subject.name === name);
}

export function getCategoriesBySubject(subjectName: string): Category[] {
  const subject = getSubjectByName(subjectName);
  return subject?.categories || [];
}

export function getSubcategoriesByCategory(subjectName: string, categoryName: string): string[] {
  const subject = getSubjectByName(subjectName);
  const category = subject?.categories.find((c) => c.category === categoryName);
  return category?.subcategories || [];
}
