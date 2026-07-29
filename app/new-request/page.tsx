'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import dayjs from 'dayjs';
import {
  App, Card, Input, InputNumber, Select, Radio, Checkbox, DatePicker, Button, Tag, Space, Upload,
} from 'antd';
import { DeleteOutlined, PlusOutlined, InboxOutlined } from '@ant-design/icons';
import Layout from '@/components/Layout';
import RichTextEditor from '@/components/RichTextEditor';
import { useSession } from '@/lib/hooks/useSession';
import { getRequestById as getRequest, createRequest, updateRequest as saveRequest, getFormOptions, type FormOptions } from '@/lib/api';
import type { SampleRequest } from '@/lib/domain/types';

const { CheckableTag } = Tag;

function Field({ label, required, hint, children }: { label: string; required?: boolean; hint?: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[200px_1fr] gap-10 items-start py-6 border-b border-gray-100 last:border-0">
      <label className="text-[15px] font-bold text-gray-900 pt-2">
        {label}{required && <span className="text-red-500 ml-1">*</span>}
      </label>
      <div>
        {children}
        {hint && <p className="text-xs text-gray-400 italic mt-2">{hint}</p>}
      </div>
    </div>
  );
}

const SECTIONS = [
  { id: 'information', label: 'Information' },
  { id: 'materials', label: 'Materials & Docs' },
  { id: 'additional', label: 'Additional Info' },
];

function SectionNav() {
  const [active, setActive] = useState('information');

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActive(entry.target.id);
        });
      },
      { rootMargin: '-20% 0px -70% 0px' }
    );
    SECTIONS.forEach((s) => {
      const el = document.getElementById(s.id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, []);

  return (
    <nav className="sticky top-12 flex flex-col gap-5 text-[15px]">
      {SECTIONS.map((s) => (
        <a
          key={s.id}
          href={`#${s.id}`}
          onClick={(e) => {
            e.preventDefault();
            document.getElementById(s.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }}
          className={`transition-colors ${
            active === s.id ? 'font-semibold text-gray-900' : 'text-gray-400 hover:text-gray-600'
          }`}
        >
          {s.label}
        </a>
      ))}
    </nav>
  );
}

function NewRequestForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editId = searchParams.get('id');
  const fromId = searchParams.get('from');
  const sourceId = editId || fromId; // id dùng để prefill (edit hoặc duplicate)
  const { session, loaded: sessionLoaded } = useSession();
  const { message } = App.useApp();

  const [requestId, setRequestId] = useState('');

  // Option lists lấy từ API (async). Trước khi tải xong dùng mảng rỗng.
  const [opts, setOpts] = useState<FormOptions | null>(null);
  useEffect(() => { getFormOptions().then(setOpts); }, []);
  const BRANDS = opts?.brands ?? [];
  const MAIN_CATEGORIES = opts?.mainCategories ?? [];
  const CONSTRUCTION_TYPES = opts?.constructionTypes ?? [];
  const SIZES = opts?.sizes ?? [];
  const SUB_CATEGORY_MAP = opts?.subCategoryMap ?? {};
  const PATTERN_OPTIONS = opts?.patternOptions ?? [];
  const SAMPLE_TYPE_GROUPS = opts?.sampleTypeGroups ?? [];
  const REQUEST_SCOPE_OPTIONS = opts?.requestScopeOptions ?? [];
  const SAMPLE_ROOMS = opts?.sampleRooms ?? [];
  const CODE_MAP = opts?.codeMap ?? {};

  // Form state
  const [garmentType, setGarmentType] = useState('');
  const [requestScope, setRequestScope] = useState<string[]>([]);
  const [brand, setBrand] = useState('');
  const [season, setSeason] = useState('');
  const [styleNo, setStyleNo] = useState('');
  const [mainCategory, setMainCategory] = useState('');
  const [subCategory, setSubCategory] = useState('');
  const [constructionType, setConstructionType] = useState('');
  const [sampleTypes, setSampleTypes] = useState<string[]>([]);
  const [colorRows, setColorRows] = useState([{ id: '1', color: '', size: '', qty: '' }]);
  const [techpack, setTechpack] = useState('');
  const [pattern, setPattern] = useState<string[]>([]);
  const [fabricEta, setFabricEta] = useState('');
  const [trimEta, setTrimEta] = useState('');
  const [originalSample, setOriginalSample] = useState(false);
  const [files, setFiles] = useState<string[]>([]);
  const [buyerDate, setBuyerDate] = useState('');
  const [internalDate, setInternalDate] = useState('');
  const [merRemark, setMerRemark] = useState('');
  const [sampleRoom, setSampleRoom] = useState('');
  const [customBrand, setCustomBrand] = useState('');
  const [customSubcon, setCustomSubcon] = useState('');
  const [originalSampleEta, setOriginalSampleEta] = useState('');

  const subCategoryOptions = SUB_CATEGORY_MAP[mainCategory] || [];
  const isOtherCategory = mainCategory === 'Others';

  // Thông tin lấy từ hồ sơ người dùng (tạm fake — sau này đọc từ profile thật).
  // Hiển thị ở mục Additional Info nhưng khoá (disabled) khi tạo request.
  const inChargeName = session?.identity || 'Unknown';
  const userOffice = 'YIC ONE'; // TODO: lấy từ user profile (YIC ONE / YIC KOREA)

  const getGarmentType = () => {
    if (mainCategory === 'Outerwear') return 'JKT';
    if (mainCategory === 'Bottom') return 'Pant';
    if (mainCategory === 'Top') return 'Top';
    return null;
  };

  const codeDisplay = (() => {
    if (!constructionType) return '—';
    const gt = getGarmentType();
    if (!gt) return '—';
    const entry = CODE_MAP[constructionType];
    if (!entry || !entry[gt]) return '—';
    return entry[gt];
  })();

  // Only Merchandiser can create/edit requests.
  useEffect(() => {
    if (sessionLoaded && session && session.role !== 'mer') router.replace('/');
  }, [sessionLoaded, session, router]);

  // Edit/Duplicate mode — prefill from the existing request (lấy qua API async).
  // Chờ opts (option lists) tải xong để phân loại sample room / subcon chính xác.
  useEffect(() => {
    if (!sourceId || !opts) return;
    let active = true;
    getRequest(sourceId).then((r: any) => {
      if (!active || !r) return;
      prefillFrom(r);
    });
    return () => { active = false; };
  }, [sourceId, opts]);

  const prefillFrom = (r: any) => {
    setGarmentType(r.garmentType || '');
    setRequestScope(r.requestScope || []);
    const brandVal = r.brand || '';
    if (brandVal && !BRANDS.includes(brandVal)) {
      setBrand('OTHER');
      setCustomBrand(brandVal);
    } else {
      setBrand(brandVal);
      setCustomBrand('');
    }
    setSeason(r.season || '');
    setStyleNo(r.styleNo || '');
    setMainCategory(r.mainCategory || '');
    setSubCategory(r.subCategory || '');
    setConstructionType(r.constructionType || '');
    setSampleTypes(r.sampleTypes || []);
    setColorRows(
      r.colorMatrix && r.colorMatrix.length > 0
        ? r.colorMatrix.map((c: any, i: number) => ({ id: String(i + 1), color: c.color, size: c.size, qty: String(c.qty) }))
        : [{ id: '1', color: '', size: '', qty: '' }]
    );
    setTechpack(r.techpack || '');
    setPattern(r.pattern || []);
    setFabricEta(r.fabricEta || '');
    setTrimEta(r.trimEta || '');
    setOriginalSample(!!r.originalSample);
    setOriginalSampleEta(r.originalSampleEta || '');
    setFiles(r.files || []);
    setBuyerDate(r.buyerDate || '');
    setInternalDate(r.internalDate || '');
    // `r.remark` là tên trường cũ — vẫn đọc để record tạo trước đây không mất ghi chú.
    setMerRemark(r.merRemark || r.remark || '');
    const roomVal = r.sampleRoom || '';
    const isSubcon = roomVal && (roomVal.startsWith('SUB') || SAMPLE_ROOMS.some(sr => sr.startsWith('SUB')));
    if (isSubcon && !SAMPLE_ROOMS.includes(roomVal)) {
      setSampleRoom('SUB Other');
      setCustomSubcon(roomVal);
    } else {
      setSampleRoom(roomVal);
      setCustomSubcon('');
    }
  };

  const handleSaveDraft = () => message.info('Draft saved');

  const buildPayload = () => ({
    brand: brand === 'OTHER' ? customBrand : brand,
    season, styleNo,
    sampleRoom: customSubcon || sampleRoom || 'YIC ONE',
    inCharge: inChargeName,
    office: userOffice,
    buyerDate, fabricEta, trimEta,
    smvRequested: requestScope.includes('SMV'),
    smvUploaded: false,
    patternAssigned: requestScope.includes('Pattern'),
    patternUploaded: false,
    garmentType, pattern, originalSample, originalSampleEta, files, internalDate, requestScope,
    merRemark,
    mainCategory, subCategory, constructionType, code: codeDisplay, sampleTypes,
    colorMatrix: colorRows.map((r) => ({ color: r.color, size: r.size, qty: Number(r.qty) || 0 })),
  });

  const handleSubmit = async () => {
    const payload = buildPayload();
    let id: string;
    if (editId) {
      const existing = await getRequest(editId);
      await saveRequest({ ...(existing as SampleRequest), ...(payload as any), id: editId });
      id = editId;
    } else {
      id = await createRequest(payload as any);
    }
    setRequestId(id);
    message.success(`Request ${id} ${editId ? 'updated' : 'submitted'}.`);
    setTimeout(() => router.push(`/requests/${id}`), 900);
  };

  const toggleSampleType = (label: string) => setSampleTypes(sampleTypes.includes(label) ? [] : [label]);
  const addColorRow = () => setColorRows([...colorRows, { id: Date.now().toString(), color: '', size: '', qty: '' }]);
  const updateColorRow = (id: string, field: string, value: string) =>
    setColorRows(colorRows.map((r) => (r.id === id ? { ...r, [field]: value } : r)));
  const removeColorRow = (id: string) => { if (colorRows.length > 1) setColorRows(colorRows.filter((r) => r.id !== id)); };

  const toDate = (v: string) => (v ? dayjs(v) : null);

  return (
    <Layout title={editId ? 'Edit Request' : fromId ? 'Duplicate Request' : 'New Request'} subtitle="Sample Development">
      <div className="mx-auto max-w-6xl px-8 lg:px-16 py-12">
        <div className="flex items-center justify-between mb-10">
          <h2 className="text-lg font-semibold text-gray-900">{editId ? `Edit ${editId}` : fromId ? `Duplicate from ${fromId}` : 'Sample Request'}</h2>
          <Space>
            <Button onClick={handleSaveDraft}>Save Draft</Button>
            <Button type="primary" onClick={handleSubmit}>{editId ? 'Update Request' : 'Submit Request'}</Button>
          </Space>
        </div>

        <div className="flex gap-16">
          <aside className="w-44 shrink-0">
            <SectionNav />
          </aside>

          <div className="flex-1 min-w-0 space-y-10">
        {/* Section 01 — Information */}
        <Card id="information" size="small" className="border-0 shadow-sm scroll-mt-12" styles={{ body: { padding: 48 } }}>
          <div className="mb-6">
            <p className="text-xs font-semibold text-teal-600 uppercase tracking-widest mb-2">Section 01</p>
            <h2 className="text-2xl font-bold text-gray-900">Information</h2>
          </div>
          <div className="border-t border-gray-200" />

          <div>
            <Field label="Sample form">
              <Radio.Group value={garmentType} onChange={(e) => setGarmentType(e.target.value)}
                options={[{ label: 'Mock-up', value: 'Mock-up' }, { label: 'Whole garment', value: 'Whole garment' }]} />
            </Field>
            <Field label="Request scope" required>
              <Checkbox.Group value={requestScope} onChange={(v) => setRequestScope(v as string[])}
                options={REQUEST_SCOPE_OPTIONS.map((o) => ({ label: o, value: o }))} />
            </Field>
            {requestScope.includes('Sample') && (
              <>
                <Field label="Sample room" required>
                  <Select value={sampleRoom || undefined} onChange={setSampleRoom} placeholder="Select sample room…" style={{ width: '100%', maxWidth: 440 }}
                    options={SAMPLE_ROOMS.map((r) => ({ label: r, value: r }))} />
                </Field>
                {(sampleRoom && sampleRoom === 'SUB Other') && (
                  <Field label="Subcon name" required>
                    <Input value={customSubcon} onChange={(e) => setCustomSubcon(e.target.value)} placeholder="Enter subcon name…" style={{ width: '100%', maxWidth: 440 }} />
                  </Field>
                )}
              </>
            )}
            <Field label="Brand" required>
              <Select showSearch value={brand || undefined} onChange={setBrand} placeholder="Select brand…" style={{ width: '100%', maxWidth: 440 }}
                options={BRANDS.map((b) => ({ label: b, value: b }))} />
            </Field>
            {brand === 'OTHER' && (
              <Field label="Brand name" required>
                <Input value={customBrand} onChange={(e) => setCustomBrand(e.target.value)} placeholder="Enter brand name…" style={{ width: '100%', maxWidth: 440 }} />
              </Field>
            )}
            <Field label="Season" required hint="For example: 26SS, 27FW">
              <Input value={season} onChange={(e) => setSeason(e.target.value)} placeholder="26SS" style={{ width: '100%', maxWidth: 280 }} />
            </Field>
            <Field label="Style No." required>
              <Input value={styleNo} onChange={(e) => setStyleNo(e.target.value)} placeholder="e.g. YIC-2607-014" style={{ width: '100%', maxWidth: 440 }} />
            </Field>
            <Field label="Main category" required>
              <Select value={mainCategory || undefined} onChange={(v) => { setMainCategory(v); setSubCategory(''); }} placeholder="Select…" style={{ width: '100%', maxWidth: 440 }}
                options={MAIN_CATEGORIES.map((c) => ({ label: c, value: c }))} />
            </Field>
            <Field label="Sub category" required>
              {isOtherCategory ? (
                <Input value={subCategory} onChange={(e) => setSubCategory(e.target.value)} placeholder="Describe the sub category" style={{ width: '100%', maxWidth: 440 }} />
              ) : mainCategory ? (
                <Select value={subCategory || undefined} onChange={setSubCategory} placeholder="Select…" style={{ width: '100%', maxWidth: 440 }}
                  options={subCategoryOptions.map((s) => ({ label: s, value: s }))} />
              ) : (
                <span className="text-xs text-gray-500">Select a main category first.</span>
              )}
            </Field>
            <Field label="Construction type" required>
              <Select showSearch value={constructionType || undefined} onChange={setConstructionType} placeholder="Select…" style={{ width: '100%', maxWidth: 440 }}
                options={CONSTRUCTION_TYPES.map((t) => ({ label: t, value: t }))} />
            </Field>
            <Field label="Code">
              <Space><Tag color="green" style={{ fontWeight: 700 }}>{codeDisplay}</Tag>
                <span className="text-xs text-gray-600">{constructionType ? constructionType : 'Select a construction type to generate a code.'}</span>
              </Space>
            </Field>
          </div>

          <Field label="Sample type" required>
            <div className="space-y-2">
              {SAMPLE_TYPE_GROUPS.map((group) => (
                <div key={group.name}>
                  <p className="text-xs font-bold uppercase tracking-wide text-gray-600 mb-1">{group.name}</p>
                  <Space wrap size={[4, 4]} >
                    {group.items.map((item) => (
                      <CheckableTag className = "border border-gray-300 rounded" key={item} checked={sampleTypes.includes(item)} onChange={() => toggleSampleType(item)}>{item}</CheckableTag>
                    ))}
                  </Space>
                </div>
              ))}
            </div>
          </Field>
          <Field label="Color matrix" required>
            <div className="space-y-2">
                {colorRows.map((row) => (
                  <Space key={row.id} align="center" style={{ width: '100%' }}>
                    <Input value={row.color} onChange={(e) => updateColorRow(row.id, 'color', e.target.value)} placeholder="e.g. Ivory" style={{ width: 180 }} />
                    <Select value={row.size || undefined} onChange={(v) => updateColorRow(row.id, 'size', v)} placeholder="Size" style={{ width: 90 }}
                      options={SIZES.map((s) => ({ label: s, value: s }))} />
                    <InputNumber min={0} value={row.qty ? Number(row.qty) : null} onChange={(v) => updateColorRow(row.id, 'qty', v == null ? '' : String(v))} placeholder="Qty" style={{ width: 90 }} />
                    {colorRows.length > 1 && <Button type="text" danger icon={<DeleteOutlined />} onClick={() => removeColorRow(row.id)} />}
                  </Space>
                ))}
                <Button type="dashed" icon={<PlusOutlined />} onClick={addColorRow}>Add row</Button>
              </div>
            </Field>
        </Card>

        {/* Section 02 — Materials & Docs */}
        <Card id="materials" size="small" className="border-0 shadow-sm scroll-mt-12" styles={{ body: { padding: 48 } }}>
          <div className="mb-6">
            <p className="text-xs font-semibold text-teal-600 uppercase tracking-widest mb-2">Section 02</p>
            <h2 className="text-2xl font-bold text-gray-900">Materials & Docs</h2>
          </div>
          <div className="border-t border-gray-200" />

          <div>
            <Field label="Techpack / Worksheet" required>
              <Radio.Group value={techpack} onChange={(e) => setTechpack(e.target.value)}
                options={[{ label: 'Ready', value: 'Ready' }, { label: 'Not available', value: 'Not available' }]} />
            </Field>
            <Field label="Pattern" required>
              <Checkbox.Group value={pattern} onChange={(v) => setPattern(v as string[])}
                options={PATTERN_OPTIONS.map((o) => ({ label: o, value: o }))} />
            </Field>
            <Field label="Fabric ETA" required>
              <DatePicker value={toDate(fabricEta)} onChange={(d) => setFabricEta(d ? d.format('YYYY-MM-DD') : '')} style={{ width: 200 }} />
            </Field>
            <Field label="Trim ETA" required>
              <DatePicker value={toDate(trimEta)} onChange={(d) => setTrimEta(d ? d.format('YYYY-MM-DD') : '')} style={{ width: 200 }} />
            </Field>
            <Field label="Original sample">
              <Checkbox checked={originalSample} onChange={(e) => setOriginalSample(e.target.checked)}>Available</Checkbox>
            </Field>
            {originalSample && (
              <Field label="Original sample ETA">
                <DatePicker value={toDate(originalSampleEta)} onChange={(d) => setOriginalSampleEta(d ? d.format('YYYY-MM-DD') : '')} style={{ width: 200 }} />
              </Field>
            )}
            <Field label="Attach files">
              <div style={{ maxWidth: 440 }}>
                <Upload.Dragger
                  multiple
                  fileList={files.map((name, i) => ({ uid: String(i), name, status: 'done' as const }))}
                  beforeUpload={(file) => {
                    setFiles((prev) => [...prev, file.name]);
                    return false;
                  }}
                  onRemove={(file) => {
                    setFiles((prev) => prev.filter((_, idx) => String(idx) !== file.uid));
                  }}
                >
                  <p className="ant-upload-drag-icon">
                    <InboxOutlined />
                  </p>
                  <p className="ant-upload-text">Click or drag files to this area to upload</p>
                  <p className="ant-upload-hint">Multiple files supported</p>
                </Upload.Dragger>
              </div>
            </Field>
          </div>
        </Card>

        {/* Section 03 — Additional Information */}
        <Card id="additional" size="small" className="border-0 shadow-sm scroll-mt-12" styles={{ body: { padding: 48 } }}>
          <div className="mb-6">
            <p className="text-xs font-semibold text-teal-600 uppercase tracking-widest mb-2">Section 03</p>
            <h2 className="text-2xl font-bold text-gray-900">Additional Information</h2>
          </div>
          <div className="border-t border-gray-200" />

          <div>
            <Field label="In-charge" hint="From your user profile.">
              <Input value={inChargeName} disabled style={{ width: '100%', maxWidth: 280 }} />
            </Field>
            <Field label="Office" hint="From your user profile.">
              <Input value={userOffice} disabled style={{ width: '100%', maxWidth: 280 }} />
            </Field>
            <Field label="Buyer's requested date" required>
              <DatePicker value={toDate(buyerDate)} onChange={(d) => setBuyerDate(d ? d.format('YYYY-MM-DD') : '')} style={{ width: 200 }} />
            </Field>
            <Field label="Internal requested date" required>
              <DatePicker value={toDate(internalDate)} onChange={(d) => setInternalDate(d ? d.format('YYYY-MM-DD') : '')} style={{ width: 200 }} />
            </Field>
            {/* Ghi chú duy nhất của MER. Remark riêng của Pattern/SMV/Sample do chính
                phòng đó soạn ở trang chi tiết, MER không ghi vào. */}
            <Field label="Remark" hint="Visible to every department (read-only for them).">
              <div style={{ maxWidth: 760 }}>
                <RichTextEditor value={merRemark} onChange={setMerRemark} placeholder="Notes for the departments working on this request" />
              </div>
            </Field>
          </div>
        </Card>

            <div className="flex justify-end gap-2 pt-2">
              <Button onClick={handleSaveDraft}>Save Draft</Button>
              <Button type="primary" onClick={handleSubmit}>{editId ? 'Update Request' : 'Submit Request'}</Button>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}

export default function NewRequest() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-gray-50" />}>
      <NewRequestForm />
    </Suspense>
  );
}
