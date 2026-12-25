interface HowToPlayScreenProps {
  onPlayNow: () => void;
}

const LEVELS = [
  {
    step: '১',
    title: 'সত্যি না চাপাবাজি',
    desc: 'সিক্রেট অর্ডার দেখে এক লাইনে সত্যি বা ব্ল্যাফ লেখো (৬০ সে.)। অন্যরা ভোট দেবে।',
    points: 'সঠিক ভোট +১০০ · বোকা বানালে +৭৫/জন',
  },
  {
    step: '২',
    title: 'উল্টো লজিক',
    desc: '৩টা ঝটপট প্রশ্ন, ৩০ সেকেন্ড করে। যেটা ভুল বা প্রশ্নে নেই সেটাই বাছতে হবে!',
    points: 'সঠিক +১০০ · ভুল/মিস −৫০',
  },
  {
    step: '৩',
    title: 'রিসিট মেমোরি',
    desc: 'L1-এ কে কোন লাইন লিখেছিল মনে রাখো! আসলটার সাথে ৩টা নকল থাকবে।',
    points: 'সঠিক +১০০ · ভুল ০',
  },
  {
    step: '৪',
    title: 'ডাবল ব্ল্যাফ',
    desc: '৪টা শব্দের মধ্যে নিজেরটা পেয়ে এক শব্দের হিন্ট লেখো। বাকিরা অনুমান করবে।',
    points: 'সঠিক +১০০ · ভুল করালে +৫০/জন',
  },
  {
    step: '৫',
    title: 'ওভারড্রাইভ',
    desc: '৬টা সুপার ফাস্ট সত্যি/মিথ্যা কার্ড। কিছু কার্ডে "উল্টো!" লেখা থাকবে।',
    points: 'সঠিক +৫০ · ভুল/মিস −২৫',
  },
];

export function HowToPlayScreen({ onPlayNow }: HowToPlayScreenProps) {
  return (
    <div className="flex-1 flex flex-col gap-5 animate-screen-in pb-4">
      <div>
        <h2 className="text-2xl font-bold text-white">খেলার নিয়ম এক নজরে</h2>
        <p className="mt-1 text-sm text-slate-400">
          বন্ধুদের মুখ দেখে, কথা শুনে আর বুদ্ধি খাটিয়ে ধরো কে চাপা মারছে।
        </p>
      </div>

      <div className="flex flex-col divide-y divide-white/[0.07] bg-[#1F2937] rounded-2xl px-4">
        {LEVELS.map((lv) => (
          <div key={lv.step} className="py-4 flex gap-3.5 items-start">
            <span className="w-8 h-8 rounded-xl bg-[#111827] text-[#8B5CF6] font-bold text-sm flex items-center justify-center shrink-0 tabular-nums mt-0.5">
              {lv.step}
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-base font-semibold text-white">{lv.title}</div>
              <p className="mt-0.5 text-sm text-slate-300 leading-relaxed">{lv.desc}</p>
              <div className="mt-1 text-xs font-medium text-[#F59E0B]">{lv.points}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="bg-[#1F2937] rounded-2xl p-4 flex flex-col gap-2">
        <div className="text-base font-semibold text-white">স্ট্রিক ও পাওয়ার কার্ড</div>
        <p className="text-sm text-slate-300 leading-relaxed">
          টানা ২য় সঠিক উত্তর থেকে প্রতি ধাপে +২৫ বোনাস (সর্বোচ্চ +১০০)। ভুল করলে স্ট্রিক ০ হয়ে যাবে। স্কোর কখনো ০-এর নিচে নামবে না।
        </p>
        <p className="text-sm text-slate-300 leading-relaxed">
          লেভেল ৪-এর আগে সবাই একটা পাওয়ার কার্ড নেবে — শিল্ড (লস আটকায়) অথবা রিভার্স (ভোটের ফল উল্টে দেয়)।
        </p>
      </div>

      <div className="mt-auto pt-2">
        <button
          type="button"
          onClick={onPlayNow}
          className="w-full min-h-[54px] rounded-2xl bg-[#8B5CF6] hover:bg-[#7C3AED] text-white font-semibold text-base active:scale-[0.98] transition"
        >
          বুঝেছি, চলো খেলি
        </button>
      </div>
    </div>
  );
}
