'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import dayjs from 'dayjs';
import {
  App, Card, Input, InputNumber, Select, Radio, Checkbox, DatePicker, Button, Tag, Space, Upload, Cascader,
} from 'antd';
import { DeleteOutlined, PlusOutlined, InboxOutlined } from '@ant-design/icons';
import Layout from '@/components/Layout';
import RichTextEditor from '@/components/RichTextEditor';
import { useSession } from '@/lib/hooks/useSession';
import { useI18n } from '@/lib/i18n/context';
import { getRequestById as getRequest, createRequest, updateRequest as saveRequest, getFormOptions, type FormOptions } from '@/lib/api';
import type { SampleRequest } from '@/lib/domain/types';
import { can } from '@/lib/domain/permissions';
import { isSubconRoom, parseCost } from '@/lib/domain/utils';

// Ô tiền cho gõ cả , và . — giữ nguyên chuỗi người dùng nhập, chỉ lọc ký tự lạ.
const sanitizeMoney = (v: string) => v.replace(/[^0-9.,]/g, '');

// Chiều rộng chuẩn cho MỌI ô nhập text/select (đồng nhất một nguồn).
// Ngoại lệ (không dùng): DatePicker, Upload, và RichTextEditor cho remark.
const INPUT_W: React.CSSProperties = { width: '100%', maxWidth: 440 };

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

/**
 * Brand chỉ là "cờ" chứ không phải tên brand thật: chọn xong phải nhập tên brand,
 * và lưu vào record dưới dạng "<tên brand> <cờ>" (vd "Nike ODM", "Nike YIC").
 * 'OTHER' cũng bắt nhập tên nhưng lưu đúng tên, không có hậu tố.
 */
const SUFFIX_BRANDS = ['ODM', 'YIC'];
const suffixOf = (brandVal: string) => SUFFIX_BRANDS.find((s) => brandVal === s || brandVal.endsWith(` ${s}`));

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
    return () => observer.disconnect();
  }, []);
}

function NewRequestForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editId = searchParams.get('id');
  const fromId = searchParams.get('from');
  const sourceId = editId || fromId; // id dùng để prefill (edit hoặc duplicate)
  const { session, loaded: sessionLoaded } = useSession();
  const { message } = App.useApp();
  const { t } = useI18n();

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
  const [printCost, setPrintCost] = useState('');
  const [fabricTrimCost, setFabricTrimCost] = useState('');
  const [samplingCost, setSamplingCost] = useState('');
  const [requestCurrency, setRequestCurrency] = useState('VND');
  const [customBrand, setCustomBrand] = useState('');
  const [customSubcon, setCustomSubcon] = useState('');
  const [originalSampleEta, setOriginalSampleEta] = useState('');

  const subCategoryOptions = SUB_CATEGORY_MAP[mainCategory] || [];
  const isOtherCategory = mainCategory === 'Others';
  const brandSuffix = SUFFIX_BRANDS.includes(brand) ? brand : undefined;
  const isCustomBrandSelection = brand === 'OTHER' || !!brandSuffix || (!!brand && !BRANDS.includes(brand));
  // Brand lưu vào record: 'OTHER' lưu đúng tên đã nhập, brand-cờ lưu "<tên> <cờ>".
  const customBrandName = customBrand.trim();
  const resolvedBrand = !isCustomBrandSelection ? brand
    : brandSuffix ? (customBrandName ? `${customBrandName} ${brandSuffix}` : brandSuffix)
    : (customBrandName || brand);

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

  // Tổng chi phí = 3 hạng mục (cùng requestCurrency). Ô "Total cost" chỉ đọc.
  const costTotal = parseCost(printCost) + parseCost(fabricTrimCost)
    + (isSubconRoom(sampleRoom) ? parseCost(samplingCost) : 0);

  const codeDisplay = (() => {
    if (!constructionType) return '—';
    const gt = getGarmentType();
    if (!gt) return '—';
    const entry = CODE_MAP[constructionType];
    if (!entry || !entry[gt]) return '—';
    return entry[gt];
  })();

  // Chỉ role có quyền 'create' (Merchandiser, Sample Admin) mới vào được form —
  // khớp với điều kiện hiển thị nút "New Request" ở Header (can(role, 'create')).
  useEffect(() => {
    if (sessionLoaded && session && !can(session.role, 'create')) router.replace('/');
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
    // Record lưu brand-cờ dạng "<tên> ODM" / "<tên> YIC" → tách lại thành select cờ + ô tên brand.
    const brandVal = r.brand || '';
    const suffix = suffixOf(brandVal);
    if (suffix) {
      setBrand(suffix);
      setCustomBrand(brandVal === suffix ? '' : brandVal.slice(0, -(suffix.length + 1)));
    } else {
      setBrand(brandVal);
      setCustomBrand(brandVal && !BRANDS.includes(brandVal) ? brandVal : '');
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
    setPrintCost(r.printCost || '');
    setFabricTrimCost(r.fabricTrimCost || '');
    setSamplingCost(r.samplingCost || '');
    setRequestCurrency(r.requestCurrency || 'VND');
  };

  const handleSaveDraft = () => message.info(t('newRequest.msgDraftSaved'));

  const buildPayload = () => ({
    brand: resolvedBrand,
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
    merRemark, smvRemark, patternRemark, sampleRemark,
    printCost, fabricTrimCost,
    samplingCost: isSubconRoom(sampleRoom) ? samplingCost : '',
    requestCurrency,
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
    message.success(t(editId ? 'newRequest.msgUpdated' : 'newRequest.msgSubmitted', { id }));
    setTimeout(() => router.push(`/requests/${id}`), 900);
  };

  const addColorRow = () => setColorRows([...colorRows, { id: Date.now().toString(), color: '', size: '', qty: '' }]);
  const updateColorRow = (id: string, field: string, value: string) =>
    setColorRows(colorRows.map((r) => (r.id === id ? { ...r, [field]: value } : r)));
  const removeColorRow = (id: string) => { if (colorRows.length > 1) setColorRows(colorRows.filter((r) => r.id !== id)); };

  const toDate = (v: string) => (v ? dayjs(v) : null);

  return (
    <Layout title={editId ? t('newRequest.titleEdit') : fromId ? t('newRequest.titleDuplicate') : t('newRequest.titleNew')} subtitle={t('common.subtitle')}>
      <div className="mx-auto max-w-6xl px-8 lg:px-16 py-12">
        <div className="flex items-center justify-between mb-10">
          <h2 className="text-lg font-semibold text-gray-900">{editId ? t('newRequest.headingEdit', { id: editId }) : fromId ? t('newRequest.headingDuplicate', { id: fromId }) : t('newRequest.headingNew')}</h2>
          <Space>
            <Button onClick={handleSaveDraft}>{t('newRequest.saveDraft')}</Button>
            <Button type="primary" onClick={handleSubmit}>{editId ? t('newRequest.update') : t('newRequest.submit')}</Button>
          </Space>
        </div>

        <div className="flex gap-16">
          <div className="flex-1 min-w-0 space-y-10">
        {/* Section 01 — Information */}
        <Card id="information" size="small" className="border-0 shadow-sm scroll-mt-12" styles={{ body: { padding: 48 } }}>
          <div className="mb-6">
            <p className="text-xs font-semibold text-teal-600 uppercase tracking-widest mb-2">{t('newRequest.section', { n: 1 })}</p>
            <h2 className="text-2xl font-bold text-gray-900">{t('newRequest.secInformation')}</h2>
          </div>
          <div className="border-t border-gray-200" />

          <div>
            <Field label={t('newRequest.sampleForm')}>
              <Radio.Group value={garmentType} onChange={(e) => setGarmentType(e.target.value)}
                options={[{ label: t('newRequest.optMockup'), value: 'Mock-up' }, { label: t('newRequest.optWholeGarment'), value: 'Whole garment' }]} />
            </Field>
            <Field label={t('newRequest.requestScope')} required>
              <Checkbox.Group value={requestScope} onChange={(v) => setRequestScope(v as string[])}
                options={REQUEST_SCOPE_OPTIONS.map((o) => ({ label: o, value: o }))} />
            </Field>
            {requestScope.includes('Sample') && (
              <>
                <Field label={t('newRequest.sampleRoom')} required>
                  <Select showSearch value={sampleRoom || undefined} onChange={setSampleRoom} placeholder={t('newRequest.phSampleRoom')} style={INPUT_W}
                    options={sortSampleRooms(SAMPLE_ROOMS).map((r) => ({ label: r, value: r }))} />
                </Field>
                {(sampleRoom && sampleRoom === 'SUB Other') && (
                  <Field label={t('newRequest.subconName')} required>
                    <Input value={customSubcon} onChange={(e) => setCustomSubcon(e.target.value)} placeholder={t('newRequest.phSubcon')} style={INPUT_W} />
                  </Field>
                )}
                {/* Chi phí tách 3 hạng mục, dùng chung một loại tiền. Tổng là ô chỉ đọc. */}
                <Field label={t('newRequest.currency')}>
                  <Select showSearch value={requestCurrency} onChange={setRequestCurrency} style={{ width: 110 }}
                    options={[
                      { label: 'EUR', value: 'EUR' },
                      { label: 'KRW', value: 'KRW' },
                      { label: 'VND', value: 'VND' },
                      { label: 'USD', value: 'USD' },
                    ]} />
                </Field>
                <Field label={t('newRequest.printCost')}>
                  <Input value={printCost} onChange={(e) => setPrintCost(sanitizeMoney(e.target.value))} placeholder={t('newRequest.phPrice')}
                    prefix={<span className="text-xs text-gray-400">{requestCurrency}</span>} inputMode="decimal" style={INPUT_W} />
                </Field>
                <Field label={t('newRequest.fabricTrimCost')}>
                  <Input value={fabricTrimCost} onChange={(e) => setFabricTrimCost(sanitizeMoney(e.target.value))} placeholder={t('newRequest.phPrice')}
                    prefix={<span className="text-xs text-gray-400">{requestCurrency}</span>} inputMode="decimal" style={INPUT_W} />
                </Field>
                {isSubconRoom(sampleRoom) && (
                  <Field label={t('newRequest.samplingCost')}>
                    <Input value={samplingCost} onChange={(e) => setSamplingCost(sanitizeMoney(e.target.value))} placeholder={t('newRequest.phPrice')}
                      prefix={<span className="text-xs text-gray-400">{requestCurrency}</span>} inputMode="decimal" style={INPUT_W} />
                  </Field>
                )}
                <Field label={t('newRequest.totalCost')}>
                  <Tag color="green" style={{ fontWeight: 700 }}>{requestCurrency} {costTotal.toLocaleString()}</Tag>
                </Field>
              </>
            )}
            <Field label={t('newRequest.brand')} required>
              <Select showSearch value={brand || undefined} onChange={setBrand} placeholder={t('newRequest.phBrand')} style={INPUT_W}
                options={alphaSentinelLast(BRANDS, [...SUFFIX_BRANDS, 'OTHER']).map((b) => ({ label: b, value: b }))} />
            </Field>
            {isCustomBrandSelection && (
              <Field label={t('newRequest.brandName')} required hint={brandSuffix ? t('newRequest.hintSuffixBrand', { suffix: brandSuffix }) : undefined}>
                <Input value={customBrand} onChange={(e) => setCustomBrand(e.target.value)} placeholder={t('newRequest.phBrandName')} style={INPUT_W} />
              </Field>
            )}
            <Field label={t('newRequest.season')} required hint={t('newRequest.hintSeason')}>
              <Space.Compact style={INPUT_W}>
                <Input value={seasonYear} onChange={(e) => setSeasonYear(e.target.value)} placeholder="26" maxLength={2} inputMode="numeric" style={{ width: 90 }} />
                <Select value={seasonTerm} onChange={setSeasonTerm} placeholder={t('newRequest.phSeasonTerm')} style={{ flex: 1 }}
                  options={[{ label: 'SS', value: 'SS' }, { label: 'FW', value: 'FW' }]} />
              </Space.Compact>
            </Field>
            <Field label={t('newRequest.styleNo')} required>
              <Input value={styleNo} onChange={(e) => setStyleNo(e.target.value)} placeholder={t('newRequest.phStyle')} style={INPUT_W} />
            </Field>
            <Field label={t('newRequest.mainCategory')} required>
              <Select showSearch value={mainCategory || undefined} onChange={(v) => { setMainCategory(v); setSubCategory(''); }} placeholder={t('newRequest.phSelect')} style={INPUT_W}
                options={alphaSentinelLast(MAIN_CATEGORIES, ['Others']).map((c) => ({ label: c, value: c }))} />
            </Field>
            <Field label={t('newRequest.subCategory')} required>
              {isOtherCategory ? (
                <Input value={subCategory} onChange={(e) => setSubCategory(e.target.value)} placeholder={t('newRequest.phSubCategory')} style={INPUT_W} />
              ) : mainCategory ? (
                <Select showSearch value={subCategory || undefined} onChange={setSubCategory} placeholder={t('newRequest.phSelect')} style={INPUT_W}
                  options={[...subCategoryOptions].sort((a, b) => a.localeCompare(b)).map((s) => ({ label: s, value: s }))} />
              ) : (
                <span className="text-xs text-gray-500">{t('newRequest.helperMainCategory')}</span>
              )}
            </Field>
            <Field label={t('newRequest.constructionType')} required>
              <Select showSearch value={constructionType || undefined} onChange={setConstructionType} placeholder={t('newRequest.phSelect')} style={INPUT_W}
                options={[...CONSTRUCTION_TYPES].sort((a, b) => a.localeCompare(b)).map((ct) => ({ label: ct, value: ct }))} />
            </Field>
            <Field label={t('newRequest.code')}>
              <Space><Tag color="green" style={{ fontWeight: 700 }}>{codeDisplay}</Tag>
                <span className="text-xs text-gray-600">{constructionType ? constructionType : t('newRequest.helperCode')}</span>
              </Space>
            </Field>
          </div>

          <Field label={t('newRequest.sampleType')} required>
            <Cascader
              style={INPUT_W}
              placeholder={t('newRequest.phSampleType')}
              allowClear
              showSearch={{ filter: (input, path) => path.some((o) => String(o.label).toLowerCase().includes(input.toLowerCase())) }}
              options={SAMPLE_TYPE_GROUPS.map((group) => ({
                value: group.name,
                label: group.name,
                children: group.items.map((item) => ({ value: item, label: item })),
              }))}
              value={(() => {
                const sel = sampleTypes[0];
                if (!sel) return [];
                const group = SAMPLE_TYPE_GROUPS.find((g) => g.items.includes(sel));
                return group ? [group.name, sel] : [];
              })()}
              onChange={(v) => setSampleTypes(v && v.length ? [String(v[v.length - 1])] : [])}
            />
          </Field>
          <Field label={t('newRequest.colorMatrix')} required>
            <div className="space-y-2">
                {colorRows.map((row) => (
                  <Space key={row.id} align="center" style={{ width: '100%' }}>
                    <Input value={row.color} onChange={(e) => updateColorRow(row.id, 'color', e.target.value)} placeholder={t('newRequest.phColor')} style={{ width: 230 }} />
                    <Select showSearch value={row.size || undefined} onChange={(v) => updateColorRow(row.id, 'size', v)} placeholder={t('newRequest.phSize')} style={{ width: 90 }}
                      options={SIZES.map((s) => ({ label: s, value: s }))} />
                    <InputNumber min={0} value={row.qty ? Number(row.qty) : null} onChange={(v) => updateColorRow(row.id, 'qty', v == null ? '' : String(v))} placeholder={t('newRequest.phQty')} style={{ width: 103 }} />
                    {colorRows.length > 1 && <Button type="text" danger icon={<DeleteOutlined />} onClick={() => removeColorRow(row.id)} />}
                  </Space>
                ))}
                <Button type="dashed" icon={<PlusOutlined />} onClick={addColorRow}>{t('newRequest.addRow')}</Button>
              </div>
            </Field>
        </Card>

        {/* Section 02 — Materials & Docs */}
        <Card id="materials" size="small" className="border-0 shadow-sm scroll-mt-12" styles={{ body: { padding: 48 } }}>
          <div className="mb-6">
            <p className="text-xs font-semibold text-teal-600 uppercase tracking-widest mb-2">{t('newRequest.section', { n: 2 })}</p>
            <h2 className="text-2xl font-bold text-gray-900">{t('newRequest.secMaterials')}</h2>
          </div>
          <div className="border-t border-gray-200" />

          <div>
            <Field label={t('newRequest.patternScope')} required>
              <Checkbox.Group value={patternScope} onChange={(v) => setPatternScope(v as string[])}
                options={PATTERN_OPTIONS.map((o) => ({ label: o, value: o }))} />
            </Field>
            <Field label={t('newRequest.techpack')} required>
              <DatePicker value={toDate(techpack)} onChange={(d) => setTechpack(d ? d.format('YYYY-MM-DD') : '')} style={{ width: 200 }} />
            </Field>
            <Field label={t('newRequest.fabricDeliveryDate')} required>
              <DatePicker value={toDate(fabricEta)} onChange={(d) => setFabricEta(d ? d.format('YYYY-MM-DD') : '')} style={{ width: 200 }} />
              <p className="text-xs text-gray-400 italic mb-2">{t('newRequest.hintFabricDate')}</p>
            </Field>
            <Field label={t('newRequest.trimDeliveryDate')} required>
              <DatePicker value={toDate(trimEta)} onChange={(d) => setTrimEta(d ? d.format('YYYY-MM-DD') : '')} style={{ width: 200 }} />
              <p className="text-xs text-gray-400 italic mb-2">{t('newRequest.hintTrimDate')}</p>
            </Field>
            <Field label={t('newRequest.pattern')} required>
              <Radio.Group value={pattern} onChange={(e) => setPattern(e.target.value)}
                options={[{ label: t('newRequest.optAvailable'), value: true }, { label: t('newRequest.optNotAvailable'), value: false }]} />
            </Field>
            <Field label={t('newRequest.referenceSample')}>
              <Radio.Group value={originalSample} onChange={(e) => setOriginalSample(e.target.value)}
                options={[{ label: t('newRequest.optAvailable'), value: true }, { label: t('newRequest.optNotAvailable'), value: false }]} />
            </Field>
            {originalSample && (
              <Field label={t('newRequest.referenceSampleDate')} required>
                <DatePicker value={toDate(originalSampleEta)} onChange={(d) => setOriginalSampleEta(d ? d.format('YYYY-MM-DD') : '')} style={{ width: 200 }} />
                <p className="text-xs text-gray-400 italic mb-2">{t('newRequest.hintRefSampleDate')}</p>
              </Field>
            )}
            <Field label={t('newRequest.attachFiles')}>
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
                  <p className="ant-upload-text">{t('newRequest.uploadText')}</p>
                  <p className="ant-upload-hint">{t('newRequest.uploadHint')}</p>
                </Upload.Dragger>
              </div>
            </Field>
          </div>
        </Card>

        {/* Section 03 — Additional Information */}
        <Card id="additional" size="small" className="border-0 shadow-sm scroll-mt-12" styles={{ body: { padding: 48 } }}>
          <div className="mb-6">
            <p className="text-xs font-semibold text-teal-600 uppercase tracking-widest mb-2">{t('newRequest.section', { n: 3 })}</p>
            <h2 className="text-2xl font-bold text-gray-900">{t('newRequest.secAdditional')}</h2>
          </div>
          <div className="border-t border-gray-200" />

          <div>
            <Field label={t('newRequest.inCharge')} hint={t('newRequest.hintProfile')}>
              <Input value={inChargeName} disabled style={INPUT_W} />
            </Field>
            <Field label={t('newRequest.office')} hint={t('newRequest.hintProfile')}>
              <Input value={userOffice} disabled style={INPUT_W} />
            </Field>
            <Field label={t('newRequest.deliveryToMer')} required>
              <DatePicker value={toDate(internalDate)} onChange={(d) => setInternalDate(d ? d.format('YYYY-MM-DD') : '')} style={{ width: 200 }} />
              <p className="text-xs text-gray-400 italic mb-2">{t('newRequest.hintMerDate')}</p>
            </Field>
            <Field label={t('newRequest.deliveryToBuyer')} required>
              <DatePicker value={toDate(buyerDate)} onChange={(d) => setBuyerDate(d ? d.format('YYYY-MM-DD') : '')} style={{ width: 200 }} />
              <p className="text-xs text-gray-400 italic mb-2">{t('newRequest.hintBuyerDate')}</p>
            </Field>
            <Field label={t('newRequest.generalRemark')} hint={t('newRequest.hintGeneralRemark')}>
              <div style={{ maxWidth: 760 }}>
                <RichTextEditor value={merRemark} onChange={setMerRemark} placeholder={t('newRequest.phGeneralRemark')} />
              </div>
            </Field>
            {requestScope.includes('SMV') && (
              <Field label={t('newRequest.remarkToSmv')} hint={t('newRequest.hintRemarkSmv')}>
                <div style={{ maxWidth: 760 }}>
                  <RichTextEditor value={smvRemark} onChange={setSmvRemark} placeholder={t('newRequest.phSmvNotes')} />
                </div>
              </Field>
            )}
            {requestScope.includes('Pattern') && (
              <Field label={t('newRequest.remarkToPattern')} hint={t('newRequest.hintRemarkPattern')}>
                <div style={{ maxWidth: 760 }}>
                  <RichTextEditor value={patternRemark} onChange={setPatternRemark} placeholder={t('newRequest.phPatternNotes')} />
                </div>
              </Field>
            )}
            {requestScope.includes('Sample') && (
              <Field label={t('newRequest.remarkToSample')} hint={t('newRequest.hintRemarkSample')}>
                <div style={{ maxWidth: 760 }}>
                  <RichTextEditor value={sampleRemark} onChange={setSampleRemark} placeholder={t('newRequest.phSampleNotes')} />
                </div>
              </Field>
            )}


          </div>
        </Card>

            <div className="flex justify-end gap-2 pt-2">
              <Button onClick={handleSaveDraft}>{t('newRequest.saveDraft')}</Button>
              <Button type="primary" onClick={handleSubmit}>{editId ? t('newRequest.update') : t('newRequest.submit')}</Button>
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
