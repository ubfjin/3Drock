import { createClient } from '@supabase/supabase-js';
import * as tus from 'tus-js-client';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim();
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim();
export const demoMode = !supabaseUrl || !supabaseKey;
export const supabase = demoMode ? null : createClient(supabaseUrl, supabaseKey);

export const defaultQuestions = [
  '암석 시료에서 관찰된 특징을 쓰시오.',
  '암석 관찰 결과를 기반으로 이 암석의 종류를 추정하고, 그렇게 생각한 이유를 쓰시오. (화성암, 퇴적암, 변성암)',
  '이 암석이 어떻게 관찰된 특징들을 갖게 되었는지 추론하고, 그렇게 생각한 이유를 쓰시오.',
];

const demoKey = 'rocklab-classroom-demo-v1';
const secondDemoModel = { id: 'sample-02', sample_no: 2, order_index: 2, active: true, asset_url: '/models/sample-02-v2.glb', credit_public: '', private_title: '시료 02 · black_schist_spain' };
const thirdDemoModel = { id: 'sample-03', sample_no: 3, order_index: 3, active: true, asset_url: '/models/sample-03.glb', credit_public: '', private_title: '시료 03 · web_1m_normal-map' };
const fourthDemoModel = { id: 'sample-04', sample_no: 4, order_index: 4, active: true, asset_url: '/models/sample-04.glb', credit_public: '', private_title: '시료 04 · pyo-sample_g_web1M' };
const fifthDemoModel = { id: 'sample-05', sample_no: 5, order_index: 5, active: true, asset_url: '/models/sample-05.glb', credit_public: '', private_title: '시료 05 · amy_g_261023_Web 1000k_261024_0139' };
const sixthDemoModel = { id: 'sample-06', sample_no: 6, order_index: 6, active: true, asset_url: '/models/sample-06.glb', credit_public: '', private_title: '시료 06 · pyo-sampel_b-web' };
const seventhDemoModel = { id: 'sample-07', sample_no: 7, order_index: 7, active: true, asset_url: '/models/sample-07.glb', credit_public: '', private_title: '시료 07 · amy-g_web1m' };
const eighthDemoModel = { id: 'sample-08', sample_no: 8, order_index: 8, active: true, asset_url: '/models/sample-08.glb', credit_public: '', private_title: '시료 08 · amy-s_web1m' };
const ninthDemoModel = { id: 'sample-09', sample_no: 9, order_index: 9, active: true, asset_url: '/models/sample-09.glb', credit_public: '', private_title: '시료 09 · saguache-r_web1m' };
const tenthDemoModel = { id: 'sample-10', sample_no: 10, order_index: 10, active: true, asset_url: '/models/sample-10.glb', credit_public: '', private_title: '시료 10 · amy_l-web1m' };
const extraDemoModels = [thirdDemoModel, fourthDemoModel, fifthDemoModel, sixthDemoModel, seventhDemoModel, eighthDemoModel, ninthDemoModel, tenthDemoModel];
function demoData() {
  try {
    const saved = JSON.parse(localStorage.getItem(demoKey));
    if (saved?.models?.length && saved?.questions?.length === 3) {
      const second = saved.models.find((model) => model.id === secondDemoModel.id);
      if (second && (second.asset_url !== secondDemoModel.asset_url || second.credit_public || second.private_title !== secondDemoModel.private_title || second.original_asset_url)) {
        Object.assign(second, { asset_url: secondDemoModel.asset_url, credit_public: '', private_title: secondDemoModel.private_title, original_asset_url: null });
        localStorage.setItem(demoKey, JSON.stringify(saved));
      }
      if (extraDemoModels.some((model) => !saved.models.some((existing) => existing.id === model.id))) {
        for (const model of extraDemoModels) if (!saved.models.some((existing) => existing.id === model.id)) saved.models.push(model);
        localStorage.setItem(demoKey, JSON.stringify(saved));
      }
      return saved;
    }
  } catch { /* reset invalid local preview */ }
  return {
    models: [
      { id: 'sample-01', sample_no: 1, order_index: 1, active: true, asset_url: '/models/sample-01.glb', credit_public: 'phaneritic · CC BY 4.0', private_title: '예시 시료 01' },
      secondDemoModel,
      thirdDemoModel,
      fourthDemoModel,
      fifthDemoModel,
      sixthDemoModel,
      seventhDemoModel,
      eighthDemoModel,
      ninthDemoModel,
      tenthDemoModel,
    ],
    questions: defaultQuestions.map((prompt, i) => ({ position: i + 1, prompt })),
    responses: {},
    settings: { singleton: true, due_at: null, max_score: 3, grades_released: false },
    grades: {},
  };
}
function writeDemo(data) { localStorage.setItem(demoKey, JSON.stringify(data)); }
const check = ({ data, error }) => { if (error) throw error; return data; };

export async function currentIdentity() {
  if (demoMode) {
    const role = sessionStorage.getItem('rocklab-demo-role');
    return role ? { role, user: { id: role === 'teacher' ? 'demo-teacher' : 'demo-student', email: role === 'teacher' ? '' : 'student@example.com', user_metadata: { full_name: '미리보기 학생' } } } : null;
  }
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return null;
  const teacher = check(await supabase.rpc('is_teacher'));
  if (teacher) return { role: 'teacher', user };
  if (user.is_anonymous) return null;
  return { role: 'student', user };
}

export function previewSignIn(role) {
  sessionStorage.setItem('rocklab-demo-role', role);
  return currentIdentity();
}

export async function googleSignIn() {
  if (demoMode) return previewSignIn('student');
  const { error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.origin } });
  if (error) throw error;
}

export async function teacherSignIn(code) {
  if (demoMode) {
    const previewCode = import.meta.env.VITE_PREVIEW_TEACHER_CODE;
    if (previewCode && code !== previewCode) throw new Error('접근 코드가 올바르지 않습니다.');
    return previewSignIn('teacher');
  }
  await supabase.auth.signOut();
  const { error: anonymousError } = await supabase.auth.signInAnonymously();
  if (anonymousError) throw anonymousError;
  const { data, error } = await supabase.rpc('claim_teacher', { access_code: code });
  if (error || !data) {
    await supabase.auth.signOut();
    throw error || new Error('접근 코드가 올바르지 않습니다.');
  }
  return currentIdentity();
}

export async function signOut() {
  if (demoMode) sessionStorage.removeItem('rocklab-demo-role');
  else check(await supabase.auth.signOut());
}

export async function loadStudentProfile(userId) {
  if (demoMode) return demoData().studentProfile || { id: userId, email: 'student@example.com', display_name: '', student_number: '', department: '' };
  return check(await supabase.from('profiles').select('*').eq('id', userId).maybeSingle());
}

export async function saveStudentProfile(userId, fields) {
  const profile = {
    student_number: fields.student_number.trim(),
    department: fields.department.trim(),
    display_name: fields.display_name.trim(),
  };
  if (demoMode) {
    const saved = demoData();
    saved.studentProfile = { id: userId, email: 'student@example.com', ...profile };
    writeDemo(saved);
    return saved.studentProfile;
  }
  return check(await supabase.from('profiles').update(profile).eq('id', userId).select('*').single());
}

export async function loadClassroom(role, userId) {
  if (demoMode) {
    const saved = demoData();
    const settings = saved.settings || { singleton: true, due_at: null, max_score: 3, grades_released: false };
    return {
      models: [...saved.models].filter((m) => role === 'teacher' || m.active).sort((a, b) => a.order_index - b.order_index),
      questions: [...saved.questions].sort((a, b) => a.position - b.position),
      responses: role === 'student' ? Object.values(saved.responses).filter((r) => r.user_id === userId) : Object.values(saved.responses),
      profiles: role === 'teacher' ? [saved.studentProfile || { id: 'demo-student', email: 'student@example.com', display_name: '미리보기 학생' }] : [],
      settings,
      grades: role === 'teacher' || settings.grades_released ? Object.values(saved.grades || {}).filter((g) => role === 'teacher' || g.user_id === userId) : [],
    };
  }
  const [modelsResult, questionsResult, responsesResult, settingsResult, gradesResult] = await Promise.all([
    supabase.from('models').select('*').order('order_index'),
    supabase.from('questions').select('*').order('position'),
    supabase.from('responses').select('*'),
    supabase.from('class_settings').select('*').single(),
    supabase.from('grades').select('*'),
  ]);
  const models = check(modelsResult), questions = check(questionsResult), responses = check(responsesResult);
  const settings = check(settingsResult), grades = check(gradesResult);
  let profiles = [];
  if (role === 'teacher') {
    const [detailsResult, profilesResult] = await Promise.all([
      supabase.from('model_details').select('*'),
      supabase.from('profiles').select('*').neq('email', ''),
    ]);
    const details = new Map(check(detailsResult).map((row) => [row.model_id, row]));
    models.forEach((model) => Object.assign(model, details.get(model.id) || {}));
    profiles = check(profilesResult);
  }
  return { models, questions, responses, profiles, settings, grades };
}

// The dashboard can show only the first Supabase result page; exports must fetch every student row.
export async function loadReportExportData() {
  if (demoMode) return loadClassroom('teacher');
  const allPages = async (query) => {
    const rows = [];
    const pageSize = 500;
    for (let offset = 0; ; offset += pageSize) {
      const page = check(await query().range(offset, offset + pageSize - 1));
      rows.push(...page);
      if (page.length < pageSize) return rows;
    }
  };
  const [profiles, responses, grades] = await Promise.all([
    allPages(() => supabase.from('profiles').select('*').neq('email', '').order('id')),
    allPages(() => supabase.from('responses').select('*').order('user_id').order('model_id')),
    allPages(() => supabase.from('grades').select('*').order('user_id').order('model_id')),
  ]);
  return { profiles, responses, grades };
}

export function modelUrl(model) {
  if (model.asset_url) return model.asset_url;
  return supabase.storage.from('rock-models').getPublicUrl(model.storage_path).data.publicUrl;
}

export async function loadPublicModels() {
  if (demoMode) return [...demoData().models]
    .filter((model) => model.active)
    .sort((a, b) => a.order_index - b.order_index)
    .map(({ sample_no, asset_url, storage_path, order_index }) => ({ sample_no, asset_url, storage_path, order_index }));
  return check(await supabase.rpc('public_observation_models'));
}

export async function saveOriginalModelUrl(modelId, originalUrl) {
  if (demoMode) {
    const saved = demoData();
    saved.models = saved.models.map((model) => model.id === modelId ? { ...model, original_asset_url: originalUrl || null } : model);
    writeDemo(saved);
    return;
  }
  check(await supabase.from('models').update({ original_asset_url: originalUrl || null }).eq('id', modelId));
}

export async function saveDraft(userId, modelId, answers) {
  const payload = { user_id: userId, model_id: modelId, draft_answers: answers, updated_at: new Date().toISOString() };
  if (demoMode) {
    const saved = demoData();
    if (saved.settings?.due_at && Date.now() >= Date.parse(saved.settings.due_at)) throw new Error('제출 마감 시간이 지났습니다.');
    const key = `${userId}:${modelId}`;
    saved.responses[key] = { ...saved.responses[key], ...payload, submitted_answers: saved.responses[key]?.submitted_answers || null, submitted_at: saved.responses[key]?.submitted_at || null, submission_count: saved.responses[key]?.submission_count || 0 };
    writeDemo(saved);
    return saved.responses[key];
  }
  const existing = check(await supabase.from('responses')
    .update({ draft_answers: answers, updated_at: payload.updated_at })
    .eq('user_id', userId).eq('model_id', modelId).select().maybeSingle());
  if (existing) return existing;
  const inserted = await supabase.from('responses').insert(payload).select().single();
  if (!inserted.error) return inserted.data;
  if (inserted.error.code !== '23505') throw inserted.error;
  return check(await supabase.from('responses')
    .update({ draft_answers: answers, updated_at: payload.updated_at })
    .eq('user_id', userId).eq('model_id', modelId).select().single());
}

export async function submitAll(userId) {
  if (demoMode) {
    const saved = demoData();
    if (saved.settings?.due_at && Date.now() >= Date.parse(saved.settings.due_at)) throw new Error('제출 마감 시간이 지났습니다.');
    const active = saved.models.filter((m) => m.active);
    if (active.some((m) => [1, 2, 3].some((n) => !saved.responses[`${userId}:${m.id}`]?.draft_answers?.[n]?.trim()))) throw new Error('모든 시료의 세 문항을 작성해 주세요.');
    const submittedAt = new Date().toISOString();
    active.forEach((m) => {
      const response = saved.responses[`${userId}:${m.id}`];
      response.submitted_answers = { ...response.draft_answers };
      response.submitted_at = submittedAt;
      response.submission_count += 1;
    });
    writeDemo(saved);
    return submittedAt;
  }
  return check(await supabase.rpc('submit_all_responses'));
}

export async function saveQuestions(questions) {
  if (demoMode) { const saved = demoData(); saved.questions = questions; writeDemo(saved); return; }
  check(await supabase.from('questions').upsert(questions.map(({ position, prompt }) => ({ position, prompt, updated_at: new Date().toISOString() }))));
}

export async function saveClassSettings(settings) {
  if (demoMode) { const saved = demoData(); saved.settings = { ...saved.settings, ...settings }; writeDemo(saved); return; }
  check(await supabase.from('class_settings').update(settings).eq('singleton', true));
}

export async function saveGrade(userId, modelId, score, feedback) {
  if (demoMode) {
    const saved = demoData();
    const key = `${userId}:${modelId}`;
    saved.grades ||= {};
    saved.grades[key] = { user_id: userId, model_id: modelId, score, feedback, graded_at: new Date().toISOString() };
    writeDemo(saved);
    return;
  }
  check(await supabase.rpc('save_grade', { student_id: userId, sample_id: modelId, points: score, note: feedback }));
}

export async function saveModelOrder(models) {
  if (demoMode) { const saved = demoData(); saved.models = models; writeDemo(saved); return; }
  for (const model of models) check(await supabase.from('models').update({ order_index: model.order_index, active: model.active }).eq('id', model.id));
}

async function sanitizeGlb(file) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const view = new DataView(bytes.buffer);
  if (String.fromCharCode(...bytes.slice(0, 4)) !== 'glTF' || view.getUint32(4, true) !== 2) throw new Error('GLB 2.0 파일만 등록할 수 있습니다.');
  const jsonLength = view.getUint32(12, true);
  const json = JSON.parse(new TextDecoder().decode(bytes.subarray(20, 20 + jsonLength)));
  const strip = (value) => {
    if (!value || typeof value !== 'object') return;
    for (const [key, child] of Object.entries(value)) {
      if (key === 'name' || key === 'extras') delete value[key];
      else strip(child);
    }
  };
  strip(json);
  const encoded = new TextEncoder().encode(JSON.stringify(json));
  const padded = Math.ceil(encoded.length / 4) * 4;
  const tail = bytes.subarray(20 + jsonLength);
  const output = new Uint8Array(20 + padded + tail.length);
  const header = new DataView(output.buffer);
  output.set([103, 108, 84, 70]);
  header.setUint32(4, 2, true);
  header.setUint32(8, output.length, true);
  header.setUint32(12, padded, true);
  header.setUint32(16, 0x4e4f534a, true);
  output.set(encoded, 20);
  output.fill(32, 20 + encoded.length, 20 + padded);
  output.set(tail, 20 + padded);
  return new Blob([output], { type: 'model/gltf-binary' });
}

export async function addModel({ file, title, credit, sourceUrl, onProgress }) {
  if (demoMode) throw new Error('모델 업로드는 데이터베이스 연결 후 사용할 수 있습니다.');
  const cleanFile = await sanitizeGlb(file);
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new Error('교사 로그인이 필요합니다.');
  const path = `${crypto.randomUUID()}.glb`;
  const endpoint = `${supabaseUrl}/storage/v1/upload/resumable`;
  await new Promise((resolve, reject) => {
    const upload = new tus.Upload(cleanFile, {
      endpoint,
      headers: { authorization: `Bearer ${session.access_token}`, apikey: supabaseKey },
      metadata: { bucketName: 'rock-models', objectName: path, contentType: 'model/gltf-binary', cacheControl: '3600' },
      chunkSize: 6 * 1024 * 1024,
      retryDelays: [0, 1000, 3000, 5000],
      onError: reject,
      onProgress: (uploaded, total) => onProgress?.(Math.round(uploaded / total * 100)),
      onSuccess: resolve,
    });
    upload.start();
  });
  const { data: previous } = await supabase.from('models').select('sample_no,order_index').order('sample_no', { ascending: false }).limit(1);
  const nextNo = (previous?.[0]?.sample_no || 0) + 1;
  const model = check(await supabase.from('models').insert({ sample_no: nextNo, order_index: nextNo, active: true, storage_path: path, credit_public: credit || '' }).select().single());
  check(await supabase.from('model_details').insert({ model_id: model.id, private_title: title, source_url: sourceUrl || null }));
  return model;
}
