'use client';

import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import dayjs from 'dayjs';
import {
  Card, Tabs, Timeline, Table, Tag, Descriptions, Select, Button, Upload, Popconfirm, Space, Modal, DatePicker, InputNumber, TimePicker,
} from 'antd';
import { EditOutlined, DeleteOutlined, ArrowLeftOutlined, DownloadOutlined, InboxOutlined, UserAddOutlined, PaperClipOutlined, CopyOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import Layout from '@/components/Layout';
import RichTextEditor from '@/components/RichTextEditor';
import RichTextView from '@/components/RichTextView';
import { textSearch, valueFilter, distinct, sortText, sortNumber, sortDate } from '@/components/tableFilters';
import { computeStatus, formatShort, formatFull, getStatusColor, materialsReceived, STATUS_ORDER, parseCost, totalCost } from '@/lib/domain/utils';
import { DetailedRequest, ActivityEvent, SampleRequest, SampleManagerInput, Priority, Difficulty, ColorMatrixItem, RequestStatus } from '@/lib/domain/types';
import { computeSampleCalc } from '@/lib/domain/sampleCalc';
import { useSession } from '@/lib/hooks/useSession';
import { useRequest } from '@/lib/hooks/useRequests';
import { updateRequest as saveRequest, deleteRequest, getPeoplePools, type PeoplePools } from '@/lib/api';
import { fileDownloadUrl } from '@/lib/domain/files';
import { can, ownsRequest, canSeeInternalRemark } from '@/lib/domain/permissions';
import type { Dept } from '@/lib/domain/session';
import { useI18n } from '@/lib/i18n/context';

type DeptStatus = 'Not assigned' | 'Assigned' | 'Done';
const deptStatusColor: Record<DeptStatus, string> = { 'Not assigned': 'default', 'Assigned': 'blue', 'Done': 'green' };
const deriveStatus = (pic: string | undefined, files: string[]): DeptStatus =>
  !pic ? 'Not assigned' : (files.length > 0 ? 'Done' : 'Assigned');

// Ghi chú giờ là HTML (TipTap), nhưng dữ liệu seed/record cũ có thể là text thuần.
const asHtml = (s?: string) => (!s ? '' : /<[a-z][\s\S]*>/i.test(s) ? s : `<p>${s}</p>`);

const addDays = (iso: string, n: number): string => {
  const d = new Date(iso + 'T00:00:00');
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
};

type Translate = (path: string, params?: Record<string, string | number>) => string;

const enrichRequest = (basicReq: SampleRequest, t: Translate): DetailedRequest => {
  const b = basicReq as any;
  const mainCategory = b.mainCategory || 'Top';
  const subCategory = b.subCategory || 'T-shirt';
  const requestDate = basicReq.internalDate || '2026-07-01';

  const activityLog: ActivityEvent[] = [];
  activityLog.push({ date: requestDate, title: t('detail.actCreated'), detail: t('detail.actCreatedDetail', { who: basicReq.inCharge, brand: basicReq.brand, style: basicReq.styleNo }), type: 'created' });
  if (basicReq.patternAssigned) {
    activityLog.push({ date: requestDate, title: t('detail.actPatternAssigned'), detail: t('detail.actPatternAssignedDetail'), type: 'pattern' });
    if (basicReq.patternUploaded) activityLog.push({ date: addDays(requestDate, 4), title: t('detail.actPatternUploaded'), detail: t('detail.actPatternUploadedDetail'), type: 'pattern' });
  }
  if (basicReq.smvRequested) {
    activityLog.push({ date: requestDate, title: t('detail.actSmvRequested'), detail: t('detail.actSmvRequestedDetail'), type: 'smv' });
    if (basicReq.smvUploaded) activityLog.push({ date: addDays(requestDate, 3), title: t('detail.actSmvUploaded'), detail: t('detail.actSmvUploadedDetail'), type: 'smv' });
  }
  const colorMatrix = b.colorMatrix || [{ color: 'White', size: 'M', qty: 1 }];

  return {
    ...(basicReq as any),
    mainCategory, subCategory,
    patternType: 'Reference Pattern',
    patternMaker: basicReq.patternPic || t('detail.unassignedMaker'),
    patternRemark: basicReq.patternRemark,
    // `remark` là tên trường cũ của ghi chú MER — vẫn đọc cho record tạo trước đây.
    merRemark: basicReq.merRemark ?? b.remark ?? '',
    smvMaker: basicReq.smvPic || t('detail.unassignedMaker'),
    colorMatrix,
    // Mới nhất lên đầu. Sort tăng dần rồi reverse (thay vì sort giảm dần) để các mốc
    // CÙNG ngày cũng đảo thứ tự — vd 'Request created' luôn nằm dưới các mốc sau nó.
    activityLog: activityLog.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()).reverse(),
  };
};

const dotColors: Record<string, string> = { created: '#6b7680', fabric: '#c98a2e', pattern: '#7d5ba6', smv: '#3f6fb0', sample: '#1f8f63' };

interface AssignModalState { idx: number; color: string; size: string; makers: string[]; assigned?: string; start?: string; due?: string; }

// Một dòng của bảng giao việc: color/size/qty + assignment đã gộp sẵn.
// `_k` là chỉ số gốc trong sampleAssignments (giữ đúng khi bảng được sort/filter).
type AssignRow = ColorMatrixItem & { _k: number; makers: string[]; assigned?: string; start?: string; due?: string };
type MatrixRow = ColorMatrixItem & { _k: number };
type FileRow = { name: string; _k: number };
type CalcRow = { key: string; label: string; value: string };

// ---- Priority / Difficulty ----
// Hai thang đo cùng hình dạng (3 mức, xanh→vàng→đỏ) nên dùng chung một switch + tag;
// `dict` là namespace i18n để tra nhãn của từng mức.
type LevelScale<T extends string> = { order: T[]; color: Record<T, string>; dict: string };

const LEVEL_COLORS = { low: '#1f8f63', mid: '#c98a2e', high: '#b3372b' };

const PRIORITY_SCALE: LevelScale<Priority> = {
  order: ['Low', 'Medium', 'High'],
  color: { Low: LEVEL_COLORS.low, Medium: LEVEL_COLORS.mid, High: LEVEL_COLORS.high },
  dict: 'priority',
};

const DIFFICULTY_SCALE: LevelScale<Difficulty> = {
  order: ['Easy', 'Medium', 'Hard'],
  color: { Easy: LEVEL_COLORS.low, Medium: LEVEL_COLORS.mid, Hard: LEVEL_COLORS.high },
  dict: 'difficulty',
};

function LevelSwitch<T extends string>({ scale, value, onChange, disabled }: {
  scale: LevelScale<T>; value?: T; onChange?: (v?: T) => void; disabled?: boolean;
}) {
  const { t } = useI18n();
  return (
    <div className="inline-flex rounded-lg border border-gray-200 overflow-hidden">
      {scale.order.map((p, i) => {
        const active = value === p;
        return (
          <button
            key={p}
            type="button"
            disabled={disabled}
            onClick={() => onChange?.(active ? undefined : p)}
            className="px-4 py-1.5 text-sm font-semibold transition-colors"
            style={{
              background: active ? scale.color[p] : '#fff',
              color: active ? '#fff' : '#9aa4ac',
              borderLeft: i > 0 ? '1px solid #e5e7eb' : undefined,
              cursor: disabled ? 'default' : 'pointer',
            }}
          >
            {t(`${scale.dict}.${p}`)}
          </button>
        );
      })}
    </div>
  );
}

function LevelTag<T extends string>({ scale, value, prefix }: { scale: LevelScale<T>; value?: T; prefix?: string }) {
  const { t } = useI18n();
  if (!value) return <span className="text-gray-400">—</span>;
  return (
    <Tag style={{ background: scale.color[value], color: '#fff', border: 'none', borderRadius: 12, padding: '1px 12px', fontWeight: 600 }}>
      {prefix ? `${prefix}: ` : ''}{t(`${scale.dict}.${value}`)}
    </Tag>
  );
}

// Ô nhập trong form Manager Input: label nhỏ phía trên, control full-width.
function MField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-xs font-medium text-gray-500">{label}</span>
      <div>{children}</div>
    </div>
  );
}

export default function RequestDetail() {
  const params = useParams();
  const router = useRouter();
  const { t } = useI18n();
  const requestId = params.id as string;

  const { session, loaded: sessionLoaded } = useSession();
  const { request: basicReq, loaded } = useRequest(requestId);

  const [patternPicDraft, setPatternPicDraft] = useState<string | undefined>(undefined);
  const [smvPicDraft, setSmvPicDraft] = useState<string | undefined>(undefined);
  const [patternFilesDraft, setPatternFilesDraft] = useState<string[]>([]);
  const [smvFilesDraft, setSmvFilesDraft] = useState<string[]>([]);
  const [patternFinishDraft, setPatternFinishDraft] = useState<string | undefined>(undefined);
  const [smvFinishDraft, setSmvFinishDraft] = useState<string | undefined>(undefined);
  const [patternPriorityDraft, setPatternPriorityDraft] = useState<Priority | undefined>(undefined);
  const [smvPriorityDraft, setSmvPriorityDraft] = useState<Priority | undefined>(undefined);
  const [patternDifficultyDraft, setPatternDifficultyDraft] = useState<Difficulty | undefined>(undefined);
  const [smvDifficultyDraft, setSmvDifficultyDraft] = useState<Difficulty | undefined>(undefined);
  const [patternRemarkDraft, setPatternRemarkDraft] = useState('');
  const [smvRemarkDraft, setSmvRemarkDraft] = useState('');
  const [sampleRemarkDraft, setSampleRemarkDraft] = useState('');
  const [patternInternalDraft, setPatternInternalDraft] = useState('');
  const [smvInternalDraft, setSmvInternalDraft] = useState('');
  const [sampleInternalDraft, setSampleInternalDraft] = useState('');
  const [assign, setAssign] = useState<AssignModalState | null>(null);
  const [pools, setPools] = useState<PeoplePools | null>(null);
  const [sampleInputDraft, setSampleInputDraft] = useState<SampleManagerInput>({});

  useEffect(() => { getPeoplePools().then(setPools); }, []);

  useEffect(() => {
    if (basicReq) {
      setPatternPicDraft(basicReq.patternPic || undefined);
      setSmvPicDraft(basicReq.smvPic || undefined);
      setPatternFinishDraft(basicReq.patternFinishDate || undefined);
      setSmvFinishDraft(basicReq.smvFinishDate || undefined);
      setPatternFilesDraft([]);
      setSmvFilesDraft([]);
      setPatternPriorityDraft(basicReq.patternPriority);
      setSmvPriorityDraft(basicReq.smvPriority);
      setPatternDifficultyDraft(basicReq.patternDifficulty);
      setSmvDifficultyDraft(basicReq.smvDifficulty);
      setPatternRemarkDraft(basicReq.patternRemark ?? '');
      setSmvRemarkDraft(basicReq.smvRemark ?? '');
      setSampleRemarkDraft(basicReq.sampleRemark ?? '');
      setPatternInternalDraft(basicReq.patternInternalRemark ?? '');
      setSmvInternalDraft(basicReq.smvInternalRemark ?? '');
      setSampleInternalDraft(basicReq.sampleInternalRemark ?? '');
      setSampleInputDraft(basicReq.sampleManagerInput ?? {});
    }
  }, [basicReq?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!loaded || !sessionLoaded) {
    return <Layout title={t('detail.requestDetails')} subtitle={t('common.subtitle')}><div className="p-6" /></Layout>;
  }

  if (!basicReq || !session) {
    return (
      <Layout title={t('detail.requestNotFound')} subtitle={t('common.subtitle')}>
        <div className="px-6 pt-4 pb-6">
          <p className="text-gray-600 mb-4">{t('detail.notFoundMsg')}</p>
          <Button type="primary" onClick={() => router.push('/')}>{t('detail.goBack')}</Button>
        </div>
      </Layout>
    );
  }

  const role = session.role;
  const owns = ownsRequest(session, basicReq); // chỉ chủ sở hữu mới được SỬA
  const request = enrichRequest(basicReq, t);
  const status = computeStatus(basicReq);
  const statusColor = getStatusColor(status);
  const backHref = '/';

  const hasPattern = basicReq.patternAssigned === true;
  const hasSMV = basicReq.smvRequested === true;
  const hasSample = (request.colorMatrix && request.colorMatrix.length > 0) || basicReq.requestScope?.includes('Sample');

  const update = (patch: Partial<SampleRequest>) => saveRequest({ ...basicReq, ...patch });

  const patternPeople = [...(pools?.patternManagers ?? []), ...(pools?.patternStaff ?? [])];
  const smvPeople = [...(pools?.smvManagers ?? []), ...(pools?.smvStaff ?? [])];
  const samplePeople = [...(pools?.sampleManagers ?? []), ...(pools?.sampleStaff ?? [])];

  const patternSaved = basicReq.patternFiles && basicReq.patternFiles.length > 0
    ? basicReq.patternFiles
    : basicReq.patternUploaded ? [`Pattern_${request.styleNo}.dxf`, `Grading_${request.styleNo}.pdf`] : [];
  const smvSaved = basicReq.smvFiles && basicReq.smvFiles.length > 0
    ? basicReq.smvFiles
    : basicReq.smvUploaded ? [`SMV_${request.styleNo}.xlsx`] : [];

  const patternStatus = deriveStatus(basicReq.patternPic, patternSaved);
  const smvStatus = deriveStatus(basicReq.smvPic, smvSaved);

  const savePattern = () => {
    const files = [...patternSaved, ...patternFilesDraft];
    update({ patternPic: patternPicDraft, patternFinishDate: patternFinishDraft, patternFiles: files, patternUploaded: files.length > 0, patternPriority: patternPriorityDraft, patternDifficulty: patternDifficultyDraft, patternRemark: patternRemarkDraft, patternInternalRemark: patternInternalDraft });
    setPatternFilesDraft([]);
  };
  const saveSmv = () => {
    const files = [...smvSaved, ...smvFilesDraft];
    update({ smvPic: smvPicDraft, smvFinishDate: smvFinishDraft, smvFiles: files, smvUploaded: files.length > 0, smvPriority: smvPriorityDraft, smvDifficulty: smvDifficultyDraft, smvRemark: smvRemarkDraft, smvInternalRemark: smvInternalDraft });
    setSmvFilesDraft([]);
  };

  // Duplicate: mở màn tạo mới với thông tin điền sẵn từ request này. Người dùng có thể
  // sửa trước khi bấm Submit để thực sự tạo request mới. Các trường tiến độ theo phòng ban
  // (assignee, files, finish date, sample assignment) không được form prefill nên bản mới bắt đầu sạch.
  const handleDuplicate = () => {
    router.push(`/new-request?from=${requestId}`);
  };

  // ---- Progress dots (no connecting lines; only in-scope stages) ----
  // Stage nào nằm TRƯỚC stage hiện tại thì coi là đã qua — cùng một nguồn với cột
  // Status và bộ lọc (STATUS_ORDER + computeStatus), nên hai chỗ không bao giờ lệch nhau.
  const stageIdx = STATUS_ORDER.indexOf(status);
  // Stage "Waiting …" tô đầy khi đã đi QUA nó; các mốc (Ready to Sew / In Sewing / Done)
  // tô đầy ngay khi request đang ở đó.
  const MILESTONES: RequestStatus[] = ['Ready to Sew', 'In Sewing', 'Sewing Done', 'Completed'];
  const reached = (label: RequestStatus) => {
    const i = STATUS_ORDER.indexOf(label);
    return i < stageIdx || (i === stageIdx && MILESTONES.includes(label));
  };

  type Step = { label: RequestStatus; show: boolean; done: boolean };
  const allSteps: Step[] = [
    { label: 'Waiting Fabric/Trim', show: true, done: materialsReceived(basicReq) },
    { label: 'Waiting Pattern', show: hasPattern, done: !!basicReq.patternUploaded },
    { label: 'Ready to Sew', show: !!hasSample, done: false },
    { label: 'In Sewing', show: !!hasSample, done: false },
    { label: 'Sewing Done', show: !!hasSample, done: false },
    { label: 'Waiting SMV', show: hasSMV, done: !!basicReq.smvUploaded },
    { label: 'Completed', show: true, done: false },
  ];
  // Stage đã đi qua thì luôn tính là xong, kể cả khi điều kiện riêng của nó chưa thoả
  // (request đã In Sewing thì Waiting Fabric/Trim đương nhiên đã qua).
  // NGOẠI LỆ — Waiting Fabric/Trim, Waiting SMV, Waiting Pattern: chỉ tô đầy khi mốc THẬT
  // đã xảy ra (xác nhận nhận hàng / smvUploaded / patternUploaded), KHÔNG tô theo tiến trình
  // chung. Status có thể vượt qua các khâu này (vd manager nhập ngày may nên nhảy sang
  // In Sewing) dù mốc chưa thực sự xảy ra, nên vòng tròn phải phản ánh sự thật.
  const DEPT_GATED: RequestStatus[] = ['Waiting Fabric/Trim', 'Waiting SMV', 'Waiting Pattern'];
  const steps: Step[] = allSteps
    .filter((s) => s.show)
    .map((s) => ({ ...s, done: DEPT_GATED.includes(s.label) ? s.done : (s.done || reached(s.label)) }));

  const ProgressDots = (
    <div className="flex flex-wrap items-start justify-center gap-x-12 gap-y-4 pt-2">
      {steps.map((s) => (
        <div key={s.label} className="flex flex-col items-center gap-2" style={{ minWidth: 80 }}>
          <span
            style={{
              width: 16, height: 16, borderRadius: '50%',
              background: s.done ? '#1f8f63' : '#fff',
              border: s.done ? 'none' : '2px solid #cbd5d9',
              display: 'inline-block',
            }}
          />
          <span className="text-xs text-center" style={{ color: s.done ? '#1a6b4b' : '#6b7680' }}>{t('steps.' + s.label)}</span>
        </div>
      ))}
    </div>
  );

  // ---- Files block (staged; committed by the Save button) ----
  const filesBlock = (saved: string[], draft: string[], setDraft: (f: string[]) => void, canUpload: boolean) => (
    <div className="space-y-2">
      {canUpload && (
        <Upload.Dragger multiple showUploadList={false} beforeUpload={(f) => { setDraft([...draft, f.name]); return false; }}>
          <p className="ant-upload-drag-icon"><InboxOutlined /></p>
          <p className="ant-upload-text">{t('detail.uploadText')}</p>
          <p className="ant-upload-hint">{t('detail.uploadHint')}</p>
        </Upload.Dragger>
      )}
      <div className="space-y-1.5 pt-1">
        {saved.length === 0 && draft.length === 0 && <p className="text-sm text-gray-400">{t('detail.noFile')}</p>}
        {saved.map((f, i) => (
          <div key={`s${i}`} className="flex items-center justify-between">
            <span className="text-sm text-gray-700 flex items-center gap-2"><PaperClipOutlined className="text-gray-400" />{f}</span>
            <Button type="link" size="small" icon={<DownloadOutlined />} href={fileDownloadUrl(f)} target="_blank" download>{t('common.download')}</Button>
          </div>
        ))}
        {draft.map((f, i) => (
          <div key={`d${i}`} className="flex items-center justify-between">
            <span className="text-sm text-gray-500 flex items-center gap-2"><PaperClipOutlined className="text-gray-400" />{f}</span>
            <Tag color="gold">{t('detail.unsaved')}</Tag>
          </div>
        ))}
      </div>
    </div>
  );

  // ---- Basic tab ----
  // Tiền hiển thị dạng "VND 48,600,000" — cả 3 hạng mục dùng chung requestCurrency.
  // Luôn format lại từ số (không in nguyên chuỗi MER gõ) để 3 dòng và dòng Tổng khớp nhau.
  const money = (v?: string) => {
    const n = parseCost(v);
    return n > 0 ? `${request.requestCurrency || ''} ${n.toLocaleString()}`.trim() : t('common.notSpecified');
  };
  const costSum = totalCost(request);

  // Trạng thái nhận hàng cạnh mỗi ETA — chỉ đọc, mọi role đều thấy.
  // Xác nhận thật thì làm ở tab Sample (chỉ Sample Manager).
  function receiptTag(receivedDate?: string) {
    return receivedDate
      ? <Tag color="green">{t('detail.receivedOn', { date: formatFull(receivedDate) })}</Tag>
      : <Tag>{t('detail.notReceived')}</Tag>;
  }

  const basicTab = (
    <div className="space-y-4">
      <Descriptions size="small" column={2}
        items={[
          { key: 'room', label: t('detail.sampleRoom'), children: request.sampleRoom },
          { key: 'ic', label: t('detail.inCharge'), children: request.inCharge },
          { key: 'season', label: t('detail.season'), children: request.season },
          { key: 'style', label: t('detail.styleNo'), children: request.styleNo },
          { key: 'brand', label: t('detail.brand'), children: request.brand },
          { key: 'printCost', label: t('detail.printCost'), children: money(request.printCost) },
          { key: 'fabricTrimCost', label: t('detail.fabricTrimCost'), children: money(request.fabricTrimCost) },
          // Chi phí may mẫu chỉ có ở request subcon — không có giá trị thì ẩn hẳn dòng.
          ...(parseCost(request.samplingCost) > 0
            ? [{ key: 'samplingCost', label: t('detail.samplingCost'), children: money(request.samplingCost) }]
            : []),
          {
            // Không đặt span: 2 — dòng Sampling ẩn/hiện làm số ô lẻ, antd sẽ cảnh báo
            // "sum of column span not match". Chữ in đậm đã đủ để tách dòng Tổng.
            key: 'totalCost', label: t('detail.totalCost'),
            children: costSum > 0
              ? <strong>{`${request.requestCurrency || ''} ${costSum.toLocaleString()}`.trim()}</strong>
              : t('common.notSpecified'),
          },
          { key: 'main', label: t('detail.mainCategory'), children: request.mainCategory },
          { key: 'sub', label: t('detail.subCategory'), children: request.subCategory },
          { key: 'ct', label: t('detail.constructionType'), children: request.constructionType || t('common.notSpecified') },
          { key: 'st', label: t('detail.sampleTypes'), children: request.sampleTypes?.length ? <Space wrap size={[4, 4]}>{request.sampleTypes.map((s) => <Tag key={s}>{s}</Tag>)}</Space> : t('common.notSpecified') },
          { key: 'tp', label: t('detail.techpack'), children: request.techpack || t('common.notSpecified') },
          { key: 'fab', label: t('detail.fabricEta'), children: <Space size={8}>{formatFull(request.fabricEta)}{receiptTag(basicReq.fabricReceivedDate)}</Space> },
          { key: 'trim', label: t('detail.trimEta'), children: <Space size={8}>{formatFull(request.trimEta)}{receiptTag(basicReq.trimReceivedDate)}</Space> },
          { key: 'buyer', label: t('detail.buyerRequestedDate'), children: formatFull(request.buyerDate) },
          { key: 'internal', label: t('detail.internalRequestedDate'), children: request.internalDate ? formatFull(request.internalDate) : t('common.notSpecified') },
          { key: 'form', label: t('detail.sampleFormType'), children: request.garmentType || t('common.notSpecified') },
          { key: 'pat', label: t('detail.patternOptions'), children: request.pattern?.length ? <Space wrap size={[4, 4]}>{request.pattern.map((p) => <Tag key={p} color="blue">{p}</Tag>)}</Space> : t('common.notSpecified') },
          { key: 'orig', label: t('detail.originalSampleAvailable'), children: request.originalSample ? t('common.yes') : t('common.no') },
        ]}
      />
      <div>
        <p className="text-xs font-semibold text-gray-600 mb-2">{t('detail.filesUploaded')}</p>
        <Table<FileRow> size="small" pagination={false} rowKey="_k"
          dataSource={(request.files ?? []).map((f, i) => ({ name: f, _k: i }))}
          columns={[
            {
              title: t('detail.fileCol'), dataIndex: 'name',
              sorter: sortText<FileRow>((r) => r.name),
              ...textSearch<FileRow>(t('detail.searchFile'), (r) => r.name),
              render: (name) => <span className="flex items-center gap-2"><PaperClipOutlined className="text-gray-400" />{name}</span>,
            },
            { title: '', width: 120, align: 'right', render: (_, row) => <Button type="link" size="small" icon={<DownloadOutlined />} href={fileDownloadUrl(row.name)} target="_blank" download>{t('common.download')}</Button> },
          ]}
        />
      </div>
      {request.colorMatrix && request.colorMatrix.length > 0 && (
        <div>
          <p className="text-xs font-semibold text-gray-600 mb-2">{t('detail.colorMatrix')}</p>
          <Table<MatrixRow> size="small" pagination={false} rowKey="_k"
            dataSource={request.colorMatrix.map((r, i) => ({ ...r, _k: i }))}
            columns={[
              {
                title: t('detail.color'), dataIndex: 'color',
                sorter: sortText<MatrixRow>((r) => r.color),
                ...valueFilter<MatrixRow>(distinct(request.colorMatrix, (r) => r.color), (r) => r.color),
              },
              {
                title: t('detail.size'), dataIndex: 'size',
                sorter: sortText<MatrixRow>((r) => r.size),
                ...valueFilter<MatrixRow>(distinct(request.colorMatrix, (r) => r.size), (r) => r.size),
              },
              {
                title: t('detail.qty'), dataIndex: 'qty',
                sorter: sortNumber<MatrixRow>((r) => r.qty),
                render: (q) => `×${q}`,
              },
            ]}
          />
        </div>
      )}
      {request.merRemark && (
        <div>
          <p className="text-xs font-semibold text-gray-600 mb-1">{t('detail.merRemark')}</p>
          <RichTextView html={asHtml(request.merRemark)} empty={t('detail.noRemark')} />
        </div>
      )}
    </div>
  );

  // Remark theo phòng: manager + staff được assign đều soạn được (rich text, có bảng).
  const canPatternRemark = can(role, 'editPatternRemark') && owns;
  const canSmvRemark = can(role, 'editSmvRemark') && owns;
  const canSampleRemark = can(role, 'editSampleRemark') && owns;

  const remarkRow = (editable: boolean, value: string, onChange: (v: string) => void, saved?: string, placeholder?: string) =>
    editable
      ? <RichTextEditor value={value} onChange={onChange} placeholder={placeholder} minHeight={140} />
      : <RichTextView html={asHtml(saved)} empty={t('detail.noRemark')} />;

  // Ghi chú của MER: mọi phòng đều thấy nhưng không sửa được.
  const merRemarkRow = {
    key: 'merRemark',
    label: t('detail.merRemark'),
    span: 2,
    children: <RichTextView html={asHtml(request.merRemark)} empty={t('detail.noRemark')} />,
  };

  // Bộ 3 ghi chú của một phòng, dùng chung cho tab Pattern và SMV:
  //   1. từ MER            — chỉ đọc, mọi phòng đều thấy
  //   2. gửi cho MER       — phòng soạn, mọi phòng đều thấy
  //   3. nội bộ            — CHỈ phòng đó thấy (canSeeInternalRemark)
  // Mọi row đều span 2 nên việc ẩn/hiện row nội bộ không làm lệch parity của Descriptions.
  const remarkRows = (dept: Dept, editable: boolean, drafts: {
    toMer: string; setToMer: (v: string) => void; savedToMer?: string;
    internal: string; setInternal: (v: string) => void; savedInternal?: string;
  }) => [
    merRemarkRow,
    {
      key: 'remarkToMer', label: t('detail.deptRemarkToMer'), span: 2,
      children: remarkRow(editable, drafts.toMer, drafts.setToMer, drafts.savedToMer, t('detail.phRemarkToMer')),
    },
    ...(canSeeInternalRemark(session, dept) ? [{
      key: 'internalRemark', label: t('detail.internalRemark'), span: 2,
      children: (
        <div className="space-y-1.5">
          <p className="text-xs text-gray-400 italic">{t('detail.internalRemarkHint')}</p>
          {remarkRow(editable, drafts.internal, drafts.setInternal, drafts.savedInternal, t('detail.phInternalRemark'))}
        </div>
      ),
    }] : []),
  ];

  // ---- Pattern tab ----
  const patternTab = (
    <div className="space-y-4">
      <Descriptions bordered size="small" column={2} styles={{ label: { width: 180 } }}
        items={[
          {
            key: 'maker', label: t('detail.assignedPatternMaker'),
            children: (can(role, 'editPattern') && owns)
              ? <Select value={patternPicDraft} placeholder={t('detail.chooseMaker')} style={{ width: 220 }} onChange={setPatternPicDraft} options={patternPeople.map((n) => ({ label: n, value: n }))} />
              : request.patternMaker,
          },
          { key: 'status', label: t('detail.statusLabel'), children: <Tag color={deptStatusColor[patternStatus]}>{t('deptStatus.' + patternStatus)}</Tag> },
          {
            key: 'finish', label: t('detail.finishDate'), span: 2,
            children: (can(role, 'editPattern') && owns)
              ? <DatePicker style={{ width: 220 }} value={patternFinishDraft ? dayjs(patternFinishDraft) : null} onChange={(d) => setPatternFinishDraft(d ? d.format('YYYY-MM-DD') : undefined)} />
              : (basicReq.patternFinishDate ? formatFull(basicReq.patternFinishDate) : '—'),
          },
          {
            key: 'priority', label: t('detail.priority'), span: 2,
            children: (can(role, 'editPattern') && owns)
              ? <LevelSwitch scale={PRIORITY_SCALE} value={patternPriorityDraft} onChange={setPatternPriorityDraft} />
              : <LevelTag scale={PRIORITY_SCALE} value={basicReq.patternPriority} />,
          },
          {
            key: 'difficulty', label: t('detail.difficulty'), span: 2,
            children: (can(role, 'editPattern') && owns)
              ? <LevelSwitch scale={DIFFICULTY_SCALE} value={patternDifficultyDraft} onChange={setPatternDifficultyDraft} />
              : <LevelTag scale={DIFFICULTY_SCALE} value={basicReq.patternDifficulty} />,
          },
          ...remarkRows('pattern', canPatternRemark, {
            toMer: patternRemarkDraft, setToMer: setPatternRemarkDraft, savedToMer: basicReq.patternRemark,
            internal: patternInternalDraft, setInternal: setPatternInternalDraft, savedInternal: basicReq.patternInternalRemark,
          }),
          { key: 'files', label: t('detail.filesLabel'), span: 2, children: filesBlock(patternSaved, patternFilesDraft, setPatternFilesDraft, can(role, 'uploadPatternFile') && owns) },
        ]}
      />
      {((can(role, 'editPattern') || can(role, 'uploadPatternFile') || canPatternRemark) && owns) && (
        <Button type="primary" onClick={savePattern}>{t('common.saveInfo')}</Button>
      )}
    </div>
  );

  // ---- SMV tab ----
  const smvTab = (
    <div className="space-y-4">
      <Descriptions bordered size="small" column={2} styles={{ label: { width: 180 } }}
        items={[
          {
            key: 'maker', label: t('detail.assignedSmvMaker'),
            children: (can(role, 'editSmv') && owns)
              ? <Select value={smvPicDraft} placeholder={t('detail.chooseMaker')} style={{ width: 220 }} onChange={setSmvPicDraft} options={smvPeople.map((n) => ({ label: n, value: n }))} />
              : request.smvMaker,
          },
          { key: 'status', label: t('detail.statusLabel'), children: <Tag color={deptStatusColor[smvStatus]}>{t('deptStatus.' + smvStatus)}</Tag> },
          {
            key: 'finish', label: t('detail.finishDate'), span: 2,
            children: (can(role, 'editSmv') && owns)
              ? <DatePicker style={{ width: 220 }} value={smvFinishDraft ? dayjs(smvFinishDraft) : null} onChange={(d) => setSmvFinishDraft(d ? d.format('YYYY-MM-DD') : undefined)} />
              : (basicReq.smvFinishDate ? formatFull(basicReq.smvFinishDate) : '—'),
          },
          {
            key: 'priority', label: t('detail.priority'), span: 2,
            children: (can(role, 'editSmv') && owns)
              ? <LevelSwitch scale={PRIORITY_SCALE} value={smvPriorityDraft} onChange={setSmvPriorityDraft} />
              : <LevelTag scale={PRIORITY_SCALE} value={basicReq.smvPriority} />,
          },
          {
            key: 'difficulty', label: t('detail.difficulty'), span: 2,
            children: (can(role, 'editSmv') && owns)
              ? <LevelSwitch scale={DIFFICULTY_SCALE} value={smvDifficultyDraft} onChange={setSmvDifficultyDraft} />
              : <LevelTag scale={DIFFICULTY_SCALE} value={basicReq.smvDifficulty} />,
          },
          ...remarkRows('smv', canSmvRemark, {
            toMer: smvRemarkDraft, setToMer: setSmvRemarkDraft, savedToMer: basicReq.smvRemark,
            internal: smvInternalDraft, setInternal: setSmvInternalDraft, savedInternal: basicReq.smvInternalRemark,
          }),
          { key: 'files', label: t('detail.filesLabel'), span: 2, children: filesBlock(smvSaved, smvFilesDraft, setSmvFilesDraft, can(role, 'uploadSmvFile') && owns) },
        ]}
      />
      {((can(role, 'editSmv') || can(role, 'uploadSmvFile') || canSmvRemark) && owns) && (
        <Button type="primary" onClick={saveSmv}>{t('common.saveInfo')}</Button>
      )}
    </div>
  );

  // ---- Sample tab ----
  const canAssign = can(role, 'assignSample') && owns;

  // Xác nhận vải/phụ liệu đã về. Đây là mốc DUY NHẤT mở khoá stage 'Waiting Fabric/Trim'
  // (ETA chỉ là dự kiến). Lưu ngay khi bấm — không qua draft/Save như Manager Input.
  const canConfirmReceipt = can(role, 'confirmMaterialReceipt') && owns;

  const receiptField = (kind: 'fabric' | 'trim') => {
    const isFabric = kind === 'fabric';
    const received = isFabric ? basicReq.fabricReceivedDate : basicReq.trimReceivedDate;
    const setReceived = (v?: string) => update(isFabric ? { fabricReceivedDate: v } : { trimReceivedDate: v });
    return (
      <div className="flex flex-col gap-1.5" key={kind}>
        <span className="text-xs font-medium text-gray-500">
          {t(isFabric ? 'detail.fabricATA' : 'detail.trimATA')}
        </span>
        {received ? (
          <Space size={8}>
            {canConfirmReceipt
              ? <DatePicker style={{ width: 160 }} value={dayjs(received)} allowClear={false}
                  onChange={(d) => d && setReceived(d.format('YYYY-MM-DD'))} />
              : <Tag color="green">{t('detail.receivedOn', { date: formatFull(received) })}</Tag>}
            {canConfirmReceipt && (
              <Button size="small" type="text" danger onClick={() => setReceived(undefined)}>{t('detail.undoReceipt')}</Button>
            )}
          </Space>
        ) : canConfirmReceipt ? (
          <Button size="small" type="primary" onClick={() => setReceived(dayjs().format('YYYY-MM-DD'))}>
            {t('detail.confirmReceived')}
          </Button>
        ) : (
          <Tag>{t('detail.notReceived')}</Tag>
        )}
      </div>
    );
  };

  const receiptBlock = (
    <div className="rounded-xl border border-gray-200 bg-white p-5 space-y-4">
      <div>
        <p className="text-sm font-semibold text-gray-800">{t('detail.materialReceipt')}</p>
        <p className="text-xs text-gray-400">{t('detail.materialReceiptDesc')}</p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
        {receiptField('fabric')}
        {receiptField('trim')}
      </div>
    </div>
  );

  // Manager Input (thông tin chung) + Auto calculation.
  const si = sampleInputDraft;
  const setSI = (patch: Partial<SampleManagerInput>) => setSampleInputDraft((d) => ({ ...d, ...patch }));
  const saveSampleInput = () => update({ sampleManagerInput: sampleInputDraft });
  const sampleQty = request.colorMatrix.reduce((s, r) => s + (r.qty || 0), 0);
  const calc = computeSampleCalc(sampleInputDraft, sampleQty, basicReq.internalDate);
  const fmtNum = (n?: number) => (n == null || Number.isNaN(n) ? '—' : Number.isInteger(n) ? String(n) : n.toFixed(2));
  const fmtDate = (d?: string) => (d ? formatFull(d) : '—');

  // Gộp sẵn assignment vào từng dòng (thay vì tra theo chỉ số hiển thị) để bảng
  // sort/filter được mà không lệch dữ liệu. `_k` giữ chỉ số gốc trong sampleAssignments.
  const assignRows: AssignRow[] = request.colorMatrix.map((r, i) => {
    const sa = basicReq.sampleAssignments?.[i];
    return { ...r, _k: i, makers: sa?.makers ?? [], assigned: sa?.assigned, start: sa?.start, due: sa?.due };
  });

  const assignColumns: ColumnsType<AssignRow> = [
    {
      title: t('detail.color'), dataIndex: 'color',
      sorter: sortText<AssignRow>((r) => r.color),
      ...valueFilter<AssignRow>(distinct(assignRows, (r) => r.color), (r) => r.color),
    },
    {
      title: t('detail.size'), dataIndex: 'size',
      sorter: sortText<AssignRow>((r) => r.size),
      ...valueFilter<AssignRow>(distinct(assignRows, (r) => r.size), (r) => r.size),
    },
    {
      title: t('detail.qty'), dataIndex: 'qty', width: 90,
      sorter: sortNumber<AssignRow>((r) => r.qty),
      render: (q: number) => `×${q}`,
    },
    {
      title: t('detail.assignedMaker'),
      sorter: sortText<AssignRow>((r) => r.makers[0]),
      ...valueFilter<AssignRow>(distinct(assignRows, (r) => r.makers), (r) => r.makers),
      render: (_, row) => (row.makers.length
        ? <Space wrap size={[4, 4]}>{row.makers.map((m) => <Tag key={m} color="green">{m}</Tag>)}</Space>
        : <span className="text-gray-400">{t('table.unassigned')}</span>),
    },
    {
      title: t('detail.start'),
      sorter: sortDate<AssignRow>((r) => r.start),
      ...valueFilter<AssignRow>(distinct(assignRows, (r) => r.start), (r) => r.start ?? '', { label: formatShort }),
      render: (_, row) => (row.start ? formatShort(row.start) : '—'),
    },
    {
      title: t('detail.due'),
      sorter: sortDate<AssignRow>((r) => r.due),
      ...valueFilter<AssignRow>(distinct(assignRows, (r) => r.due), (r) => r.due ?? '', { label: formatShort }),
      render: (_, row) => (row.due ? formatShort(row.due) : '—'),
    },
    ...(canAssign ? [{
      title: '',
      width: 48,
      render: (_: unknown, row: AssignRow) => (
        <Button
          type="text"
          icon={<UserAddOutlined />}
          onClick={() => setAssign({ idx: row._k, color: row.color, size: row.size, makers: row.makers, assigned: row.assigned, start: row.start, due: row.due })}
        />
      ),
    }] : []),
  ];

  const assignTable = <Table<AssignRow> size="small" pagination={false} rowKey="_k" dataSource={assignRows} columns={assignColumns} />;

  const managerInputBlock = (
    <div className="rounded-xl border border-gray-200 bg-white p-5 space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-semibold text-gray-800">{t('detail.managerInput')}</p>
          <p className="text-xs text-gray-400">{t('detail.managerInputDesc', { qty: sampleQty })}</p>
        </div>
        {canAssign && <Button type="primary" onClick={saveSampleInput}>{t('common.saveInfo')}</Button>}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-5">
        <MField label={t('detail.priority')}>
          {canAssign
            ? <LevelSwitch scale={PRIORITY_SCALE} value={si.priority} onChange={(v) => setSI({ priority: v })} />
            : <LevelTag scale={PRIORITY_SCALE} value={si.priority} />}
        </MField>
        <MField label={t('detail.difficulty')}>
          {canAssign
            ? <LevelSwitch scale={DIFFICULTY_SCALE} value={si.difficulty} onChange={(v) => setSI({ difficulty: v })} />
            : <LevelTag scale={DIFFICULTY_SCALE} value={si.difficulty} />}
        </MField>
        <MField label={t('detail.estimatedSmv')}>
          {canAssign
            ? <InputNumber min={0} style={{ width: '100%' }} suffix={t('detail.smvUnit')} value={si.estimatedSmv ?? null} onChange={(v) => setSI({ estimatedSmv: v == null ? undefined : Number(v) })} />
            : <span className="text-sm text-gray-700">{fmtNum(si.estimatedSmv)}</span>}
        </MField>
        <MField label={t('detail.actualSewingDate')}>
          {canAssign
            ? <DatePicker style={{ width: '100%' }} value={si.actualSampleSewingDate ? dayjs(si.actualSampleSewingDate) : null} onChange={(d) => setSI({ actualSampleSewingDate: d ? d.format('YYYY-MM-DD') : undefined })} />
            : <span className="text-sm text-gray-700">{fmtDate(si.actualSampleSewingDate)}</span>}
        </MField>
        <MField label={t('detail.startTime')}>
          {canAssign
            ? <TimePicker format="HH:mm" style={{ width: '100%' }} value={si.startTime ? dayjs(si.startTime, 'HH:mm') : null} onChange={(d) => setSI({ startTime: d ? d.format('HH:mm') : undefined })} />
            : <span className="text-sm text-gray-700">{si.startTime || '—'}</span>}
        </MField>
        <MField label={t('detail.actFinishDate')}>
          {canAssign
            ? <DatePicker style={{ width: '100%' }} value={si.actualSampleFinishDate ? dayjs(si.actualSampleFinishDate) : null} onChange={(d) => setSI({ actualSampleFinishDate: d ? d.format('YYYY-MM-DD') : undefined })} />
            : <span className="text-sm text-gray-700">{fmtDate(si.actualSampleFinishDate)}</span>}
        </MField>
        <MField label={t('detail.finishTime')}>
          {canAssign
            ? <TimePicker format="HH:mm" style={{ width: '100%' }} value={si.finishTime ? dayjs(si.finishTime, 'HH:mm') : null} onChange={(d) => setSI({ finishTime: d ? d.format('HH:mm') : undefined })} />
            : <span className="text-sm text-gray-700">{si.finishTime || '—'}</span>}
        </MField>
          <MField label={t('detail.totalHours')}>
          {canAssign
            ? <InputNumber min={0} style={{ width: '100%' }} suffix="hours" value={si.totalHoursConsumptionWithoutSaturday ?? null} onChange={(v) => setSI({ totalHoursConsumptionWithoutSaturday: v == null ? undefined : Number(v) })} />
            : <span className="text-sm text-gray-700">{fmtNum(si.totalHoursConsumptionWithoutSaturday)}</span>}
        </MField>
      </div>
    </div>
  );

  const autoCalcBlock = (
    <div className="space-y-2">
      <p className="text-xs font-semibold text-gray-600">{t('detail.autoCalc')} <span className="text-gray-400 font-normal">· {t('detail.autoCalcDesc')}</span></p>
      <Table<CalcRow> size="small" pagination={false} rowKey="key"
        columns={[
          {
            title: t('detail.metric'), dataIndex: 'label', width: 320,
            sorter: sortText<CalcRow>((r) => r.label),
            ...textSearch<CalcRow>(t('detail.searchMetric'), (r) => r.label),
          },
          {
            title: t('detail.value'), dataIndex: 'value',
            // Giá trị có thể là số hoặc ngày → sort số khi parse được, còn lại theo chữ.
            sorter: (a, b) => {
              const na = Number(a.value); const nb = Number(b.value);
              return !Number.isNaN(na) && !Number.isNaN(nb) ? na - nb : a.value.localeCompare(b.value);
            },
          },
        ]}
        dataSource={[
          { key: 'wdpp', label: t('detail.calcWdpp'), value: fmtNum(calc.workingDaysPerPcs) },
          { key: 'wdtp', label: t('detail.calcWdtp'), value: fmtNum(calc.workingDaysTotalPcs) },
          { key: 'elapse', label: t('detail.calcElapse'), value: fmtNum(calc.elapseDay) },
          { key: 'overdue', label: t('detail.calcOverdue'), value: fmtNum(calc.estimatedOverDue) },
          { key: 'avg', label: t('detail.calcAvg'), value: fmtNum(calc.sewingTimeOnAverage) },
          { key: 'pfws', label: t('detail.calcPfws'), value: fmtDate(calc.plannedFinishDateWithSaturday) },
          { key: 'pfwos', label: t('detail.calcPfwos'), value: fmtDate(calc.plannedFinishDateWithoutSaturday) },
          { key: 'hbal', label: t('detail.calcHbal'), value: fmtNum(calc.hourBalance) },
        ]}
      />
    </div>
  );

  // Ghi chú của phòng Mẫu: manager + người được assign đều soạn được.
  // Cùng bộ 3 như Pattern/SMV, nhưng tab Sample không dùng Descriptions nên dựng tay.
  const saveSampleRemarks = () => update({ sampleRemark: sampleRemarkDraft, sampleInternalRemark: sampleInternalDraft });
  const sampleRemarkBlock = (
    <div className="space-y-4">
      <div className="space-y-2">
        <p className="text-xs font-semibold text-gray-600">{t('detail.merRemark')}</p>
        <RichTextView html={asHtml(request.merRemark)} empty={t('detail.noRemark')} />
      </div>
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <p className="text-xs font-semibold text-gray-600">{t('detail.deptRemarkToMer')}</p>
          {canSampleRemark && (
            <Button size="small" type="primary" onClick={saveSampleRemarks}>{t('common.saveInfo')}</Button>
          )}
        </div>
        {remarkRow(canSampleRemark, sampleRemarkDraft, setSampleRemarkDraft, basicReq.sampleRemark, t('detail.phRemarkToMer'))}
      </div>
      {canSeeInternalRemark(session, 'sample') && (
        <div className="space-y-2">
          <p className="text-xs font-semibold text-gray-600">{t('detail.internalRemark')}</p>
          <p className="text-xs text-gray-400 italic">{t('detail.internalRemarkHint')}</p>
          {remarkRow(canSampleRemark, sampleInternalDraft, setSampleInternalDraft, basicReq.sampleInternalRemark, t('detail.phInternalRemark'))}
        </div>
      )}
    </div>
  );

  const sampleTab = (
    <div className="space-y-6">
      {receiptBlock}
      {assignTable}
      {managerInputBlock}
      {autoCalcBlock}
      {sampleRemarkBlock}
    </div>
  );

  const confirmAssign = () => {
    if (!assign) return;
    const list = [...(basicReq.sampleAssignments ?? [])];
    while (list.length < request.colorMatrix.length) list.push({ makers: [] });
    list[assign.idx] = { makers: assign.makers, assigned: assign.assigned, start: assign.start, due: assign.due };
    update({ sampleAssignments: list });
    setAssign(null);
  };

  const activityTab = (
    <Timeline
      items={request.activityLog?.map((ev) => ({
        color: dotColors[ev.type] || '#9aa4ac',
        children: (
          <div>
            <div className="text-xs text-gray-500">{formatFull(ev.date)}</div>
            <div className="text-sm font-semibold text-gray-900">{ev.title}</div>
            {ev.detail && <div className="text-xs text-gray-600 mt-0.5">{ev.detail}</div>}
          </div>
        ),
      }))}
    />
  );

  // Mọi phòng đều XEM được tất cả section (nếu section đó thuộc scope của request);
  // quyền CHỈNH SỬA vẫn do can(role, …) kiểm soát riêng trong từng tab.
  const showPattern = hasPattern;
  const showSMV = hasSMV;
  const showSample = hasSample;

  const tabItems = [
    { key: 'basic', label: t('detail.tabBasic'), children: basicTab },
    ...(showPattern ? [{ key: 'pattern', label: t('detail.tabPattern'), children: patternTab }] : []),
    ...(showSMV ? [{ key: 'smv', label: t('detail.tabSmv'), children: smvTab }] : []),
    ...(showSample ? [{ key: 'sample', label: t('detail.tabSample'), children: sampleTab }] : []),
    { key: 'activity', label: t('detail.tabActivity'), children: activityTab },
  ];

  return (
    <Layout title={t('detail.requestDetails')} subtitle={t('common.subtitle')}>
      <div className="px-6 pt-4 pb-6">
        <div className="flex items-center justify-between mb-4">
          <Button type="text" icon={<ArrowLeftOutlined />} onClick={() => router.push(backHref)}>{t('common.back')}</Button>
          {can(role, 'editBasic') && (
            <Space>
              <Button icon={<CopyOutlined />} onClick={handleDuplicate}>{t('detail.duplicate')}</Button>
              <Button icon={<EditOutlined />} onClick={() => router.push(`/new-request?id=${request.id}`)}>{t('detail.edit')}</Button>
              <Popconfirm title={t('detail.deleteConfirm')} okText={t('common.delete')} cancelText={t('common.cancel')} onConfirm={async () => { await deleteRequest(request.id); router.push(backHref); }}>
                <Button danger icon={<DeleteOutlined />}>{t('detail.delete')}</Button>
              </Popconfirm>
            </Space>
          )}
        </div>

        <Card className="mb-6">
          <div className="flex items-start justify-between mb-5">
            <div>
              <div className="text-xs font-mono text-gray-500">{request.id}</div>
              <div className="text-2xl font-bold text-gray-900 mt-1">{request.styleNo}</div>
              <div className="text-sm text-gray-600 mt-1">{request.brand} · {request.season}</div>
            </div>
            <Space direction="vertical" align="end" size={6}>
              <Tag style={{ backgroundColor: statusColor.bg, color: statusColor.text, border: 'none', borderRadius: 20, padding: '4px 12px', fontWeight: 700 }}>{t('status.' + status)}</Tag>
              <Space size={4} wrap>
                {hasPattern && basicReq.patternPriority && <LevelTag scale={PRIORITY_SCALE} value={basicReq.patternPriority} prefix={t('detail.priorityPattern')} />}
                {hasSMV && basicReq.smvPriority && <LevelTag scale={PRIORITY_SCALE} value={basicReq.smvPriority} prefix={t('detail.prioritySmv')} />}
                {hasSample && basicReq.sampleManagerInput?.priority && <LevelTag scale={PRIORITY_SCALE} value={basicReq.sampleManagerInput.priority} prefix={t('detail.prioritySample')} />}
              </Space>
              {/* Độ khó do manager từng phòng nhập — tách hàng riêng để không lẫn với ưu tiên. */}
              <Space size={4} wrap>
                {hasPattern && basicReq.patternDifficulty && <LevelTag scale={DIFFICULTY_SCALE} value={basicReq.patternDifficulty} prefix={t('detail.difficultyPattern')} />}
                {hasSMV && basicReq.smvDifficulty && <LevelTag scale={DIFFICULTY_SCALE} value={basicReq.smvDifficulty} prefix={t('detail.difficultySmv')} />}
                {hasSample && basicReq.sampleManagerInput?.difficulty && <LevelTag scale={DIFFICULTY_SCALE} value={basicReq.sampleManagerInput.difficulty} prefix={t('detail.difficultySample')} />}
              </Space>
            </Space>
          </div>
          {ProgressDots}
        </Card>

        <Card>
          <Tabs defaultActiveKey="basic" items={tabItems} />
        </Card>
      </div>

      <Modal
        title={assign ? t('detail.assignModalTitle', { color: assign.color, size: assign.size }) : ''}
        open={!!assign}
        onCancel={() => setAssign(null)}
        onOk={confirmAssign}
        okText={t('detail.assignOk')}
        cancelText={t('common.cancel')}
        okButtonProps={{ disabled: !assign?.makers.length }}
      >
        {assign && (
          <div className="space-y-4 pt-2">
            <div>
              <p className="text-sm mb-1"><span className="text-red-500">*</span> {t('detail.assignMakerLabel')}</p>
              <Select mode="multiple" style={{ width: '100%' }} placeholder={t('detail.assignChoose')}
                value={assign.makers} onChange={(v) => setAssign({ ...assign, makers: v })}
                options={samplePeople.map((n) => ({ label: n, value: n }))} />
            </div>
            <div>
              <p className="text-sm mb-1"><span className="text-red-500">*</span> {t('detail.assignStartLabel')}</p>
              <DatePicker style={{ width: '100%' }} value={assign.start ? dayjs(assign.start) : null}
                onChange={(d) => setAssign({ ...assign, start: d ? d.format('YYYY-MM-DD') : undefined })} />
            </div>
            <div>
              <p className="text-sm mb-1"><span className="text-red-500">*</span> {t('detail.assignDueLabel')}</p>
              <DatePicker style={{ width: '100%' }} value={assign.due ? dayjs(assign.due) : null}
                onChange={(d) => setAssign({ ...assign, due: d ? d.format('YYYY-MM-DD') : undefined })} />
            </div>
          </div>
        )}
      </Modal>
    </Layout>
  );
}
