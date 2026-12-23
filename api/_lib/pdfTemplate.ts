import { marked } from "marked";

/** Só o que o PDF usa de cada questão. */
type PdfQuestion = {
  content: string | null;
  alternatives: string[] | null;
  correct_answer: number;
  institution: string | null;
  year: number | string | null;
};

export type PdfList = { name: string; lists_answers: PdfQuestion[] };

const IMAGE_URL = /^https?:\/\/.+\.(png|jpe?g|gif|webp|svg)(\?.*)?$/i;
const DISSERTATIVE_LINES = 10;

const letter = (index: number) => String.fromCharCode(65 + index);
const pad = (n: number) => String(n).padStart(2, "0");

function escapeHtml(text: string) {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/** Documento HTML completo da lista, pronto para o Puppeteer. */
export async function PdfTemplate({ list }: { list: PdfList }) {
  const questions = list.lists_answers;
  const questionsHtml = await Promise.all(questions.map(renderQuestion));
  const hasObjective = questions.some((q) => q.alternatives?.length);

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8" />
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link href="https://fonts.googleapis.com/css2?family=Work+Sans:wght@400;500;600&display=swap" rel="stylesheet" />
<script>
window.MathJax = { tex: { inlineMath: [["$", "$"], ["\\\\(", "\\\\)"]] } };
</script>
<script async src="https://cdn.jsdelivr.net/npm/mathjax@3/es5/tex-svg.js"></script>
<style>${STYLES}</style>
</head>
<body>
${renderCover(list)}
<main class="questions">
${questionsHtml.join("")}
</main>
${hasObjective ? renderAnswerSheet(questions) : ""}
${hasObjective ? renderAnswerKey(questions) : ""}
</body>
</html>`;
}

/** Cabeçalho repetido em todas as páginas (o Puppeteer exige estilos inline aqui). */
export function pdfHeaderTemplate(listName: string) {
  return `
<div style="width:100%;padding:0 48px;box-sizing:border-box;font-family:'Work Sans',Arial,sans-serif;font-size:9px;color:#64748b;">
  <div style="display:flex;justify-content:space-between;align-items:center;">
    <span style="font-weight: 600;color:#155dfc;letter-spacing:0.02em;">Highus</span>
    <span style="max-width:70%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(listName)}</span>
  </div>
</div>`;
}

export function pdfFooterTemplate() {
  return `
<div style="width:100%;padding:0 48px;box-sizing:border-box;font-family:'Work Sans',Arial,sans-serif;font-size:9px;color:#94a3b8;">
  <div style="display:flex;justify-content:space-between;align-items:center;border-top:1px solid #e2e8f0;padding-top:6px;">
    <span>highus.com.br</span>
    <span><span class="pageNumber" style="color:#155dfc;font-weight: 600;"></span> / <span class="totalPages"></span></span>
  </div>
</div>`;
}

function renderCover(list: PdfList) {
  return `
<header class="cover">
  <h1>${escapeHtml(list.name)}</h1>
</header>`;
}

async function renderQuestion(question: PdfQuestion, index: number) {
  const content = await marked.parse(question.content ?? "");
  const source = [question.institution, question.year].filter(Boolean).join(" · ");
  const alternatives = question.alternatives ?? [];

  const body =
    alternatives.length > 0
      ? `<ol class="alternatives">${alternatives.map(renderAlternative).join("")}</ol>`
      : `<div class="answer-lines">${'<div class="line"></div>'.repeat(DISSERTATIVE_LINES)}</div>`;

  return `
<article class="question">
  <div class="question-header">
    <span class="question-number">Questão ${pad(index + 1)}</span>
    ${source ? `<span class="question-source">${escapeHtml(source)}</span>` : ""}
  </div>
  <div class="content">${content}</div>
  ${body}
</article>`;
}

function renderAlternative(alternative: string, index: number) {
  const value = IMAGE_URL.test(alternative)
    ? `<img src="${alternative}" alt="Alternativa ${letter(index)}" />`
    : alternative;

  return `
<li class="alternative">
  <span class="bubble">${letter(index)}</span>
  <div class="alternative-content">${value}</div>
</li>`;
}

function renderAnswerSheet(questions: PdfQuestion[]) {
  const rows = questions
    .map((question, index) => {
      const count = question.alternatives?.length ?? 0;
      const bubbles = count
        ? Array.from({ length: count }, (_, i) => `<span class="bubble small">${letter(i)}</span>`).join("")
        : `<span class="muted">Dissertativa</span>`;
      return `<div class="sheet-row"><span class="sheet-number">${pad(index + 1)}</span>${bubbles}</div>`;
    })
    .join("");

  return `
<section class="sheet page-break">
  <h2>Folha de respostas</h2>
  <p class="section-hint">Preencha a alternativa que você considera correta em cada questão.</p>
  <div class="sheet-grid">${rows}</div>
</section>`;
}

function renderAnswerKey(questions: PdfQuestion[]) {
  const items = questions
    .map((question, index) => {
      const answer =
        question.alternatives?.length && question.correct_answer >= 0 ? letter(question.correct_answer) : "—";
      return `<div class="key-item"><span>${pad(index + 1)}</span><strong>${answer}</strong></div>`;
    })
    .join("");

  return `
<section class="key page-break">
  <h2>Gabarito</h2>
  <p class="section-hint">Confira suas respostas depois de resolver a lista.</p>
  <div class="key-grid">${items}</div>
</section>`;
}

const STYLES = `
@page { size: A4; }

* { box-sizing: border-box; }

body {
  margin: 0;
  font-family: "Work Sans", Arial, sans-serif;
  font-size: 13px;
  line-height: 1.6;
  color: #1e293b;
  -webkit-print-color-adjust: exact;
  print-color-adjust: exact;
}

/* Capa */
.cover { margin-bottom: 8px; text-align: center; }
.cover h1 { margin: 0; font-size: 24px; line-height: 1.25; font-weight: 600; color: #172b4d; }

/* Questões */
.question { padding: 18px 0 20px; border-bottom: 1px dashed #e2e8f0; break-inside: avoid; }
.question:last-child { border-bottom: none; }
.question-header {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 10px;
  break-after: avoid;
}
.question-number {
  padding: 4px 12px;
  border-radius: 8px;
  background: #155dfc;
  color: #ffffff;
  font-size: 11px;
  font-weight: 600;
}
.question-source { font-size: 10.5px; font-weight: 600; color: #64748b; }

.content p { margin: 6px 0; text-align: justify; overflow-wrap: break-word; }
.content strong { font-weight: 600; }
.content h3 { margin: 14px 0 8px; text-align: center; font-size: 15px; font-weight: 600; color: #0f172a; }
.content a { color: inherit; text-decoration: none; }
.content img { display: block; max-width: 100%; max-height: 360px; height: auto; margin: 12px auto; break-inside: avoid; }
.content ul, .content ol { margin: 6px 0; padding-left: 22px; }
.content li { margin: 3px 0; }
.content blockquote {
  margin: 10px 0;
  padding: 8px 14px;
  border-radius: 8px;
  background: #f8fafc;
  color: #475569;
  font-size: 12px;
}
.content table { margin: 12px auto; border-collapse: collapse; font-size: 12px; break-inside: avoid; }
.content th { padding: 6px 10px; border: 1px solid #cbd5e1; background: #eff6ff; font-weight: 600; }
.content td { padding: 6px 10px; border: 1px solid #e2e8f0; text-align: center; }
.content table p { margin: 0; text-align: center; }

/* Alternativas */
.alternatives { list-style: none; margin: 12px 0 0; padding: 0; display: grid; gap: 6px; }
.alternative {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 4px 0;
  break-inside: avoid;
}
.alternative-content { flex: 1; padding-top: 1px; }
.alternative-content p { margin: 0; }
.alternative-content img { display: block; max-width: 260px; height: auto; }
.bubble {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  border: 1.5px solid #93c5fd;
  border-radius: 999px;
  color: #1d4ed8;
  font-size: 10.5px;
  font-weight: 600;
}

/* Dissertativas */
.answer-lines { margin-top: 14px; break-inside: avoid; }
.answer-lines .line { height: 26px; border-bottom: 1px solid #cbd5e1; }

/* Folha de respostas e gabarito */
.page-break { break-before: page; }
h2 { margin: 0; font-size: 20px; font-weight: 600; color: #172b4d; }
.section-hint { margin: 4px 0 18px; font-size: 11.5px; color: #64748b; }
.sheet-grid { columns: 2; column-gap: 28px; }
.sheet-row {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 0;
  border-bottom: 1px solid #f1f5f9;
  break-inside: avoid;
}
.sheet-number { width: 26px; font-size: 11px; font-weight: 600; color: #155dfc; }
.bubble.small { width: 20px; height: 20px; font-size: 9.5px; }
.muted { font-size: 10.5px; color: #94a3b8; }
.key-grid { display: grid; grid-template-columns: repeat(6, 1fr); gap: 8px; }
.key-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 12px;
  background: #f8fbff;
  font-size: 11px;
  color: #64748b;
}
.key-item strong { font-size: 14px; color: #1d4ed8; }

/* MathJax */
mjx-container { display: inline-block; vertical-align: middle; }
mjx-container[display="true"] { display: block; margin: 12px 0; text-align: center; }
mjx-container svg { max-width: 100%; height: auto; }
mjx-container svg g, mjx-container svg path { stroke: none; }
`;
