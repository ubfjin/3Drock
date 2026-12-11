const koreanTime = (value) => value ? new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false,
}).format(new Date(value)) : '';

export function buildReportTables({ models, profiles, responses, grades, settings }) {
  const active = models.filter((model) => model.active);
  const students = [...profiles].sort((a, b) =>
    String(a.student_number || '').localeCompare(String(b.student_number || ''), 'ko-KR', { numeric: true }) ||
    String(a.display_name || '').localeCompare(String(b.display_name || ''), 'ko-KR'));
  const responseMap = new Map(responses.map((row) => [`${row.user_id}:${row.model_id}`, row]));
  const gradeMap = new Map(grades.map((row) => [`${row.user_id}:${row.model_id}`, row]));
  const answers = [[
    '학번', '학과', '이름',
    ...active.flatMap((_, index) => [1, 2, 3].map((question) =>
      `시료 ${String(index + 1).padStart(2, '0')} · 문항 ${question}`)),
  ]];
  const status = [[
    '학번', '학과', '이름', '이메일', '시료 번호', '교사용 시료 이름',
    '제출 상태', '지각 여부', '제출 시각 (한국시간)', '제출 횟수',
    '시료 점수', '시료 만점', '학생 총점', '전체 만점', '교사 피드백',
  ]];

  for (const student of students) {
    const identity = [student.student_number || '', student.department || '', student.display_name || ''];
    const graded = active.map((model) => gradeMap.get(`${student.id}:${model.id}`));
    const totalScore = graded.reduce((sum, grade) => sum + (grade ? Number(grade.score) : 0), 0);
    const answerRow = [...identity];

    for (const [index, model] of active.entries()) {
      const key = `${student.id}:${model.id}`;
      const response = responseMap.get(key);
      const grade = gradeMap.get(key);
      const submitted = Boolean(response?.submitted_at);
      const late = submitted && settings?.due_at && Date.parse(response.submitted_at) >= Date.parse(settings.due_at);
      for (const question of [1, 2, 3]) {
        answerRow.push(submitted ? response.submitted_answers?.[question] || '' : '');
      }
      status.push([
        ...identity, student.email || '', String(index + 1).padStart(2, '0'), model.private_title || '',
        submitted ? '제출' : '미제출', late ? '지각' : '', koreanTime(response?.submitted_at),
        submitted ? response.submission_count || 0 : '', grade?.score ?? '', settings?.max_score ?? '',
        graded.some(Boolean) ? totalScore : '', active.length * Number(settings?.max_score || 0),
        grade?.feedback || '',
      ]);
    }
    answers.push(answerRow);
  }
  return { answers, status };
}

export function createReportWorkbook(ExcelJS, data) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'RockLab';
  const tables = buildReportTables(data);
  const definitions = [
    { name: '학생 답변', rows: tables.answers },
    { name: '제출·채점 현황', rows: tables.status },
  ];

  for (const { name, rows } of definitions) {
    const sheet = workbook.addWorksheet(name, {
      views: [{ state: 'frozen', xSplit: 3, ySplit: 1 }],
      properties: { tabColor: { argb: name === '학생 답변' ? 'FFA6502B' : 'FF786C5F' } },
    });
    rows.forEach((row) => sheet.addRow(row));
    sheet.columns.forEach((column, index) => {
      column.width = name === '학생 답변'
        ? [16, 24, 18][index] || 42
        : [16, 24, 18, 30, 13, 34, 14, 12, 23, 13, 13, 13, 13, 13, 42][index];
    });
    sheet.getRow(1).height = 36;
    sheet.getRow(1).eachCell((cell) => {
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFA6502B' } };
      cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
      cell.alignment = { vertical: 'middle', wrapText: true };
    });
    for (let rowNumber = 2; rowNumber <= sheet.rowCount; rowNumber++) {
      const row = sheet.getRow(rowNumber);
      row.height = name === '학생 답변' ? 72 : 32;
      row.eachCell({ includeEmpty: true }, (cell) => {
        cell.alignment = { vertical: 'top', wrapText: true };
        if (rowNumber % 2 === 0) cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8F4EF' } };
      });
      row.getCell(1).numFmt = '@';
    }
    sheet.autoFilter = { from: 'A1', to: sheet.getRow(1).getCell(rows[0].length).address };
  }
  return workbook;
}

export async function downloadReportWorkbook(data) {
  const { default: ExcelJS } = await import('exceljs');
  const workbook = createReportWorkbook(ExcelJS, data);
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const date = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  link.href = url;
  link.download = `rocklab-reports-${date}.xlsx`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
