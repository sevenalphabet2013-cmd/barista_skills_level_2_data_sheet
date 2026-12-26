import type {
  InstructorDashboardResponse,
  InstructorStatusResponse,
  PublicTraineeWorkbook,
  SheetId,
  SheetPayloadMap,
  TraineeRecord,
} from '../types/barista';

async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null,
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const res = await fetch(path, {
    ...options,
    headers,
  });
  if (!res.headers.get('content-type')?.includes('application/json')) {
    throw new Error('سرویس کاربرگ‌ها در دسترس نیست. لطفاً با مدرس تماس بگیرید.');
  }
  const data = await res.json();
  if (!res.ok) {
    throw new Error(
      typeof data?.error === 'string'
        ? data.error
        : 'خطا در ارتباط با سرور. لطفاً دوباره تلاش کنید.',
    );
  }
  return data as T;
}

export const api = {
  getInstructorStatus: () => apiRequest<InstructorStatusResponse>('/api/instructor/status'),

  requestTraineeAccess: (body: { fullName: string; email: string; groupName?: string }) =>
    apiRequest<{ ok: boolean; status: string }>('/api/requests', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  verifyTraineeCode: (email: string, code: string) =>
    apiRequest<{ token: string; workbook: PublicTraineeWorkbook }>('/api/trainee/verify', {
      method: 'POST',
      body: JSON.stringify({ email, code }),
    }),

  getTraineeWorkbook: (token: string) =>
    apiRequest<{ workbook: PublicTraineeWorkbook }>('/api/trainee/workbook', {}, token),

  saveTraineeDraft: <K extends SheetId>(
    token: string,
    sheetId: K,
    data: SheetPayloadMap[K],
  ) =>
    apiRequest<{ workbook: PublicTraineeWorkbook }>(
      `/api/trainee/draft/${sheetId}`,
      {
        method: 'PUT',
        body: JSON.stringify({ data }),
      },
      token,
    ),

  submitTraineeSheet: <K extends SheetId>(
    token: string,
    sheetId: K,
    data: SheetPayloadMap[K],
  ) =>
    apiRequest<{ workbook: PublicTraineeWorkbook }>(
      `/api/trainee/submit/${sheetId}`,
      {
        method: 'POST',
        body: JSON.stringify({ data }),
      },
      token,
    ),

  claimInstructorPasscode: (passcode: string, setupKey: string) =>
    apiRequest<{ token: string; dashboard: InstructorDashboardResponse }>(
      '/api/instructor/claim',
      {
        method: 'POST',
        body: JSON.stringify({ passcode, setupKey }),
      },
    ),

  loginInstructor: (passcode: string) =>
    apiRequest<{ token: string; dashboard: InstructorDashboardResponse }>(
      '/api/instructor/login',
      {
        method: 'POST',
        body: JSON.stringify({ passcode }),
      },
    ),

  getInstructorDashboard: (token: string) =>
    apiRequest<InstructorDashboardResponse>('/api/instructor/dashboard', {}, token),

  approveTrainee: (token: string, traineeId: string) =>
    apiRequest<{ trainee: TraineeRecord; dashboard: InstructorDashboardResponse }>(
      `/api/instructor/requests/${encodeURIComponent(traineeId)}/approve`,
      { method: 'POST', body: '{}' },
      token,
    ),

  rejectTrainee: (token: string, traineeId: string) =>
    apiRequest<{ trainee: TraineeRecord; dashboard: InstructorDashboardResponse }>(
      `/api/instructor/requests/${encodeURIComponent(traineeId)}/reject`,
      { method: 'POST', body: '{}' },
      token,
    ),

  saveInstructorNote: (token: string, traineeId: string, sheetId: SheetId, note: string) =>
    apiRequest<{ trainee: TraineeRecord; dashboard: InstructorDashboardResponse }>(
      `/api/instructor/trainees/${encodeURIComponent(traineeId)}/note/${sheetId}`,
      {
        method: 'PUT',
        body: JSON.stringify({ note }),
      },
      token,
    ),

  updateAcademyName: (token: string, academyName: string) =>
    apiRequest<{ academyName: string; dashboard: InstructorDashboardResponse }>(
      '/api/instructor/settings',
      {
        method: 'PUT',
        body: JSON.stringify({ academyName }),
      },
      token,
    ),
};
