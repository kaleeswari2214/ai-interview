import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { formatDateTime, formatDuration } from './constants';

export function exportInterviewReportPdf(reportData) {
  const { interview, report, questions } = reportData;
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 40;
  let y = 44;

  // Header Banner
  doc.setFillColor(37, 99, 235);
  doc.rect(0, 0, pageWidth, 86, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(20);
  doc.setFont('helvetica', 'bold');
  doc.text('IntervIQ AI — Interview Performance Report', margin, 40);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text(
    `Generated: ${formatDateTime(report.generated_at || new Date().toISOString())}`,
    margin,
    62
  );

  y = 114;
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.text('Interview Overview', margin, y);
  y += 10;

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    theme: 'grid',
    styles: { fontSize: 9.5, cellPadding: 7 },
    headStyles: { fillColor: [241, 245, 249], textColor: [15, 23, 42], fontStyle: 'bold' },
    body: [
      ['Candidate', interview.candidate_name || 'Candidate', 'Job Role', interview.job_role],
      ['Category', interview.category, 'Experience', interview.experience_level],
      ['Difficulty', interview.difficulty, 'Duration', formatDuration(interview.duration_seconds)],
      [
        'Overall Score',
        `${Number(report.overall_percentage).toFixed(1)}% (${Number(report.total_score).toFixed(0)}/${Number(report.max_score).toFixed(0)})`,
        'Readiness Level',
        report.readiness_level,
      ],
    ],
  });

  y = doc.lastAutoTable.finalY + 22;

  const addListSection = (title, items, color) => {
    if (y > 700) {
      doc.addPage();
      y = 48;
    }
    doc.setTextColor(color[0], color[1], color[2]);
    doc.setFontSize(11.5);
    doc.setFont('helvetica', 'bold');
    doc.text(title, margin, y);
    y += 16;

    doc.setTextColor(30, 41, 59);
    doc.setFontSize(9.5);
    doc.setFont('helvetica', 'normal');
    const safeItems = Array.isArray(items) && items.length > 0 ? items : ['None recorded.'];
    safeItems.forEach((item) => {
      const wrapped = doc.splitTextToSize(`• ${String(item)}`, pageWidth - margin * 2);
      if (y + wrapped.length * 13 > 780) {
        doc.addPage();
        y = 48;
      }
      doc.text(wrapped, margin, y);
      y += wrapped.length * 13 + 3;
    });
    y += 10;
  };

  if (report.summary_text) {
    doc.setTextColor(15, 23, 42);
    doc.setFontSize(11.5);
    doc.setFont('helvetica', 'bold');
    doc.text('Executive Summary', margin, y);
    y += 15;
    doc.setFontSize(9.5);
    doc.setFont('helvetica', 'normal');
    const summaryLines = doc.splitTextToSize(report.summary_text, pageWidth - margin * 2);
    doc.text(summaryLines, margin, y);
    y += summaryLines.length * 13 + 14;
  }

  addListSection('Strong Areas', report.strong_areas, [5, 150, 105]);
  addListSection('Weak Areas', report.weak_areas, [217, 119, 6]);
  addListSection('AI Recommendations', report.ai_recommendations, [37, 99, 235]);

  // Question-wise summary table
  if (y > 620) {
    doc.addPage();
    y = 48;
  }
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('Question-wise Evaluation', margin, y);
  y += 10;

  const tableRows = (questions || []).map((q) => [
    `Q${q.question_number}`,
    q.question_text,
    q.evaluation ? `${Number(q.evaluation.overall_score).toFixed(0)}/100` : 'Unanswered',
    q.evaluation
      ? `${Number(q.evaluation.technical_knowledge_score).toFixed(0)} / ${Number(q.evaluation.answer_relevance_score).toFixed(0)} / ${Number(q.evaluation.clarity_score).toFixed(0)}`
      : '—',
  ]);

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['#', 'Question', 'Overall', 'Tech / Rel / Clarity']],
    body: tableRows,
    styles: { fontSize: 8.5, cellPadding: 6, overflow: 'linebreak' },
    headStyles: { fillColor: [37, 99, 235], textColor: [255, 255, 255] },
    columnStyles: {
      0: { cellWidth: 32 },
      1: { cellWidth: 310 },
      2: { cellWidth: 72 },
      3: { cellWidth: 100 },
    },
  });

  // Detailed Q&A Feedback Pages
  (questions || []).forEach((q) => {
    doc.addPage();
    let py = 46;
    doc.setTextColor(37, 99, 235);
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text(
      `Question ${q.question_number}${q.question_type === 'follow_up' ? ' (Follow-up)' : ''}`,
      margin,
      py
    );
    py += 18;

    doc.setTextColor(15, 23, 42);
    doc.setFontSize(10.5);
    doc.setFont('helvetica', 'bold');
    const qLines = doc.splitTextToSize(q.question_text, pageWidth - margin * 2);
    doc.text(qLines, margin, py);
    py += qLines.length * 14 + 14;

    const addBlock = (label, content, boldLabelColor = [71, 85, 105]) => {
      if (!content) return;
      doc.setTextColor(boldLabelColor[0], boldLabelColor[1], boldLabelColor[2]);
      doc.setFontSize(9.5);
      doc.setFont('helvetica', 'bold');
      doc.text(label, margin, py);
      py += 13;
      doc.setTextColor(30, 41, 59);
      doc.setFontSize(9.2);
      doc.setFont('helvetica', 'normal');
      const lines = doc.splitTextToSize(String(content), pageWidth - margin * 2);
      lines.forEach((line) => {
        if (py > 780) {
          doc.addPage();
          py = 46;
        }
        doc.text(line, margin, py);
        py += 12.5;
      });
      py += 10;
    };

    addBlock('Your Answer', q.answer?.answer_text || 'No answer submitted.');
    if (q.evaluation) {
      addBlock(
        `Scores — Overall: ${Number(q.evaluation.overall_score).toFixed(0)}/100 | Technical: ${Number(q.evaluation.technical_knowledge_score).toFixed(0)} | Relevance: ${Number(q.evaluation.answer_relevance_score).toFixed(0)} | Clarity: ${Number(q.evaluation.clarity_score).toFixed(0)}`,
        q.evaluation.communication_feedback,
        [37, 99, 235]
      );
      addBlock('What You Did Well', (q.evaluation.what_you_did_well || []).map((x) => `• ${x}`).join('\n'), [5, 150, 105]);
      addBlock('What You Missed', (q.evaluation.what_you_missed || []).map((x) => `• ${x}`).join('\n'), [217, 119, 6]);
      addBlock('Sample Improved Answer', q.evaluation.improved_answer, [15, 23, 42]);
    }
  });

  const safeRole = (interview.job_role || 'interview').replace(/[^a-z0-9]+/gi, '-').toLowerCase();
  doc.save(`interviq-report-${safeRole}-${interview.id}.pdf`);
}
