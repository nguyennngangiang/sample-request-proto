/**
 * lib/api — Lớp API async cho toàn bộ dữ liệu ảo (barrel).
 *
 * Mọi component/hook lấy dữ liệu qua các hàm ở đây (đều trả Promise, giống gọi API thật).
 * Chế độ MOCK đọc/ghi "database ảo" trong localStorage (lib/db), seed từ lib/mock.
 * Đổi mock <-> API thật ở lib/api/client.ts.
 */
export { getRequests, getRequestById, createRequest, updateRequest, deleteRequest } from './requests';
export { getFormOptions, saveFormOptions } from './options';
export { getPeoplePools } from './people';
export { getWorkProgress, saveWorkProgress, resetWorkProgress } from './workProgress';

export type { FormOptions, PeoplePools, Brand, SampleRoom } from '../domain/types';
