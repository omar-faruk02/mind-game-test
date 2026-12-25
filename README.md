# MindTrap Duel

বন্ধুদের সাথে খেলার জন্য দ্রুতগতির বাংলা সোশ্যাল ব্লাফ পার্টি গেম (২–৫ জন প্লেয়ার, মোবাইল-ফার্স্ট PWA)।

## ফিচারসমূহ
- **অফলাইন (Pass & Play)**: ইন্টারনেট ছাড়াই একটা ফোনে ২–৫ জন খেলতে পারবে।
- **অনলাইন রুম**: ৬-অক্ষরের রুম কোড বা শেয়ার লিংক দিয়ে নিজ নিজ ফোন থেকে লাইভ খেলা (Firebase Firestore + Anonymous Auth)।
- **৫টি লেভেল**: Truth or Flex, Reverse Logic, Receipt Memory, Double Bluff, ও Overdrive + Power Cards (Shield / Reverse)।
- **PWA সাপোর্ট**: হোম স্ক্রিনে ইনস্টলযোগ্য (`manifest`, আইকন, `service worker`), প্রথম লোডের পর অফলাইনেও কাজ করে।
- **সাউন্ড ও ভাইব্রেশন**: মিউট বাটনসহ হালকা Web Audio সাউন্ড ইফেক্ট ও হ্যাপটিক ভাইব্রেশন।

## লোকাল রান
```bash
npm install
npm run dev
```

প্রোডাকশন বিল্ড:
```bash
npm run build
npm run preview
```

## Firebase সেটআপ (অনলাইন মোডের জন্য)
অনলাইন মোড চালু করার আগে Firebase Console-এ **Anonymous Auth** চালু থাকতে হবে:
1. [Firebase Authentication Providers](https://console.firebase.google.com/project/organic-hologram-1c62s/authentication/providers) পেজে যান।
2. **Anonymous** সিলেক্ট করে **Enable** করুন এবং **Save** চাপুন।
3. `firestore.rules` ফাইলটি আপনার প্রজেক্টের নিরাপত্তার জন্য ইতিমধ্যে ডিপ্লয় করা হয়েছে; বড় পরিসরে শেয়ার করার আগে রুলস আরেকবার রিভিউ করে নিন।

Firestore রুলস লোকালি যাচাই করতে:
```bash
npx eslint firestore.rules
```

## GitHub ও Vercel ডিপ্লয়মেন্ট
এই অ্যাপটি সম্পূর্ণ ক্লায়েন্ট-সাইড SPA (`vercel.json`-এ SPA rewrite কনফিগার করা আছে)।

1. প্রজেক্টটি GitHub রিপোজিটরিতে পুশ করুন।
2. [Vercel](https://vercel.com)-এ লগইন করে **Add New → Project** থেকে রিপোজিটরিটি ইম্পোর্ট করুন।
3. ফ্রেমওয়ার্ক প্রিসেট: **Vite**
4. Build Command: `npm run build`
5. Output Directory: `dist`
6. **Deploy** চাপুন।
7. Vercel ডিপ্লয়মেন্ট URL-টি Firebase Console → Authentication → Settings → **Authorized domains**-এ যোগ করে নিন, যাতে অনলাইন রুম সব ডোমেইনে কাজ করে।
