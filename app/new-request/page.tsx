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

// Alphabetical, but keep given sentinel values pinned at the end.
const alphaSentinelLast = (list: string[], last: string[] = []) => {
  const rest = list.filter((x) => !last.includes(x)).sort((a, b) => a.localeCompare(b));
  const tail = last.filter((x) => list.includes(x));
  return [...rest, ...tail];
};

// Keep non-SUB (YIC/local) rooms first in their original order, then SUB rooms
// alphabetical with "SUB Other" pinned last.
const sortSampleRooms = (rooms: string[]) => {
  const head = rooms.filter((r) => !r.startsWith('SUB'));
  const sub = alphaSentinelLast(rooms.filter((r) => r.startsWith('SUB')), ['SUB Other']);
  return [...head, ...sub];
};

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
  const [patternScope, setPatternScope] = useState<string[]>([]);
  const [fabricEta, setFabricEta] = useState('');
  const [trimEta, setTrimEta] = useState('');
  const [originalSample, setOriginalSample] = useState(false);
  const [files, setFiles] = useState<string[]>([]);
  const [buyerDate, setBuyerDate] = useState('');
  const [internalDate, setInternalDate] = useState('');
  const [merRemark, setMerRemark] = useState('');
  const [smvRemark, setSmvRemark] = useState('');
  const [patternRemark, setPatternRemark] = useState('');
  const [sampleRemark, setSampleRemark] = useState('');
  const [sampleRoom, setSampleRoom] = useState('');
  const [requestCost, setRequestCost] = useState('');
  const [requestCurrency, setRequestCurrency] = useState('VND');
  const [customBrand, setCustomBrand] = useState('');
  const [customSubcon, setCustomSubcon] = useState('');
  const [originalSampleEta, setOriginalSampleEta] = useState('');

  const subCategoryOptions = SUB_CATEGORY_MAP[mainCategory] || [];
  const isOtherCategory = mainCategory === 'Others';

  // Season được lưu dạng chuỗi ghép "26SS"; tách ra năm (2 số) + kỳ (SS/FW) cho 2 control.
  const seasonYear = season.replace(/\D/g, '').slice(0, 2);
  const seasonTerm = /FW$/i.test(season) ? 'FW' : /SS$/i.test(season) ? 'SS' : undefined;
  const setSeasonYear = (y: string) => setSeason(`${y.replace(/\D/g, '').slice(0, 2)}${seasonTerm ?? ''}`);
  const setSeasonTerm = (tm: string) => setSeason(`${seasonYear}${tm}`);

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
    setBrand(brandVal);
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
    setTechpack(r.techpack && dayjs(r.techpack).isValid() ? r.techpack : '');
    setPattern(r.pattern || []);
    setPatternScope(r.patternScope || []);
    setFabricEta(r.fabricEta || '');
    setTrimEta(r.trimEta || '');
    setOriginalSample(!!r.originalSample);
    setOriginalSampleEta(r.originalSampleEta || '');
    setFiles(r.files || []);
    setBuyerDate(r.buyerDate || '');
    setInternalDate(r.internalDate || '');
    // `r.remark` là tên trường cũ — vẫn đọc để record tạo trước đây không mất ghi chú.
    setMerRemark(r.merRemark || r.remark || '');
    setSmvRemark(r.smvRemark || '');
    setPatternRemark(r.patternRemark || '');
    setSampleRemark(r.sampleRemark || '');
    const roomVal = r.sampleRoom || '';
    const isSubcon = roomVal && (roomVal.startsWith('SUB') || SAMPLE_ROOMS.some(sr => sr.startsWith('SUB')));
    if (isSubcon && !SAMPLE_ROOMS.includes(roomVal)) {
      setSampleRoom('SUB Other');
      setCustomSubcon(roomVal);
    } else {
      setSampleRoom(roomVal);
      setCustomSubcon('');
    }
    setRequestCost(r.requestCost || '');
    setRequestCurrency(r.requestCurrency || 'VND');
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
    garmentType, pattern, patternScope, originalSample, originalSampleEta, files, internalDate, requestScope,
    merRemark, smvRemark, patternRemark, sampleRemark, requestCost, requestCurrency,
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
                  <Select showSearch value={sampleRoom || undefined} onChange={setSampleRoom} placeholder="Select sample room…" style={{ width: '100%', maxWidth: 440 }}
                    options={sortSampleRooms(SAMPLE_ROOMS).map((r) => ({ label: r, value: r }))} />
                </Field>
                {(sampleRoom && sampleRoom === 'SUB Other') && (
                  <Field label="Subcon name" required>
                    <Input value={customSubcon} onChange={(e) => setCustomSubcon(e.target.value)} placeholder="Enter subcon name…" style={{ width: '100%', maxWidth: 440 }} />
                  </Field>
                )}
                <Field label="Request cost">
                  <Space.Compact style={{ width: '100%', maxWidth: 440 }}>
                    <Select showSearch value={requestCurrency} onChange={setRequestCurrency} style={{ width: 110 }}
                      options={[
                        { label: 'KRW', value: 'KRW' },
                        { label: 'VND', value: 'VND' },
                        { label: 'USD', value: 'USD' },
                      ]} />
                    <Input value={requestCost} onChange={(e) => setRequestCost(e.target.value.replace(/[^0-9.,]/g, ''))} placeholder="Enter price…" inputMode="decimal" />
                  </Space.Compact>
                </Field>
              </>
            )}
            <Field label="Brand" required>
              <Select showSearch value={brand || undefined} onChange={setBrand} placeholder="Select brand…" style={{ width: '100%', maxWidth: 440 }}
                options={alphaSentinelLast(BRANDS, ['OTHER']).map((b) => ({ label: b, value: b }))} />
            </Field>
            {brand === 'OTHER' && (
              <Field label="Brand name" required>
                <Input value={customBrand} onChange={(e) => setCustomBrand(e.target.value)} placeholder="Enter brand name…" style={{ width: '100%', maxWidth: 440 }} />
              </Field>
            )}
            <Field label="Season" required hint="For example: 26 + SS">
              <Space.Compact style={{ width: '100%', maxWidth: 280 }}>
                <Input value={seasonYear} onChange={(e) => setSeasonYear(e.target.value)} placeholder="26" maxLength={2} inputMode="numeric" style={{ width: 90 }} />
                <Select value={seasonTerm} onChange={setSeasonTerm} placeholder="SS / FW" style={{ flex: 1 }}
                  options={[{ label: 'SS', value: 'SS' }, { label: 'FW', value: 'FW' }]} />
              </Space.Compact>
            </Field>
            <Field label="Style No." required>
              <Input value={styleNo} onChange={(e) => setStyleNo(e.target.value)} placeholder="e.g. YIC-2607-014" style={{ width: '100%', maxWidth: 440 }} />
            </Field>
            <Field label="Main category" required>
              <Select showSearch value={mainCategory || undefined} onChange={(v) => { setMainCategory(v); setSubCategory(''); }} placeholder="Select…" style={{ width: '100%', maxWidth: 440 }}
                options={alphaSentinelLast(MAIN_CATEGORIES, ['Others']).map((c) => ({ label: c, value: c }))} />
            </Field>
            <Field label="Sub category" required>
              {isOtherCategory ? (
                <Input value={subCategory} onChange={(e) => setSubCategory(e.target.value)} placeholder="Describe the sub category" style={{ width: '100%', maxWidth: 440 }} />
              ) : mainCategory ? (
                <Select showSearch value={subCategory || undefined} onChange={setSubCategory} placeholder="Select…" style={{ width: '100%', maxWidth: 440 }}
                  options={[...subCategoryOptions].sort((a, b) => a.localeCompare(b)).map((s) => ({ label: s, value: s }))} />
              ) : (
                <span className="text-xs text-gray-500">Select a main category first.</span>
              )}
            </Field>
            <Field label="Construction type" required>
              <Select showSearch value={constructionType || undefined} onChange={setConstructionType} placeholder="Select…" style={{ width: '100%', maxWidth: 440 }}
                options={[...CONSTRUCTION_TYPES].sort((a, b) => a.localeCompare(b)).map((t) => ({ label: t, value: t }))} />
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
                    <Select showSearch value={row.size || undefined} onChange={(v) => updateColorRow(row.id, 'size', v)} placeholder="Size" style={{ width: 90 }}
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
              <DatePicker value={toDate(techpack)} onChange={(d) => setTechpack(d ? d.format('YYYY-MM-DD') : '')} style={{ width: 200 }} />
            </Field>
            <Field label="Pattern">
              <Radio.Group value={pattern} onChange={(e) => setPattern(e.target.value)}
                options={[{ label: 'Available', value: true }, { label: 'Not available', value: false }]} />
            </Field>
            <Field label="Pattern Scope" required>
              <Checkbox.Group value={patternScope} onChange={(v) => setPatternScope(v as string[])}
                options={PATTERN_OPTIONS.map((o) => ({ label: o, value: o }))} />
            </Field>
            <Field label="Fabric Delivery Date" required>
              <DatePicker value={toDate(fabricEta)} onChange={(d) => setFabricEta(d ? d.format('YYYY-MM-DD') : '')} style={{ width: 200 }} />
              <p className="text-xs text-gray-400 italic mb-2">This is the date when the fabric is expected to be delivered to the sample room.</p>
            </Field>
            <Field label="Trim Delivery Date" required>
              <DatePicker value={toDate(trimEta)} onChange={(d) => setTrimEta(d ? d.format('YYYY-MM-DD') : '')} style={{ width: 200 }} />
              <p className="text-xs text-gray-400 italic mb-2">This is the date when the trim is expected to be delivered to the sample room.</p>
            </Field>
            <Field label="Reference Sample">
              <Radio.Group value={originalSample} onChange={(e) => setOriginalSample(e.target.value)}
                options={[{ label: 'Available', value: true }, { label: 'Not available', value: false }]} />
            </Field>
            {originalSample && (
              <Field label="Reference Sample Delivery Date" required>
                <DatePicker value={toDate(originalSampleEta)} onChange={(d) => setOriginalSampleEta(d ? d.format('YYYY-MM-DD') : '')} style={{ width: 200 }} />
                <p className="text-xs text-gray-400 italic mb-2">This is the date when the reference sample is expected to be delivered to the sample room.</p>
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
            <Field label="Delivery date to Merchandiser" required>
              <DatePicker value={toDate(internalDate)} onChange={(d) => setInternalDate(d ? d.format('YYYY-MM-DD') : '')} style={{ width: 200 }} />
              <p className="text-xs text-gray-400 italic mb-2">This is the date when the sample is expected to be delivered to the merchandiser.</p>
            </Field>
            <Field label="Delivery date to Buyer" required>
              <DatePicker value={toDate(buyerDate)} onChange={(d) => setBuyerDate(d ? d.format('YYYY-MM-DD') : '')} style={{ width: 200 }} />
              <p className="text-xs text-gray-400 italic mb-2">This is the date when merchandiser is expected to send the item out for delivery.</p>
            </Field>
            <Field label="General Remark" hint="Visible to every department (read-only for them).">
              <div style={{ maxWidth: 760 }}>
                <RichTextEditor value={merRemark} onChange={setMerRemark} placeholder="Notes for the departments working on this request" />
              </div>
            </Field>
            {requestScope.includes('SMV') && (
              <Field label="Remark to SMV" hint="Specific to SMV department (read-only for other departments).">
                <div style={{ maxWidth: 760 }}>
                  <RichTextEditor value={smvRemark} onChange={setSmvRemark} placeholder="Notes for the SMV department" />
                </div>
              </Field>
            )}
            {requestScope.includes('Pattern') && (
              <Field label="Remark to Pattern" hint="Specific to Pattern department (read-only for other departments).">
                <div style={{ maxWidth: 760 }}>
                  <RichTextEditor value={patternRemark} onChange={setPatternRemark} placeholder="Notes for the Pattern department" />
                </div>
              </Field>
            )}
            {requestScope.includes('Sample') && (
              <Field label="Remark to Sample" hint="Specific to Sample department (read-only for other departments).">
                <div style={{ maxWidth: 760 }}>
                  <RichTextEditor value={sampleRemark} onChange={setSampleRemark} placeholder="Notes for the Sample department" />
                </div>
              </Field>
            )}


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
