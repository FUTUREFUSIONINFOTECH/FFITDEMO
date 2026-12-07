import {useState} from 'react';
import {
  Building2,
  Calendar,
  Car,
  Check,
  Compass,
  HeartPulse,
  MapPin,
  Ruler,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import type {BuiltinTemplateId} from '../types';

interface Props {
  templateId: BuiltinTemplateId;
  demoTitle: string;
  thumbnailUrl: string;
}

export function InteractiveDemoTemplates({templateId, demoTitle, thumbnailUrl}: Props) {
  if (templateId === 'builders') {
    return <BuildersDemoSite title={demoTitle} heroImage={thumbnailUrl} />;
  }
  if (templateId === 'healthcare') {
    return <HealthcareDemoSite title={demoTitle} heroImage={thumbnailUrl} />;
  }
  if (templateId === 'ecommerce') {
    return <EcommerceDemoSite title={demoTitle} heroImage={thumbnailUrl} />;
  }
  return <AutomotiveDemoSite title={demoTitle} heroImage={thumbnailUrl} />;
}

function BuildersDemoSite({title, heroImage}: {title: string; heroImage: string}) {
  const [activeTab, setActiveTab] = useState<'residences' | 'plans' | 'estimator' | 'visit'>('residences');
  const [selectedPlan, setSelectedPlan] = useState<'2bhk' | '3bhk' | 'penthouse'>('3bhk');
  const [downPaymentPct, setDownPaymentPct] = useState(20);
  const [tenureYears, setTenureYears] = useState(15);
  const [includeGst, setIncludeGst] = useState(true);
  const [visitDate, setVisitDate] = useState('Saturday · 10:30 AM');
  const [visitBooked, setVisitBooked] = useState(false);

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
    <div className="bg-white text-slate-900 border border-slate-200 rounded-2xl overflow-hidden">
      <div className="border-b border-slate-200 px-6 py-4 flex flex-wrap items-center justify-between gap-4 bg-white">
        <div className="flex items-center gap-2.5">
          <Building2 className="w-5 h-5 text-amber-700" />
          <span className="font-display font-bold text-base tracking-tight">{title}</span>
        </div>
        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
          {(
            [
              ['residences', 'Residences'],
              ['plans', 'Floor Plans'],
              ['estimator', 'Cost Estimator'],
              ['visit', 'Site Visit'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                activeTab === id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {activeTab === 'residences' && (
        <div>
          <div className="relative h-64 sm:h-72 overflow-hidden bg-slate-900">
            <img src={heroImage} alt={title} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-transparent flex flex-col justify-end p-6 sm:p-8 text-white">
              <p className="text-xs font-medium text-amber-300 tracking-wide mb-1">
                RERA Approved · OMR South Corridor · Possession Dec 2027
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold max-w-xl">
                Skyline Residences Crafted for Natural Light
              </h2>
              <p className="text-sm text-slate-200 mt-2 max-w-lg">
                18 floors of low-density corner apartments with landscaped podium gardens and zero shared walls.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 border-b border-slate-200">
            <div className="p-5">
              <div className="text-xs text-slate-500">Starting Price</div>
              <div className="text-xl font-display font-bold tabular-nums mt-1">₹86 Lakhs</div>
              <div className="text-xs text-slate-600 mt-1">All-inclusive slab options</div>
            </div>
            <div className="p-5">
              <div className="text-xs text-slate-500">Open Landscape Area</div>
              <div className="text-xl font-display font-bold tabular-nums mt-1">74%</div>
              <div className="text-xs text-slate-600 mt-1">Vehicle-free courtyard</div>
            </div>
            <div className="p-5">
              <div className="text-xs text-slate-500">Available Inventory</div>
              <div className="text-xl font-display font-bold tabular-nums mt-1">12 Units</div>
              <div className="text-xs text-slate-600 mt-1">2 BHK, 3 BHK & Penthouses</div>
            </div>
          </div>

          <div className="p-6 grid grid-cols-1 md:grid-cols-3 gap-4">
            {(['2bhk', '3bhk', 'penthouse'] as const).map((key) => {
              const p = plans[key];
              return (
                <div key={key} className="border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
                  <div>
                    <div className="text-xs text-slate-500">{p.facing} · {p.avail} units left</div>
                    <h3 className="font-display font-semibold text-base mt-1">{p.name}</h3>
                    <div className="mt-3 flex items-baseline gap-2">
                      <span className="text-2xl font-display font-bold tabular-nums">₹{p.baseLakhs}L</span>
                      <span className="text-xs text-slate-500 tabular-nums">/ {p.sqft} sq.ft</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedPlan(key);
                      setActiveTab('estimator');
                    }}
                    className="mt-5 w-full py-2 px-3 rounded-lg bg-slate-900 text-white text-xs font-medium hover:bg-slate-800 transition-colors"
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
        <div className="p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-lg font-bold">Interactive Unit Configurations</h3>
              <p className="text-sm text-slate-600">Select a configuration to inspect dimensions and room layout.</p>
            </div>
            <div className="flex gap-1 bg-slate-100 p-1 rounded-lg">
              {(['2bhk', '3bhk', 'penthouse'] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setSelectedPlan(k)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md ${
                    selectedPlan === k ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  {plans[k].short}
                </button>
              ))}
            </div>
          </div>

          <div className="border border-slate-200 rounded-xl p-6 bg-slate-50 grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
            <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span className="flex items-center gap-1.5">
                  <Ruler className="w-3.5 h-3.5" /> {current.sqft} Sq.Ft Super Built-Up
                </span>
                <span className="flex items-center gap-1.5">
                  <Compass className="w-3.5 h-3.5" /> {current.facing}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-2">
                <div className="border border-slate-200 rounded p-3 bg-amber-50/40">
                  <div className="text-xs text-slate-500">Living & Dining</div>
                  <div className="font-mono text-sm font-semibold tabular-nums mt-0.5">22&apos;6&quot; × 14&apos;0&quot;</div>
                </div>
                <div className="border border-slate-200 rounded p-3 bg-slate-50">
                  <div className="text-xs text-slate-500">Master Suite</div>
                  <div className="font-mono text-sm font-semibold tabular-nums mt-0.5">16&apos;0&quot; × 13&apos;4&quot;</div>
                </div>
                <div className="border border-slate-200 rounded p-3 bg-slate-50">
                  <div className="text-xs text-slate-500">Kitchen + Utility</div>
                  <div className="font-mono text-sm font-semibold tabular-nums mt-0.5">12&apos;8&quot; × 10&apos;0&quot;</div>
                </div>
                <div className="border border-slate-200 rounded p-3 bg-emerald-50/40">
                  <div className="text-xs text-slate-500">Deck Balcony</div>
                  <div className="font-mono text-sm font-semibold tabular-nums mt-0.5">14&apos;0&quot; × 6&apos;6&quot;</div>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <h4 className="font-display text-xl font-bold">{current.name}</h4>
              <p className="text-sm text-slate-600 leading-relaxed">
                Designed for cross-ventilation with 10-foot ceiling height, double-glazed UPVC windows, and dedicated EV charging bay.
              </p>
              <div className="flex items-center gap-4 text-sm">
                <div>
                  <span className="text-slate-500">Base Price: </span>
                  <span className="font-mono font-semibold tabular-nums">₹{current.baseLakhs} Lakhs</span>
                </div>
                <div>
                  <span className="text-slate-500">Units Open: </span>
                  <span className="font-mono font-semibold tabular-nums">{current.avail}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('estimator')}
                className="px-4 py-2 rounded-lg bg-amber-700 text-white text-xs font-medium hover:bg-amber-800 transition-colors"
              >
                Open Cost Breakdown
              </button>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'estimator' && (
        <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-5 border border-slate-200 rounded-xl p-5">
            <h3 className="font-display font-bold text-base">Configure Unit & Loan Terms</h3>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-2">Apartment Type</label>
              <div className="grid grid-cols-3 gap-2">
                {(['2bhk', '3bhk', 'penthouse'] as const).map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setSelectedPlan(k)}
                    className={`py-2 px-2 rounded-lg border text-xs font-medium ${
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

            <label className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={includeGst}
                onChange={(e) => setIncludeGst(e.target.checked)}
                className="rounded border-slate-300 accent-amber-700"
              />
              Include GST (5%) & Stamp Duty / Registration (7%)
            </label>
          </div>

          <div className="border border-slate-200 rounded-xl p-5 bg-slate-50 flex flex-col justify-between">
            <div className="space-y-3">
              <h3 className="font-display font-bold text-base">Estimated Cost Sheet</h3>
              <div className="space-y-2 text-sm pt-2">
                <div className="flex justify-between">
                  <span className="text-slate-600">Base Apartment Value</span>
                  <span className="font-mono font-medium tabular-nums">₹{current.baseLakhs.toFixed(1)} L</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">GST (5%)</span>
                  <span className="font-mono font-medium tabular-nums">₹{gstAmount.toFixed(1)} L</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Registration & Stamp Duty (7%)</span>
                  <span className="font-mono font-medium tabular-nums">₹{regAmount.toFixed(1)} L</span>
                </div>
                <div className="border-t border-slate-200 pt-2 flex justify-between font-semibold">
                  <span>All-Inclusive Estimate</span>
                  <span className="font-mono tabular-nums">₹{totalLakhs.toFixed(1)} L</span>
                </div>
              </div>
            </div>

            <div className="mt-6 bg-white border border-slate-200 rounded-lg p-4">
              <div className="text-xs text-slate-500">Estimated Monthly EMI (at 8.65% p.a.)</div>
              <div className="text-2xl font-display font-bold tabular-nums text-amber-800 mt-1">
                ₹{emi.toLocaleString('en-IN')} / mo
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'visit' && (
        <div className="p-6 max-w-xl mx-auto">
          <div className="border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex items-center gap-2 text-amber-800 text-xs font-medium">
              <MapPin className="w-4 h-4" /> Experience Center · Sholinganallur, Chennai
            </div>
            <h3 className="font-display text-lg font-bold">Schedule a Private Site Walkthrough</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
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
                <Check className="w-4 h-4" /> Preview confirmation generated for {visitDate}.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function HealthcareDemoSite({title, heroImage}: {title: string; heroImage: string}) {
  const [selectedDept, setSelectedDept] = useState('Cardiology');
  const [selectedSlot, setSelectedSlot] = useState('10:15 AM');
  const [booked, setBooked] = useState(false);

  const departments = [
    {name: 'Cardiology', doctor: 'Dr. Anand Krishnan', slots: ['09:30 AM', '10:15 AM', '11:45 AM']},
    {name: 'Orthopedics', doctor: 'Dr. Meera Natarajan', slots: ['10:00 AM', '02:30 PM', '04:15 PM']},
    {name: 'Dermatology', doctor: 'Dr. Kavya Iyer', slots: ['11:00 AM', '03:00 PM', '05:30 PM']},
  ];
  const active = departments.find((d) => d.name === selectedDept) || departments[0];

  return (
    <div className="bg-white text-slate-900 border border-slate-200 rounded-2xl overflow-hidden">
      <div className="border-b border-slate-200 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <HeartPulse className="w-5 h-5 text-teal-700" />
          <span className="font-display font-bold text-base">{title}</span>
        </div>
        <span className="text-xs text-slate-500">Same-Day Diagnostics · 24/7 Care Desk</span>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 border-b border-slate-200">
        <div className="p-6 sm:p-8 flex flex-col justify-center">
          <p className="text-xs font-medium text-teal-700 mb-1">NABH Accredited Specialty Center</p>
          <h2 className="font-display text-2xl font-bold">Calm, Evidence-Based Clinical Care</h2>
          <p className="text-sm text-slate-600 mt-2">
            Zero-wait digital check-in, unified lab reports, and direct specialist scheduling.
          </p>
        </div>
        <div className="h-56 md:h-64 overflow-hidden">
          <img src={heroImage} alt={title} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
        </div>
      </div>
      <div className="p-6 space-y-5">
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
              className={`px-3.5 py-2 rounded-lg border text-xs font-medium ${
                selectedDept === d.name
                  ? 'border-teal-700 bg-teal-50 text-teal-900'
                  : 'border-slate-200 text-slate-700'
              }`}
            >
              {d.name}
            </button>
          ))}
        </div>
        <div className="border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="text-xs text-slate-500">{active.name} Lead Specialist</div>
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
            className="px-4 py-2.5 rounded-lg bg-slate-900 text-white text-xs font-medium hover:bg-slate-800 shrink-0 flex items-center gap-2"
          >
            <Calendar className="w-4 h-4" />
            {booked ? `Reserved (${selectedSlot})` : 'Book Demo Slot'}
          </button>
        </div>
      </div>
    </div>
  );
}

function EcommerceDemoSite({title, heroImage}: {title: string; heroImage: string}) {
  const [cartCount, setCartCount] = useState(1);
  const [filter, setFilter] = useState<'all' | 'linen' | 'tailored'>('all');

  const items = [
    {id: '1', name: 'Ivory Single-Breasted Linen Suit', cat: 'tailored', price: '₹18,500'},
    {id: '2', name: 'Raw Travertine Relaxed Tunic', cat: 'linen', price: '₹6,800'},
    {id: '3', name: 'Sandstone Pleated Trouser', cat: 'tailored', price: '₹8,200'},
  ];

  const visible = items.filter((i) => filter === 'all' || i.cat === filter);

  return (
    <div className="bg-white text-slate-900 border border-slate-200 rounded-2xl overflow-hidden">
      <div className="border-b border-slate-200 px-6 py-4 flex items-center justify-between">
        <div className="font-display font-bold text-base">{title}</div>
        <div className="flex items-center gap-2 text-xs font-medium text-slate-700">
          <ShoppingBag className="w-4 h-4" />
          <span className="tabular-nums">Bag ({cartCount})</span>
        </div>
      </div>
      <div className="h-56 overflow-hidden relative">
        <img src={heroImage} alt={title} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent flex items-end p-6 text-white">
          <div>
            <p className="text-xs text-stone-200">Resort Tailoring Collection</p>
            <h2 className="font-display text-2xl font-bold mt-0.5">Architectural Linen & Natural Weaves</h2>
          </div>
        </div>
      </div>
      <div className="p-6 space-y-5">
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
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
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

function AutomotiveDemoSite({title, heroImage}: {title: string; heroImage: string}) {
  const [trim, setTrim] = useState<'touring' | 'gt'>('gt');
  const specs =
    trim === 'gt'
      ? {name: 'Veloce GT Performance', range: '540 km', sprint: '3.1 s', price: '₹1.12 Cr'}
      : {name: 'Veloce Touring', range: '610 km', sprint: '4.4 s', price: '₹89 Lakhs'};

  return (
    <div className="bg-slate-950 text-slate-100 border border-slate-800 rounded-2xl overflow-hidden">
      <div className="border-b border-slate-800 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2 font-display font-bold text-base">
          <Car className="w-5 h-5 text-sky-400" />
          <span>{title}</span>
        </div>
        <span className="text-xs text-slate-400">Dual-Motor AWD Architecture</span>
      </div>
      <div className="h-60 overflow-hidden relative">
        <img src={heroImage} alt={title} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-transparent" />
      </div>
      <div className="p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="font-display text-xl font-bold">{specs.name}</h3>
            <p className="text-xs text-slate-400 mt-0.5">800V Silicon-Carbide Fast Charging</p>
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
        <div className="grid grid-cols-1 sm:grid-cols-3 border border-slate-800 rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-slate-800 bg-slate-900/60">
          <div className="p-4">
            <div className="text-xs text-slate-400">WLTP Range</div>
            <div className="font-mono text-lg font-bold tabular-nums mt-1">{specs.range}</div>
          </div>
          <div className="p-4">
            <div className="text-xs text-slate-400">0–100 km/h</div>
            <div className="font-mono text-lg font-bold tabular-nums mt-1">{specs.sprint}</div>
          </div>
          <div className="p-4">
            <div className="text-xs text-slate-400">Ex-Showroom</div>
            <div className="font-mono text-lg font-bold tabular-nums mt-1">{specs.price}</div>
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-400">
          <Sparkles className="w-4 h-4 text-sky-400" />
          Future Fusions Infotech project preview.
        </div>
      </div>
    </div>
  );
}
