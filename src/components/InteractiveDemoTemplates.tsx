import {useState} from 'react';
import {
  Building2,
  Calculator,
  Calendar,
  Car,
  Check,
  Compass,
  HeartPulse,
  Home,
  LayoutGrid,
  MapPin,
  Ruler,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import type {BuiltinTemplateId, DeviceViewport} from '../types';

interface Props {
  templateId: BuiltinTemplateId;
  demoTitle: string;
  thumbnailUrl: string;
  viewport: DeviceViewport;
}

export function InteractiveDemoTemplates({templateId, demoTitle, thumbnailUrl, viewport}: Props) {
  if (templateId === 'builders') {
    return <BuildersDemoSite title={demoTitle} heroImage={thumbnailUrl} viewport={viewport} />;
  }
  if (templateId === 'healthcare') {
    return <HealthcareDemoSite title={demoTitle} heroImage={thumbnailUrl} viewport={viewport} />;
  }
  if (templateId === 'ecommerce') {
    return <EcommerceDemoSite title={demoTitle} heroImage={thumbnailUrl} viewport={viewport} />;
  }
  return <AutomotiveDemoSite title={demoTitle} heroImage={thumbnailUrl} viewport={viewport} />;
}

function BuildersDemoSite({
  title,
  heroImage,
  viewport,
}: {
  title: string;
  heroImage: string;
  viewport: DeviceViewport;
}) {
  const [activeTab, setActiveTab] = useState<'residences' | 'plans' | 'estimator' | 'visit'>('residences');
  const [selectedPlan, setSelectedPlan] = useState<'2bhk' | '3bhk' | 'penthouse'>('3bhk');
  const [downPaymentPct, setDownPaymentPct] = useState(20);
  const [tenureYears, setTenureYears] = useState(15);
  const [includeGst, setIncludeGst] = useState(true);
  const [visitDate, setVisitDate] = useState('Saturday · 10:30 AM');
  const [visitBooked, setVisitBooked] = useState(false);

  const isMobile = viewport === 'mobile' || viewport === 'mobile_app';
  const isMobileApp = viewport === 'mobile_app';

  const plans = {
    '2bhk': {short: '2 BHK', name: '2 BHK Garden Suite', sqft: 1280, facing: 'East Facing', baseLakhs: 86, avail: 6},
    '3bhk': {short: '3 BHK', name: '3 BHK Corner Residence', sqft: 1840, facing: 'North-East Corner', baseLakhs: 124, avail: 4},
    penthouse: {short: '4 BHK Sky', name: '4 BHK Sky Penthouse', sqft: 2950, facing: 'Panoramic South', baseLakhs: 215, avail: 2},
  };

  const current = plans[selectedPlan];
  const gstAmount = includeGst ? Math.round(current.baseLakhs * 0.05 * 10) / 10 : 0;
  const regAmount = includeGst ? Math.round(current.baseLakhs * 0.07 * 10) / 10 : 0;
  const totalLakhs = current.baseLakhs + gstAmount + regAmount;
  const loanPrincipal = totalLakhs * 100000 * (1 - downPaymentPct / 100);
  const monthlyRate = 8.65 / 12 / 100;
  const months = tenureYears * 12;
  const emi = Math.round(
    (loanPrincipal * monthlyRate * Math.pow(1 + monthlyRate, months)) /
      (Math.pow(1 + monthlyRate, months) - 1),
  );

  return (
    <div className="bg-white text-slate-900 min-h-full flex flex-col justify-between">
      <div>
        {/* Top Bar (Hidden tab bar in mobile_app since native bottom nav is shown) */}
        <div
          className={`border-b border-slate-200 px-4 ${
            isMobile ? 'py-3' : 'sm:px-6 py-4'
          } flex flex-wrap items-center justify-between gap-3 bg-white`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <Building2 className="w-5 h-5 text-amber-700 shrink-0" />
            <span className="font-display font-bold text-sm sm:text-base tracking-tight truncate">
              {title}
            </span>
          </div>
          {!isMobileApp && (
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg overflow-x-auto max-w-full">
              {(
                [
                  ['residences', 'Residences'],
                  ['plans', 'Floor Plans'],
                  ['estimator', 'Estimator'],
                  ['visit', 'Visit'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    activeTab === id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
        </div>

        {activeTab === 'residences' && (
          <div>
            <div className={`relative ${isMobile ? 'h-48' : 'h-64 sm:h-72'} overflow-hidden bg-slate-900`}>
              <img
                src={heroImage}
                alt={title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div
                className={`absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-transparent flex flex-col justify-end ${
                  isMobile ? 'p-4' : 'p-6 sm:p-8'
                } text-white`}
              >
                <p className="text-[11px] font-medium text-amber-300 tracking-wide mb-1">
                  RERA Approved · OMR South Corridor
                </p>
                <h2 className={`font-display font-bold max-w-xl ${isMobile ? 'text-lg leading-snug' : 'text-2xl sm:text-3xl'}`}>
                  Skyline Residences Crafted for Natural Light
                </h2>
                {!isMobile && (
                  <p className="text-sm text-slate-200 mt-2 max-w-lg">
                    18 floors of low-density corner apartments with landscaped podium gardens and zero shared walls.
                  </p>
                )}
              </div>
            </div>

            <div
              className={`grid ${
                isMobile ? 'grid-cols-1 divide-y' : 'grid-cols-3 divide-x'
              } divide-slate-200 border-b border-slate-200`}
            >
              <div className={isMobile ? 'p-4 flex items-center justify-between' : 'p-5'}>
                <div className="text-xs text-slate-500">Starting Price</div>
                <div className={`${isMobile ? 'text-base' : 'text-xl mt-1'} font-display font-bold tabular-nums`}>
                  ₹86 Lakhs
                </div>
              </div>
              <div className={isMobile ? 'p-4 flex items-center justify-between' : 'p-5'}>
                <div className="text-xs text-slate-500">Open Landscape</div>
                <div className={`${isMobile ? 'text-base' : 'text-xl mt-1'} font-display font-bold tabular-nums`}>
                  74% Courtyard
                </div>
              </div>
              <div className={isMobile ? 'p-4 flex items-center justify-between' : 'p-5'}>
                <div className="text-xs text-slate-500">Inventory</div>
                <div className={`${isMobile ? 'text-base' : 'text-xl mt-1'} font-display font-bold tabular-nums`}>
                  12 Units Open
                </div>
              </div>
            </div>

            <div className={`${isMobile ? 'p-4' : 'p-6'} grid ${isMobile ? 'grid-cols-1' : 'grid-cols-3'} gap-4`}>
              {(['2bhk', '3bhk', 'penthouse'] as const).map((key) => {
                const p = plans[key];
                return (
                  <div key={key} className="border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col justify-between">
                    <div>
                      <div className="text-xs text-slate-500">{p.facing} · {p.avail} left</div>
                      <h3 className="font-display font-semibold text-base mt-1">{p.name}</h3>
                      <div className="mt-2.5 flex items-baseline gap-2">
                        <span className="text-xl font-display font-bold tabular-nums">₹{p.baseLakhs}L</span>
                        <span className="text-xs text-slate-500 tabular-nums">/ {p.sqft} sq.ft</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedPlan(key);
                        setActiveTab('estimator');
                      }}
                      className="mt-4 w-full py-2 px-3 rounded-lg bg-slate-900 text-white text-xs font-medium hover:bg-slate-800 transition-colors"
                    >
                      Estimate Cost & EMI
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === 'plans' && (
          <div className={`${isMobile ? 'p-4' : 'p-6'} space-y-5`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-lg font-bold">Unit Configurations</h3>
                <p className="text-xs text-slate-600">Select a layout to inspect room dimensions.</p>
              </div>
              <div className="flex gap-1 bg-slate-100 p-1 rounded-lg">
                {(['2bhk', '3bhk', 'penthouse'] as const).map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setSelectedPlan(k)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap ${
                      selectedPlan === k ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                    }`}
                  >
                    {plans[k].short}
                  </button>
                ))}
              </div>
            </div>

            <div
              className={`border border-slate-200 rounded-xl ${
                isMobile ? 'p-4 grid-cols-1' : 'p-6 grid-cols-2'
              } bg-slate-50 grid gap-5 items-center`}
            >
              <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                  <span className="flex items-center gap-1">
                    <Ruler className="w-3.5 h-3.5" /> {current.sqft} Sq.Ft
                  </span>
                  <span className="flex items-center gap-1">
                    <Compass className="w-3.5 h-3.5" /> {current.facing}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <div className="border border-slate-200 rounded p-2.5 bg-amber-50/40">
                    <div className="text-[11px] text-slate-500">Living & Dining</div>
                    <div className="font-mono text-xs font-semibold tabular-nums mt-0.5">22&apos;6&quot; × 14&apos;0&quot;</div>
                  </div>
                  <div className="border border-slate-200 rounded p-2.5 bg-slate-50">
                    <div className="text-[11px] text-slate-500">Master Suite</div>
                    <div className="font-mono text-xs font-semibold tabular-nums mt-0.5">16&apos;0&quot; × 13&apos;4&quot;</div>
                  </div>
                  <div className="border border-slate-200 rounded p-2.5 bg-slate-50">
                    <div className="text-[11px] text-slate-500">Kitchen</div>
                    <div className="font-mono text-xs font-semibold tabular-nums mt-0.5">12&apos;8&quot; × 10&apos;0&quot;</div>
                  </div>
                  <div className="border border-slate-200 rounded p-2.5 bg-emerald-50/40">
                    <div className="text-[11px] text-slate-500">Balcony Deck</div>
                    <div className="font-mono text-xs font-semibold tabular-nums mt-0.5">14&apos;0&quot; × 6&apos;6&quot;</div>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <h4 className="font-display text-lg font-bold">{current.name}</h4>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  Cross-ventilated layout with 10-foot ceiling height, double-glazed UPVC windows, and EV charging bay.
                </p>
                <div className="flex items-center gap-4 text-xs sm:text-sm">
                  <span>
                    Base: <strong className="font-mono tabular-nums">₹{current.baseLakhs}L</strong>
                  </span>
                  <span>
                    Open: <strong className="font-mono tabular-nums">{current.avail} units</strong>
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('estimator')}
                  className="w-full sm:w-auto px-4 py-2 rounded-lg bg-amber-700 text-white text-xs font-medium hover:bg-amber-800 transition-colors"
                >
                  Open Cost Breakdown
                </button>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'estimator' && (
          <div className={`${isMobile ? 'p-4 grid-cols-1' : 'p-6 grid-cols-2'} grid gap-5`}>
            <div className="space-y-4 border border-slate-200 rounded-xl p-4 sm:p-5">
              <h3 className="font-display font-bold text-base">Configure Unit & Loan</h3>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-2">Apartment Type</label>
                <div className="grid grid-cols-3 gap-2">
                  {(['2bhk', '3bhk', 'penthouse'] as const).map((k) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setSelectedPlan(k)}
                      className={`py-2 px-2 rounded-lg border text-xs font-medium whitespace-nowrap ${
                        selectedPlan === k
                          ? 'border-amber-700 bg-amber-50 text-amber-900'
                          : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {plans[k].short}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="text-slate-600">Down Payment</span>
                  <span className="font-mono font-semibold tabular-nums">{downPaymentPct}%</span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={50}
                  step={5}
                  value={downPaymentPct}
                  onChange={(e) => setDownPaymentPct(Number(e.target.value))}
                  className="w-full accent-amber-700"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="text-slate-600">Loan Tenure</span>
                  <span className="font-mono font-semibold tabular-nums">{tenureYears} Years</span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={25}
                  step={5}
                  value={tenureYears}
                  onChange={(e) => setTenureYears(Number(e.target.value))}
                  className="w-full accent-amber-700"
                />
              </div>

              <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={includeGst}
                  onChange={(e) => setIncludeGst(e.target.checked)}
                  className="mt-0.5 rounded border-slate-300 accent-amber-700"
                />
                <span>Include GST (5%) & Stamp Duty (7%)</span>
              </label>
            </div>

            <div className="border border-slate-200 rounded-xl p-4 sm:p-5 bg-slate-50 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <h3 className="font-display font-bold text-base">Estimated Cost Sheet</h3>
                <div className="space-y-2.5 text-xs sm:text-sm pt-1">
                  <div className="flex justify-between gap-3">
                    <span className="text-slate-600">Base Value</span>
                    <span className="font-mono font-medium tabular-nums shrink-0">₹{current.baseLakhs.toFixed(1)} L</span>
                  </div>
                  <div className="flex justify-between gap-3">
                    <span className="text-slate-600">GST (5%)</span>
                    <span className="font-mono font-medium tabular-nums shrink-0">₹{gstAmount.toFixed(1)} L</span>
                  </div>
                  <div className="flex justify-between gap-3">
                    <span className="text-slate-600">Stamp Duty & Reg (7%)</span>
                    <span className="font-mono font-medium tabular-nums shrink-0">₹{regAmount.toFixed(1)} L</span>
                  </div>
                  <div className="border-t border-slate-200 pt-2.5 flex justify-between gap-3 font-semibold">
                    <span>Total Estimate</span>
                    <span className="font-mono tabular-nums shrink-0">₹{totalLakhs.toFixed(1)} L</span>
                  </div>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-4">
                <div className="text-xs text-slate-500">Monthly EMI (8.65% p.a.)</div>
                <div className="text-xl font-display font-bold tabular-nums text-amber-800 mt-1">
                  ₹{emi.toLocaleString('en-IN')} / mo
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'visit' && (
          <div className={`${isMobile ? 'p-4' : 'p-6'} max-w-xl mx-auto`}>
            <div className="border border-slate-200 rounded-xl p-5 space-y-4">
              <div className="flex items-center gap-2 text-amber-800 text-xs font-medium">
                <MapPin className="w-4 h-4 shrink-0" /> Sholinganallur, Chennai
              </div>
              <h3 className="font-display text-lg font-bold">Schedule a Site Walkthrough</h3>
              <div className={`grid ${isMobile ? 'grid-cols-1' : 'grid-cols-2'} gap-2`}>
                {['Saturday · 10:30 AM', 'Saturday · 4:00 PM', 'Sunday · 11:00 AM', 'Weekday · 5:00 PM'].map(
                  (slot) => (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => {
                        setVisitDate(slot);
                        setVisitBooked(false);
                      }}
                      className={`p-3 rounded-lg border text-xs font-medium text-left ${
                        visitDate === slot
                          ? 'border-amber-700 bg-amber-50 text-amber-900'
                          : 'border-slate-200 text-slate-700'
                      }`}
                    >
                      {slot}
                    </button>
                  ),
                )}
              </div>
              <button
                type="button"
                onClick={() => setVisitBooked(true)}
                className="w-full py-2.5 px-4 rounded-lg bg-slate-900 text-white text-xs font-medium hover:bg-slate-800 transition-colors"
              >
                {visitBooked ? 'Demo Walkthrough Slot Reserved' : 'Confirm Site Visit Slot'}
              </button>
              {visitBooked && (
                <p className="text-xs text-emerald-700 flex items-center gap-1.5">
                  <Check className="w-4 h-4 shrink-0" /> Preview confirmation generated for {visitDate}.
                </p>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Native Mobile App Bottom Navigation when Mobile App frame is active */}
      {isMobileApp && (
        <div className="sticky bottom-0 border-t border-slate-200 bg-white/95 backdrop-blur-xs px-2 py-2 grid grid-cols-4 gap-1 z-10">
          {(
            [
              ['residences', Home, 'Home'],
              ['plans', LayoutGrid, 'Plans'],
              ['estimator', Calculator, 'EMI'],
              ['visit', Calendar, 'Visit'],
            ] as const
          ).map(([id, Icon, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`flex flex-col items-center gap-0.5 py-1 rounded-lg text-[11px] font-medium ${
                activeTab === id ? 'text-amber-700' : 'text-slate-500'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function HealthcareDemoSite({
  title,
  heroImage,
  viewport,
}: {
  title: string;
  heroImage: string;
  viewport: DeviceViewport;
}) {
  const [selectedDept, setSelectedDept] = useState('Cardiology');
  const [selectedSlot, setSelectedSlot] = useState('10:15 AM');
  const [booked, setBooked] = useState(false);
  const isMobile = viewport === 'mobile' || viewport === 'mobile_app';

  const departments = [
    {name: 'Cardiology', doctor: 'Dr. Anand Krishnan', slots: ['09:30 AM', '10:15 AM', '11:45 AM']},
    {name: 'Orthopedics', doctor: 'Dr. Meera Natarajan', slots: ['10:00 AM', '02:30 PM', '04:15 PM']},
    {name: 'Dermatology', doctor: 'Dr. Kavya Iyer', slots: ['11:00 AM', '03:00 PM', '05:30 PM']},
  ];
  const active = departments.find((d) => d.name === selectedDept) || departments[0];

  return (
    <div className="bg-white text-slate-900 min-h-full">
      <div className="border-b border-slate-200 px-4 sm:px-6 py-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <HeartPulse className="w-5 h-5 text-teal-700 shrink-0" />
          <span className="font-display font-bold text-sm sm:text-base truncate">{title}</span>
        </div>
        {!isMobile && <span className="text-xs text-slate-500 shrink-0">24/7 Care Desk</span>}
      </div>
      <div className={`grid ${isMobile ? 'grid-cols-1' : 'grid-cols-2'} border-b border-slate-200`}>
        <div className={`${isMobile ? 'p-4' : 'p-6 sm:p-8'} flex flex-col justify-center`}>
          <p className="text-xs font-medium text-teal-700 mb-1">NABH Accredited Center</p>
          <h2 className="font-display text-xl sm:text-2xl font-bold">Calm, Evidence-Based Care</h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-2">
            Zero-wait digital check-in, unified lab reports, and direct specialist scheduling.
          </p>
        </div>
        <div className={`${isMobile ? 'h-44' : 'h-60'} overflow-hidden`}>
          <img src={heroImage} alt={title} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
        </div>
      </div>
      <div className={`${isMobile ? 'p-4' : 'p-6'} space-y-4`}>
        <div className="flex flex-wrap gap-2">
          {departments.map((d) => (
            <button
              key={d.name}
              type="button"
              onClick={() => {
                setSelectedDept(d.name);
                setSelectedSlot(d.slots[0]);
                setBooked(false);
              }}
              className={`px-3 py-1.5 rounded-lg border text-xs font-medium ${
                selectedDept === d.name
                  ? 'border-teal-700 bg-teal-50 text-teal-900'
                  : 'border-slate-200 text-slate-700'
              }`}
            >
              {d.name}
            </button>
          ))}
        </div>
        <div
          className={`border border-slate-200 rounded-xl p-4 sm:p-5 flex ${
            isMobile ? 'flex-col' : 'flex-row items-center'
          } justify-between gap-4`}
        >
          <div>
            <div className="text-xs text-slate-500">{active.name} Specialist</div>
            <div className="font-display font-semibold text-base mt-0.5">{active.doctor}</div>
            <div className="flex flex-wrap gap-2 mt-3">
              {active.slots.map((slot) => (
                <button
                  key={slot}
                  type="button"
                  onClick={() => {
                    setSelectedSlot(slot);
                    setBooked(false);
                  }}
                  className={`px-2.5 py-1 rounded border text-xs font-mono ${
                    selectedSlot === slot ? 'border-teal-700 bg-teal-700 text-white' : 'border-slate-200 text-slate-700'
                  }`}
                >
                  {slot}
                </button>
              ))}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setBooked(true)}
            className="px-4 py-2.5 rounded-lg bg-slate-900 text-white text-xs font-medium hover:bg-slate-800 shrink-0 inline-flex items-center justify-center gap-2"
          >
            <Calendar className="w-4 h-4" />
            {booked ? `Reserved (${selectedSlot})` : 'Book Demo Slot'}
          </button>
        </div>
      </div>
    </div>
  );
}

function EcommerceDemoSite({
  title,
  heroImage,
  viewport,
}: {
  title: string;
  heroImage: string;
  viewport: DeviceViewport;
}) {
  const [cartCount, setCartCount] = useState(1);
  const [filter, setFilter] = useState<'all' | 'linen' | 'tailored'>('all');
  const isMobile = viewport === 'mobile' || viewport === 'mobile_app';

  const items = [
    {id: '1', name: 'Ivory Single-Breasted Linen Suit', cat: 'tailored', price: '₹18,500'},
    {id: '2', name: 'Raw Travertine Relaxed Tunic', cat: 'linen', price: '₹6,800'},
    {id: '3', name: 'Sandstone Pleated Trouser', cat: 'tailored', price: '₹8,200'},
  ];

  const visible = items.filter((i) => filter === 'all' || i.cat === filter);

  return (
    <div className="bg-white text-slate-900 min-h-full">
      <div className="border-b border-slate-200 px-4 sm:px-6 py-4 flex items-center justify-between gap-2">
        <div className="font-display font-bold text-sm sm:text-base truncate">{title}</div>
        <div className="flex items-center gap-2 text-xs font-medium text-slate-700 shrink-0">
          <ShoppingBag className="w-4 h-4" />
          <span className="tabular-nums">Bag ({cartCount})</span>
        </div>
      </div>
      <div className={`${isMobile ? 'h-44' : 'h-56'} overflow-hidden relative`}>
        <img src={heroImage} alt={title} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent flex items-end p-4 sm:p-6 text-white">
          <div>
            <p className="text-xs text-stone-200">Resort Tailoring Collection</p>
            <h2 className={`font-display font-bold mt-0.5 ${isMobile ? 'text-lg' : 'text-2xl'}`}>
              Architectural Linen & Natural Weaves
            </h2>
          </div>
        </div>
      </div>
      <div className={`${isMobile ? 'p-4' : 'p-6'} space-y-4`}>
        <div className="flex gap-1 bg-slate-100 p-1 rounded-lg w-fit">
          {(['all', 'tailored', 'linen'] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize ${
                filter === f ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
        <div className={`grid ${isMobile ? 'grid-cols-1' : 'grid-cols-3'} gap-4`}>
          {visible.map((item) => (
            <div key={item.id} className="border border-slate-200 rounded-xl p-4 flex flex-col justify-between">
              <div>
                <div className="text-xs text-slate-500 capitalize">{item.cat}</div>
                <div className="font-display font-semibold text-sm mt-1">{item.name}</div>
                <div className="font-mono text-sm font-semibold tabular-nums mt-2">{item.price}</div>
              </div>
              <button
                type="button"
                onClick={() => setCartCount((c) => c + 1)}
                className="mt-4 w-full py-2 px-3 rounded-lg bg-slate-900 text-white text-xs font-medium hover:bg-slate-800"
              >
                Add to Bag
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function AutomotiveDemoSite({
  title,
  heroImage,
  viewport,
}: {
  title: string;
  heroImage: string;
  viewport: DeviceViewport;
}) {
  const [trim, setTrim] = useState<'touring' | 'gt'>('gt');
  const isMobile = viewport === 'mobile' || viewport === 'mobile_app';
  const specs =
    trim === 'gt'
      ? {name: 'Veloce GT Performance', range: '540 km', sprint: '3.1 s', price: '₹1.12 Cr'}
      : {name: 'Veloce Touring', range: '610 km', sprint: '4.4 s', price: '₹89 Lakhs'};

  return (
    <div className="bg-slate-950 text-slate-100 min-h-full">
      <div className="border-b border-slate-800 px-4 sm:px-6 py-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-display font-bold text-sm sm:text-base min-w-0">
          <Car className="w-5 h-5 text-sky-400 shrink-0" />
          <span className="truncate">{title}</span>
        </div>
        {!isMobile && <span className="text-xs text-slate-400 shrink-0">Dual-Motor AWD</span>}
      </div>
      <div className={`${isMobile ? 'h-44' : 'h-60'} overflow-hidden relative`}>
        <img src={heroImage} alt={title} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-transparent" />
      </div>
      <div className={`${isMobile ? 'p-4' : 'p-6'} space-y-5`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-lg sm:text-xl font-bold">{specs.name}</h3>
            <p className="text-xs text-slate-400 mt-0.5">800V Silicon-Carbide Charging</p>
          </div>
          <div className="flex gap-1 bg-slate-900 border border-slate-800 p-1 rounded-lg">
            <button
              type="button"
              onClick={() => setTrim('touring')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md ${
                trim === 'touring' ? 'bg-slate-800 text-white' : 'text-slate-400'
              }`}
            >
              Touring
            </button>
            <button
              type="button"
              onClick={() => setTrim('gt')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md ${
                trim === 'gt' ? 'bg-slate-800 text-white' : 'text-slate-400'
              }`}
            >
              GT Performance
            </button>
          </div>
        </div>
        <div
          className={`grid ${
            isMobile ? 'grid-cols-1 divide-y' : 'grid-cols-3 divide-x'
          } border border-slate-800 rounded-xl divide-slate-800 bg-slate-900/60`}
        >
          <div className="p-4 flex items-center justify-between sm:block">
            <div className="text-xs text-slate-400">WLTP Range</div>
            <div className="font-mono text-base sm:text-lg font-bold tabular-nums sm:mt-1">{specs.range}</div>
          </div>
          <div className="p-4 flex items-center justify-between sm:block">
            <div className="text-xs text-slate-400">0–100 km/h</div>
            <div className="font-mono text-base sm:text-lg font-bold tabular-nums sm:mt-1">{specs.sprint}</div>
          </div>
          <div className="p-4 flex items-center justify-between sm:block">
            <div className="text-xs text-slate-400">Ex-Showroom</div>
            <div className="font-mono text-base sm:text-lg font-bold tabular-nums sm:mt-1">{specs.price}</div>
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-400">
          <Sparkles className="w-4 h-4 text-sky-400 shrink-0" />
          Interactive preview active inside Future Fusions Infotech protected session.
        </div>
      </div>
    </div>
  );
}
