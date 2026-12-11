const columns = [
  '학번', '학과', '이름', '이메일', '시료 번호', '교사용 시료 이름',
  '제출 상태', '지각 여부', '제출 시각 (한국시간)', '제출 횟수',
  '문항 1 답변', '문항 2 답변', '문항 3 답변',
  '시료 점수', '시료 만점', '학생 총점', '전체 만점', '교사 피드백',
];

const csvCell = (value) => {
  let text = String(value ?? '');
  // Spreadsheet programs can run formulas in imported cells. Treat student text as text.
  if (/^[\s\uFEFF]*[=+\-@]/u.test(text)) text = `'${text}`;
  return `"${text.replaceAll('"', '""')}"`;
};

const koreanTime = (value) => value ? new Date(value).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul' }) : '';

export function buildReportCsv({ models, profiles, responses, grades, settings }) {
  const active = models.filter((model) => model.active);
  const responseMap = new Map(responses.map((row) => [`${row.user_id}:${row.model_id}`, row]));
  const gradeMap = new Map(grades.map((row) => [`${row.user_id}:${row.model_id}`, row]));
  const rows = [columns];
  for (const student of profiles) {
    const studentGrades = active.map((model) => gradeMap.get(`${student.id}:${model.id}`));
    const totalScore = studentGrades.filter(Boolean).reduce((sum, grade) => sum + Number(grade.score), 0);
    for (const [index, model] of active.entries()) {
      const key = `${student.id}:${model.id}`;
      const response = responseMap.get(key);
      const grade = gradeMap.get(key);
      const submitted = Boolean(response?.submitted_at);
      const late = submitted && settings?.due_at && Date.parse(response.submitted_at) >= Date.parse(settings.due_at);
      rows.push([
        student.student_number, student.department, student.display_name, student.email,
        String(index + 1).padStart(2, '0'), model.private_title,
        submitted ? '제출' : '미제출', late ? '지각' : '',
        koreanTime(response?.submitted_at), submitted ? response.submission_count : '',
        submitted ? response.submitted_answers?.[1] : '',
        submitted ? response.submitted_answers?.[2] : '',
        submitted ? response.submitted_answers?.[3] : '',
        grade?.score ?? '', settings?.max_score ?? '',
        studentGrades.some(Boolean) ? totalScore : '',
        active.length * Number(settings?.max_score || 0), grade?.feedback ?? '',
      ]);
    }
  }
  return `\uFEFF${rows.map((row) => row.map(csvCell).join(',')).join('\r\n')}\r\n`;
}

export function downloadReportCsv(data) {
  const csv = buildReportCsv(data);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const date = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  link.href = url;
  link.download = `rocklab-reports-${date}.csv`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
