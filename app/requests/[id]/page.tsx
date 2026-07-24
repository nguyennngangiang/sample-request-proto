'use client';

import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import dayjs from 'dayjs';
import {
  Card, Tabs, Timeline, Table, Tag, Descriptions, Select, Button, Upload, Popconfirm, Space, Modal, DatePicker,
} from 'antd';
import { EditOutlined, DeleteOutlined, ArrowLeftOutlined, DownloadOutlined, InboxOutlined, UserAddOutlined, PaperClipOutlined, CopyOutlined } from '@ant-design/icons';
import Layout from '@/components/Layout';
import { computeStatus, formatShort, formatFull, getStatusColor, etaReached } from '@/lib/utils';
import { DetailedRequest, ActivityEvent, SampleRequest } from '@/lib/types';
import {
  PATTERN_STAFF, PATTERN_MANAGERS, SMV_STAFF, SMV_MANAGERS, SAMPLE_STAFF, SAMPLE_MANAGERS,
} from '@/lib/data';
import { useSession } from '@/lib/useSession';
import { useRequest, saveRequest, deleteRequest, createRequest } from '@/lib/requestStore';
import { can } from '@/lib/permissions';

type DeptStatus = 'Not assigned' | 'Assigned' | 'Done';
const deptStatusColor: Record<DeptStatus, string> = { 'Not assigned': 'default', 'Assigned': 'blue', 'Done': 'green' };
const deriveStatus = (pic: string | undefined, files: string[]): DeptStatus =>
  !pic ? 'Not assigned' : (files.length > 0 ? 'Done' : 'Assigned');

const addDays = (iso: string, n: number): string => {
  const d = new Date(iso + 'T00:00:00');
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
};

const enrichRequest = (basicReq: SampleRequest): DetailedRequest => {
  const b = basicReq as any;
  const mainCategory = b.mainCategory || 'Top';
  const subCategory = b.subCategory || 'T-shirt';
  const requestDate = basicReq.internalDate || '2026-07-01';

  const activityLog: ActivityEvent[] = [];
  activityLog.push({ date: requestDate, title: 'Request created', detail: `Created by ${basicReq.inCharge} for ${basicReq.brand} ${basicReq.styleNo}`, type: 'created' });
  if (basicReq.patternAssigned) {
    activityLog.push({ date: requestDate, title: 'Pattern assigned', detail: `Pattern Maker assigned · Reference Pattern`, type: 'pattern' });
    if (basicReq.patternUploaded) activityLog.push({ date: addDays(requestDate, 4), title: 'Pattern uploaded', detail: `Pattern files uploaded`, type: 'pattern' });
  }
  if (basicReq.smvRequested) {
    activityLog.push({ date: requestDate, title: 'SMV requested', detail: `SMV Maker assigned`, type: 'smv' });
    if (basicReq.smvUploaded) activityLog.push({ date: addDays(requestDate, 3), title: 'SMV uploaded', detail: `SMV sheet uploaded`, type: 'smv' });
  }
  const colorMatrix = b.colorMatrix || [{ color: 'White', size: 'M', qty: 1 }];

  return {
    ...(basicReq as any),
    mainCategory, subCategory,
    patternType: 'Reference Pattern',
    patternMaker: basicReq.patternPic || 'Unassigned',
    patternRemark: basicReq.patternRemark || 'No remark provided.',
    smvMaker: basicReq.smvPic || 'Unassigned',
    colorMatrix,
    activityLog: activityLog.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()),
  };
};

const dotColors: Record<string, string> = { created: '#6b7680', fabric: '#c98a2e', pattern: '#7d5ba6', smv: '#3f6fb0', sample: '#1f8f63' };

interface AssignModalState { idx: number; color: string; size: string; makers: string[]; assigned?: string; start?: string; due?: string; }

export default function RequestDetail() {
  const params = useParams();
  const router = useRouter();
  const requestId = params.id as string;

  const { session, loaded: sessionLoaded } = useSession();
  const { request: basicReq, loaded } = useRequest(requestId);

  const [patternPicDraft, setPatternPicDraft] = useState<string | undefined>(undefined);
  const [smvPicDraft, setSmvPicDraft] = useState<string | undefined>(undefined);
  const [patternFilesDraft, setPatternFilesDraft] = useState<string[]>([]);
  const [smvFilesDraft, setSmvFilesDraft] = useState<string[]>([]);
  const [patternFinishDraft, setPatternFinishDraft] = useState<string | undefined>(undefined);
  const [smvFinishDraft, setSmvFinishDraft] = useState<string | undefined>(undefined);
  const [assign, setAssign] = useState<AssignModalState | null>(null);

  useEffect(() => {
    if (basicReq) {
      setPatternPicDraft(basicReq.patternPic || undefined);
      setSmvPicDraft(basicReq.smvPic || undefined);
      setPatternFinishDraft(basicReq.patternFinishDate || undefined);
      setSmvFinishDraft(basicReq.smvFinishDate || undefined);
      setPatternFilesDraft([]);
      setSmvFilesDraft([]);
    }
  }, [basicReq?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!loaded || !sessionLoaded) {
    return <Layout title="Request Details" subtitle="Sample Development"><div className="p-6" /></Layout>;
  }

  if (!basicReq || !session) {
    return (
      <Layout title="Request Not Found" subtitle="Sample Development">
        <div className="px-2.5 py-6">
          <p className="text-gray-600 mb-4">Request not found.</p>
          <Button type="primary" onClick={() => router.push('/')}>Go Back</Button>
        </div>
      </Layout>
    );
  }

  const role = session.role;
  const request = enrichRequest(basicReq);
  const status = computeStatus(basicReq);
  const statusColor = getStatusColor(status);
  const backHref = '/my-requests';

  const hasPattern = basicReq.patternAssigned === true;
  const hasSMV = basicReq.smvRequested === true;
  const hasSample = (request.colorMatrix && request.colorMatrix.length > 0) || basicReq.requestScope?.includes('Sample');

  const update = (patch: Partial<SampleRequest>) => saveRequest({ ...basicReq, ...patch });

  const patternPeople = [...PATTERN_MANAGERS, ...PATTERN_STAFF];
  const smvPeople = [...SMV_MANAGERS, ...SMV_STAFF];
  const samplePeople = [...SAMPLE_MANAGERS, ...SAMPLE_STAFF];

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
    update({ patternPic: patternPicDraft, patternFinishDate: patternFinishDraft, patternFiles: files, patternUploaded: files.length > 0 });
    setPatternFilesDraft([]);
  };
  const saveSmv = () => {
    const files = [...smvSaved, ...smvFilesDraft];
    update({ smvPic: smvPicDraft, smvFinishDate: smvFinishDraft, smvFiles: files, smvUploaded: files.length > 0 });
    setSmvFilesDraft([]);
  };

  // Duplicate: clone the request's core info into a brand-new request, resetting all
  // per-department progress (assignees, files, finish dates, sample assignments) so it starts fresh.
  const handleDuplicate = () => {
    const copy: any = { ...basicReq };
    delete copy.id;
    copy.patternPic = undefined;
    copy.smvPic = undefined;
    copy.patternFiles = [];
    copy.smvFiles = [];
    copy.patternUploaded = false;
    copy.smvUploaded = false;
    copy.patternFinishDate = undefined;
    copy.smvFinishDate = undefined;
    copy.sampleAssignments = [];
    const newId = createRequest(copy);
    router.push(`/requests/${newId}`);
  };

  // ---- Progress dots (no connecting lines; only in-scope stages) ----
  const steps = [
    { label: 'Waiting Fabric/Trim', show: true, done: etaReached(basicReq.fabricEta) && etaReached(basicReq.trimEta) },
    { label: 'Waiting SMV', show: hasSMV, done: !!basicReq.smvUploaded },
    { label: 'Waiting Pattern', show: hasPattern, done: !!basicReq.patternUploaded },
    { label: 'Ready to Sew', show: !!hasSample, done: status === 'Ready to Sew' },
    { label: 'In Sewing', show: !!hasSample, done: false },
    { label: 'Done', show: true, done: false },
  ].filter((s) => s.show);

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
          <span className="text-xs text-center" style={{ color: s.done ? '#1a6b4b' : '#6b7680' }}>{s.label}</span>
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
          <p className="ant-upload-text">Click or drag files here to upload</p>
          <p className="ant-upload-hint">Multiple files supported · no size limit</p>
        </Upload.Dragger>
      )}
      <div className="space-y-1.5 pt-1">
        {saved.length === 0 && draft.length === 0 && <p className="text-sm text-gray-400">Chưa có file.</p>}
        {saved.map((f, i) => (
          <div key={`s${i}`} className="flex items-center justify-between">
            <span className="text-sm text-gray-700 flex items-center gap-2"><PaperClipOutlined className="text-gray-400" />{f}</span>
            <Button type="link" size="small" icon={<DownloadOutlined />}>Download</Button>
          </div>
        ))}
        {draft.map((f, i) => (
          <div key={`d${i}`} className="flex items-center justify-between">
            <span className="text-sm text-gray-500 flex items-center gap-2"><PaperClipOutlined className="text-gray-400" />{f}</span>
            <Tag color="gold">chưa lưu</Tag>
          </div>
        ))}
      </div>
    </div>
  );

  // ---- Basic tab ----
  const basicTab = (
    <div className="space-y-4">
      <Descriptions size="small" column={2}
        items={[
          { key: 'room', label: 'Sample Room', children: request.sampleRoom },
          { key: 'ic', label: 'In Charge', children: request.inCharge },
          { key: 'season', label: 'Season', children: request.season },
          { key: 'style', label: 'Style No.', children: request.styleNo },
          { key: 'brand', label: 'Brand', children: request.brand },
          { key: 'main', label: 'Main Category', children: request.mainCategory },
          { key: 'sub', label: 'Sub Category', children: request.subCategory },
          { key: 'ct', label: 'Construction Type', children: request.constructionType || 'Not specified' },
          { key: 'st', label: 'Sample Types', children: request.sampleTypes?.length ? <Space wrap size={[4, 4]}>{request.sampleTypes.map((t) => <Tag key={t}>{t}</Tag>)}</Space> : 'Not specified' },
          { key: 'tp', label: 'Techpack', children: request.techpack || 'Not specified' },
          { key: 'fab', label: 'Fabric ETA', children: formatFull(request.fabricEta) },
          { key: 'trim', label: 'Trim ETA', children: formatFull(request.trimEta) },
          { key: 'buyer', label: "Buyer's Requested Date", children: formatFull(request.buyerDate) },
          { key: 'internal', label: 'Internal Requested Date', children: request.internalDate ? formatFull(request.internalDate) : 'Not specified' },
          { key: 'form', label: 'Sample Form Type', children: request.garmentType || 'Not specified' },
          { key: 'pat', label: 'Pattern Options', children: request.pattern?.length ? <Space wrap size={[4, 4]}>{request.pattern.map((p) => <Tag key={p} color="blue">{p}</Tag>)}</Space> : 'Not specified' },
          { key: 'orig', label: 'Original Sample Available', children: request.originalSample ? 'Yes' : 'No' },
        ]}
      />
      <div>
        <p className="text-xs font-semibold text-gray-600 mb-2">Files Uploaded</p>
        <Table size="small" pagination={false} rowKey="_k"
          dataSource={(request.files ?? []).map((f, i) => ({ name: f, _k: i }))}
          columns={[
            { title: 'File', dataIndex: 'name', render: (name) => <span className="flex items-center gap-2"><PaperClipOutlined className="text-gray-400" />{name}</span> },
            { title: '', width: 120, align: 'right', render: () => <Button type="link" size="small" icon={<DownloadOutlined />}>Download</Button> },
          ]}
        />
      </div>
      {request.colorMatrix && request.colorMatrix.length > 0 && (
        <div>
          <p className="text-xs font-semibold text-gray-600 mb-2">Color Matrix</p>
          <Table size="small" pagination={false} rowKey="_k"
            dataSource={request.colorMatrix.map((r, i) => ({ ...r, _k: i }))}
            columns={[
              { title: 'Color', dataIndex: 'color' },
              { title: 'Size', dataIndex: 'size' },
              { title: 'Qty', dataIndex: 'qty', render: (q) => `×${q}` },
            ]}
          />
        </div>
      )}
      {request.remark && (
        <div><p className="text-xs font-semibold text-gray-600 mb-1">Remark</p><p className="text-sm text-gray-700">{request.remark}</p></div>
      )}
    </div>
  );

  // ---- Pattern tab ----
  const patternTab = (
    <div className="space-y-4">
      <Descriptions bordered size="small" column={2} label={{ width: 180 }}
        items={[
          {
            key: 'maker', label: 'Assigned pattern maker',
            children: can(role, 'editPattern')
              ? <Select value={patternPicDraft} placeholder="Chọn maker" style={{ width: 220 }} onChange={setPatternPicDraft} options={patternPeople.map((n) => ({ label: n, value: n }))} />
              : request.patternMaker,
          },
          { key: 'status', label: 'Status', children: <Tag color={deptStatusColor[patternStatus]}>{patternStatus}</Tag> },
          {
            key: 'finish', label: 'Finish date', span: 2,
            children: can(role, 'editPattern')
              ? <DatePicker style={{ width: 220 }} value={patternFinishDraft ? dayjs(patternFinishDraft) : null} onChange={(d) => setPatternFinishDraft(d ? d.format('YYYY-MM-DD') : undefined)} />
              : (basicReq.patternFinishDate ? formatFull(basicReq.patternFinishDate) : '—'),
          },
          { key: 'remark', label: 'Remark', span: 2, children: basicReq.patternRemark || 'No remark provided.' },
          { key: 'files', label: 'Files', span: 2, children: filesBlock(patternSaved, patternFilesDraft, setPatternFilesDraft, can(role, 'uploadPatternFile')) },
        ]}
      />
      {(can(role, 'editPattern') || can(role, 'uploadPatternFile')) && (
        <Button type="primary" onClick={savePattern}>Lưu thông tin</Button>
      )}
    </div>
  );

  // ---- SMV tab (no remark) ----
  const smvTab = (
    <div className="space-y-4">
      <Descriptions bordered size="small" column={2} labelStyle={{ width: 180 }}
        items={[
          {
            key: 'maker', label: 'Assigned SMV maker',
            children: can(role, 'editSmv')
              ? <Select value={smvPicDraft} placeholder="Chọn maker" style={{ width: 220 }} onChange={setSmvPicDraft} options={smvPeople.map((n) => ({ label: n, value: n }))} />
              : request.smvMaker,
          },
          { key: 'status', label: 'Status', children: <Tag color={deptStatusColor[smvStatus]}>{smvStatus}</Tag> },
          {
            key: 'finish', label: 'Finish date', span: 2,
            children: can(role, 'editSmv')
              ? <DatePicker style={{ width: 220 }} value={smvFinishDraft ? dayjs(smvFinishDraft) : null} onChange={(d) => setSmvFinishDraft(d ? d.format('YYYY-MM-DD') : undefined)} />
              : (basicReq.smvFinishDate ? formatFull(basicReq.smvFinishDate) : '—'),
          },
          { key: 'files', label: 'Files', span: 2, children: filesBlock(smvSaved, smvFilesDraft, setSmvFilesDraft, can(role, 'uploadSmvFile')) },
        ]}
      />
      {(can(role, 'editSmv') || can(role, 'uploadSmvFile')) && (
        <Button type="primary" onClick={saveSmv}>Lưu thông tin</Button>
      )}
    </div>
  );

  // ---- Sample tab ----
  const canAssign = can(role, 'assignSample');
  const sampleTab = (
    <Table size="small" pagination={false} rowKey="_k"
      dataSource={request.colorMatrix.map((r, i) => ({ ...r, _k: i }))}
      columns={[
        { title: 'Color', dataIndex: 'color' },
        { title: 'Size', dataIndex: 'size' },
        {
          title: 'Assigned Maker',
          render: (_, __, idx) => {
            const sa = basicReq.sampleAssignments?.[idx];
            return sa?.makers?.length
              ? <Space wrap size={[4, 4]}>{sa.makers.map((m) => <Tag key={m} color="green">{m}</Tag>)}</Space>
              : <span className="text-gray-400">Chưa giao</span>;
          },
        },
        { title: 'Assigned', render: (_, __, idx) => { const d = basicReq.sampleAssignments?.[idx]?.assigned; return d ? formatShort(d) : '—'; } },
        { title: 'Start', render: (_, __, idx) => { const d = basicReq.sampleAssignments?.[idx]?.start; return d ? formatShort(d) : '—'; } },
        { title: 'Due', render: (_, __, idx) => { const d = basicReq.sampleAssignments?.[idx]?.due; return d ? formatShort(d) : '—'; } },
        ...(canAssign ? [{
          title: '',
          width: 48,
          render: (_: unknown, row: any, idx: number) => (
            <Button
              type="text"
              icon={<UserAddOutlined />}
              onClick={() => {
                const sa = basicReq.sampleAssignments?.[idx];
                setAssign({ idx, color: row.color, size: row.size, makers: sa?.makers ?? [], assigned: sa?.assigned, start: sa?.start, due: sa?.due });
              }}
            />
          ),
        }] : []),
      ]}
    />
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
    { key: 'basic', label: 'Basic Information', children: basicTab },
    ...(showPattern ? [{ key: 'pattern', label: 'Pattern', children: patternTab }] : []),
    ...(showSMV ? [{ key: 'smv', label: 'SMV', children: smvTab }] : []),
    ...(showSample ? [{ key: 'sample', label: 'Sample', children: sampleTab }] : []),
    { key: 'activity', label: 'Activity History', children: activityTab },
  ];

  return (
    <Layout title="Request Details" subtitle="Sample Development">
      <div className="px-2.5 py-6">
        <div className="flex items-center justify-between mb-4">
          <Button type="text" icon={<ArrowLeftOutlined />} onClick={() => router.push(backHref)}>Back</Button>
          {can(role, 'editBasic') && (
            <Space>
              <Button icon={<CopyOutlined />} onClick={handleDuplicate}>Duplicate</Button>
              <Button icon={<EditOutlined />} onClick={() => router.push(`/new-request?id=${request.id}`)}>Edit</Button>
              <Popconfirm title="Xoá request này?" okText="Xoá" cancelText="Huỷ" onConfirm={() => { deleteRequest(request.id); router.push(backHref); }}>
                <Button danger icon={<DeleteOutlined />}>Delete</Button>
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
            <Tag style={{ backgroundColor: statusColor.bg, color: statusColor.text, border: 'none', borderRadius: 20, padding: '4px 12px', fontWeight: 700 }}>{status}</Tag>
          </div>
          {ProgressDots}
        </Card>

        <Card>
          <Tabs defaultActiveKey="basic" items={tabItems} />
        </Card>
      </div>

      <Modal
        title={assign ? `Assign sample task — ${assign.color} / ${assign.size}` : ''}
        open={!!assign}
        onCancel={() => setAssign(null)}
        onOk={confirmAssign}
        okText="Xác nhận giao task"
        cancelText="Huỷ"
        okButtonProps={{ disabled: !assign?.makers.length }}
      >
        {assign && (
          <div className="space-y-4 pt-2">
            <div>
              <p className="text-sm mb-1"><span className="text-red-500">*</span> Giao cho (Assigned maker)</p>
              <Select mode="multiple" style={{ width: '100%' }} placeholder="Chọn người nhận task"
                value={assign.makers} onChange={(v) => setAssign({ ...assign, makers: v })}
                options={samplePeople.map((n) => ({ label: n, value: n }))} />
            </div>
            <div>
              <p className="text-sm mb-1"><span className="text-red-500">*</span> Ngày giao (Assigned date)</p>
              <DatePicker style={{ width: '100%' }} value={assign.assigned ? dayjs(assign.assigned) : null}
                onChange={(d) => setAssign({ ...assign, assigned: d ? d.format('YYYY-MM-DD') : undefined })} />
            </div>
            <div>
              <p className="text-sm mb-1"><span className="text-red-500">*</span> Ngày bắt đầu (Start date)</p>
              <DatePicker style={{ width: '100%' }} value={assign.start ? dayjs(assign.start) : null}
                onChange={(d) => setAssign({ ...assign, start: d ? d.format('YYYY-MM-DD') : undefined })} />
            </div>
            <div>
              <p className="text-sm mb-1"><span className="text-red-500">*</span> Ngày giao hàng (Due date)</p>
              <DatePicker style={{ width: '100%' }} value={assign.due ? dayjs(assign.due) : null}
                onChange={(d) => setAssign({ ...assign, due: d ? d.format('YYYY-MM-DD') : undefined })} />
            </div>
          </div>
        )}
      </Modal>
    </Layout>
  );
}
