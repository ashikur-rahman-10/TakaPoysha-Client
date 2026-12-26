import React from "react";
import { FaEnvelope, FaUserTie } from "react-icons/fa";
import useSite from "../../Hooks/useSite";

const EMAIL = "ashikur.workpro@gmail.com";
const DEVELOPER = "Md. Ashikur Rahman";

// All text of the About page, in both languages.
const CONTENT = {
    en: {
        title: "About TakaPoysha",
        intro: "TakaPoysha is a personal income and expense tracker. You write down what you earn and spend, and the app works out your Wallet, Bank and other accounts, your savings and your monthly and yearly reports for you. Nothing is typed twice: every balance is calculated from your entries.",
        placesTitle: "Where your money lives",
        places: [
            ["Wallet", "Cash in hand. Expenses are paid from here."],
            ["Bank", "Your bank account. Salary usually lands here."],
            ["Accounts (optional)", "bKash, Nagad, a second bank, a card. Turn on Multiple wallets in Settings, then add them in the Accounts tab."],
        ],
        entryTitle: "How to enter data (Add entry)",
        entryIntro: "Pick the type, choose the date, fill the rows and press Save. You can add many rows at once. What you type stays on your device as a draft until it is saved.",
        types: [
            ["Expense", "Money you spent. Pick a category. Comes out of the Wallet (or the account you choose)."],
            ["Income", "Salary, bonus, incentive, other income. Pick an income source. It goes to the Bank or the Wallet, as set on the source."],
            ["Bank withdrawal", "You took cash out of the bank. Bank goes down, Wallet goes up. Not income, not expense."],
            ["Bank deposit", "You put cash from the wallet into the bank. Wallet goes down, Bank goes up. Not income, not expense."],
            ["Other cash in", "Money that comes in but is not income: family gift, Eid salami, savings. Pick a cash-in source. It lands in the Wallet or the Bank, as set on the source."],
            ["Loan", "Money lent or borrowed, with a person's name: Loan given, Loan received back, Loan taken, Loan repaid. These are never income or expense. Loans page shows who owes whom."],
            ["Transfer", "Move money between Wallet, Bank and your accounts (for example Bank to bKash). Not income, not expense."],
        ],
        whenTitle: "If you do this, this happens",
        when: [
            ["Salary 50,000 arrives in the bank", "Add Income (source Salary). Bank +50,000, Income +50,000, Savings +50,000."],
            ["You take 5,000 cash from the bank", "Add Bank withdrawal 5,000. Bank -5,000, Wallet +5,000. Savings go down by 5,000 because that money left the bank."],
            ["You buy groceries for 800", "Add Expense 800 with category Grocery. Wallet -800, Expense +800."],
            ["Someone gives you 2,000 as Eid gift", "Add Other cash in 2,000. It adds to the Wallet (or the Bank if that source is set to Bank). It is not counted as income."],
            ["You lend 1,000 to a friend", "Add Loan given 1,000 with the person's name. Wallet -1,000, and the friend now owes you 1,000. When they pay back, add Loan received back."],
            ["You send 3,000 from the bank to bKash", "Add Transfer from Bank to bKash. Bank -3,000, bKash +3,000. Total money does not change."],
            ["You pay a bill of 500 from bKash", "Add Expense 500 and choose the bKash account. bKash -500, the Wallet does not change."],
            ["The cash in your pocket does not match the app", "Month report, Wallet section, Adjustment box. Enter the difference. Use Cash count to check your notes against the app."],
        ],
        summaryTitle: "What the summary numbers mean",
        summary: [
            ["Income", "All income entries of the period (salary, bonus, other income). Other cash in and loans are not included."],
            ["Expense", "All expenses of the period."],
            ["Surplus / deficit", "Income minus Expense."],
            ["Saved (kept in bank)", "Income received in the bank minus what you withdrew from the bank. The part of your income that stayed in the bank."],
            ["Bank balance", "Opening bank + income and cash in received in the bank + deposits - withdrawals - expense paid from bank +/- transfers +/- adjustment. It should match your bank statement."],
            ["Wallet balance", "Opening wallet + withdrawals + other cash in + income received in wallet + loans in - loans out - expense paid in cash - deposits +/- transfers +/- adjustment. It should match your cash count."],
            ["Total money", "Wallet + Bank + all other accounts."],
            ["Net worth", "Total money + money others owe you - money you owe others."],
        ],
        moreTitle: "Other things you can do",
        more: [
            "Dashboard: charts and boxes you can drag, hide and show. Tap a box to see the statement behind it.",
            "Month report and Year report: tables, charts, Excel export and print.",
            "Budget: set a monthly limit per category and get an alert when you reach it.",
            "Recurring entries: rent, salary or any repeating entry is added automatically each month.",
            "Entries page: search, filter, edit, bulk change, trash and restore, and a history of changes.",
            "Backup and restore: download everything as one file from Settings, Data, and restore it any time.",
            "Works in English and Bangla, light and dark theme, and on your phone.",
        ],
        devTitle: "Developer",
        developedBy: "Developed by",
        contact: "Contact",
    },
    bn: {
        title: "টাকাপয়সা সম্পর্কে",
        intro: "টাকাপয়সা একটি ব্যক্তিগত আয়-ব্যয়ের হিসাব রাখার অ্যাপ। আপনি শুধু আয় আর খরচ লেখেন, আর অ্যাপ নিজেই ওয়ালেট, ব্যাংক ও অন্যান্য অ্যাকাউন্টের ব্যালেন্স, সঞ্চয় এবং মাসিক ও বার্ষিক রিপোর্ট বের করে দেয়। কিছু দুইবার লিখতে হয় না, সব ব্যালেন্স আপনার এন্ট্রি থেকে হিসাব হয়।",
        placesTitle: "আপনার টাকা কোথায় থাকে",
        places: [
            ["ওয়ালেট", "হাতের নগদ টাকা। খরচ এখান থেকে হয়।"],
            ["ব্যাংক", "আপনার ব্যাংক অ্যাকাউন্ট। বেতন সাধারণত এখানে আসে।"],
            ["অ্যাকাউন্ট (ঐচ্ছিক)", "বিকাশ, নগদ, দ্বিতীয় ব্যাংক, কার্ড। সেটিংসে Multiple wallets চালু করে অ্যাকাউন্ট ট্যাবে যোগ করুন।"],
        ],
        entryTitle: "ডাটা কীভাবে এন্ট্রি করবেন (এন্ট্রি যোগ)",
        entryIntro: "ধরন বাছুন, তারিখ ঠিক করুন, সারিগুলো পূরণ করে Save চাপুন। একসাথে অনেক সারি দেওয়া যায়। Save না করা পর্যন্ত যা লিখেছেন তা আপনার ডিভাইসে খসড়া হিসেবে থাকে।",
        types: [
            ["খরচ", "যে টাকা খরচ করেছেন। ক্যাটাগরি বাছুন। টাকা ওয়ালেট (বা বাছা অ্যাকাউন্ট) থেকে কমে।"],
            ["আয়", "বেতন, বোনাস, ইনসেনটিভ, অন্য আয়। আয়ের উৎস বাছুন। উৎসের সেটিং অনুযায়ী টাকা ব্যাংকে বা ওয়ালেটে যায়।"],
            ["ব্যাংক উত্তোলন", "ব্যাংক থেকে নগদ তুলেছেন। ব্যাংক কমে, ওয়ালেট বাড়ে। আয়ও নয়, খরচও নয়।"],
            ["ব্যাংকে জমা", "ওয়ালেটের নগদ ব্যাংকে জমা দিয়েছেন। ওয়ালেট কমে, ব্যাংক বাড়ে। আয়ও নয়, খরচও নয়।"],
            ["অন্যান্য ক্যাশ ইন", "যে টাকা আসে কিন্তু আয় নয়: পরিবারের উপহার, ঈদের সালামি, সঞ্চয়। ক্যাশ-ইন উৎস বাছুন। উৎসের সেটিং অনুযায়ী ওয়ালেটে বা ব্যাংকে যায়।"],
            ["ঋণ", "কাউকে ধার দেওয়া বা কারও কাছ থেকে নেওয়া, ব্যক্তির নামসহ: ঋণ দিয়েছি, ফেরত পেয়েছি, ঋণ নিয়েছি, ঋণ শোধ করেছি। এগুলো কখনো আয় বা খরচ নয়। কে কার কাছে কত পাবে তা ঋণ পাতায় দেখা যায়।"],
            ["ট্রান্সফার", "ওয়ালেট, ব্যাংক ও আপনার অ্যাকাউন্টের মধ্যে টাকা সরানো (যেমন ব্যাংক থেকে বিকাশ)। আয়ও নয়, খরচও নয়।"],
        ],
        whenTitle: "কী করলে কী হয়",
        when: [
            ["ব্যাংকে ৫০,০০০ বেতন এলো", "আয় এন্ট্রি দিন (উৎস: বেতন)। ব্যাংক +৫০,০০০, আয় +৫০,০০০, সঞ্চয় +৫০,০০০।"],
            ["ব্যাংক থেকে ৫,০০০ নগদ তুললেন", "ব্যাংক উত্তোলন ৫,০০০ দিন। ব্যাংক -৫,০০০, ওয়ালেট +৫,০০০। সঞ্চয় ৫,০০০ কমবে, কারণ টাকা ব্যাংক থেকে বেরিয়ে গেছে।"],
            ["৮০০ টাকার বাজার করলেন", "খরচ ৮০০ দিন, ক্যাটাগরি বাজার। ওয়ালেট -৮০০, খরচ +৮০০।"],
            ["কেউ ঈদে ২,০০০ টাকা উপহার দিল", "অন্যান্য ক্যাশ ইন ২,০০০ দিন। ওয়ালেটে (বা উৎস ব্যাংক হলে ব্যাংকে) যোগ হবে। এটি আয় হিসেবে গোনা হবে না।"],
            ["বন্ধুকে ১,০০০ টাকা ধার দিলেন", "ঋণ দিয়েছি ১,০০০ দিন, নামসহ। ওয়ালেট -১,০০০, আর বন্ধু এখন আপনাকে ১,০০০ দেবে। ফেরত দিলে ঋণ ফেরত পেয়েছি দিন।"],
            ["ব্যাংক থেকে বিকাশে ৩,০০০ পাঠালেন", "ট্রান্সফার দিন, ব্যাংক থেকে বিকাশ। ব্যাংক -৩,০০০, বিকাশ +৩,০০০। মোট টাকা বদলায় না।"],
            ["বিকাশ থেকে ৫০০ টাকার বিল দিলেন", "খরচ ৫০০ দিন ও বিকাশ অ্যাকাউন্ট বাছুন। বিকাশ -৫০০, ওয়ালেট বদলায় না।"],
            ["পকেটের নগদ অ্যাপের সাথে মিলছে না", "মাসিক রিপোর্ট, ওয়ালেট অংশ, Adjustment ঘরে পার্থক্যটা লিখুন। নোট গুনে অ্যাপের সাথে মেলাতে Cash count ব্যবহার করুন।"],
        ],
        summaryTitle: "সামারির সংখ্যাগুলোর মানে",
        summary: [
            ["আয়", "ওই সময়ের সব আয় এন্ট্রি (বেতন, বোনাস, অন্য আয়)। অন্যান্য ক্যাশ ইন ও ঋণ ধরা হয় না।"],
            ["খরচ", "ওই সময়ের সব খরচ।"],
            ["উদ্বৃত্ত / ঘাটতি", "আয় বিয়োগ খরচ।"],
            ["সঞ্চয় (ব্যাংকে থাকা)", "ব্যাংকে আসা আয় বিয়োগ ব্যাংক থেকে তোলা টাকা। অর্থাৎ আয়ের যে অংশ ব্যাংকে রয়ে গেছে।"],
            ["ব্যাংক ব্যালেন্স", "শুরুর ব্যাংক + ব্যাংকে আসা আয় ও ক্যাশ ইন + জমা - উত্তোলন +/- ট্রান্সফার +/- অ্যাডজাস্টমেন্ট। এটি ব্যাংক স্টেটমেন্টের সাথে মেলার কথা।"],
            ["ওয়ালেট ব্যালেন্স", "শুরুর ওয়ালেট + উত্তোলন + অন্যান্য ক্যাশ ইন + ওয়ালেটে আসা আয় + ঋণ আসা - ঋণ যাওয়া - খরচ - জমা +/- ট্রান্সফার +/- অ্যাডজাস্টমেন্ট। এটি আপনার নগদ গোনার সাথে মেলার কথা।"],
            ["মোট টাকা", "ওয়ালেট + ব্যাংক + অন্যান্য সব অ্যাকাউন্ট।"],
            ["নিট সম্পদ", "মোট টাকা + অন্যরা আপনাকে যা দেবে - আপনি অন্যদের যা দেবেন।"],
        ],
        moreTitle: "আরও যা যা করা যায়",
        more: [
            "ড্যাশবোর্ড: চার্ট ও বক্স, যেগুলো টেনে সাজানো, লুকানো ও দেখানো যায়। বক্সে চাপলে তার পেছনের স্টেটমেন্ট দেখা যায়।",
            "মাসিক ও বার্ষিক রিপোর্ট: টেবিল, চার্ট, Excel এক্সপোর্ট ও প্রিন্ট।",
            "বাজেট: প্রতি ক্যাটাগরির মাসিক সীমা ঠিক করুন, সীমায় পৌঁছালে সতর্কবার্তা পাবেন।",
            "রিকারিং এন্ট্রি: ভাড়া, বেতন বা যেকোনো নিয়মিত এন্ট্রি প্রতি মাসে নিজে থেকে যোগ হয়।",
            "এন্ট্রি পাতা: খোঁজা, ফিল্টার, এডিট, একসাথে বদলানো, ট্র্যাশ ও পুনরুদ্ধার, এবং পরিবর্তনের ইতিহাস।",
            "ব্যাকআপ ও রিস্টোর: সেটিংস, ডাটা থেকে সবকিছু একটি ফাইলে নামান এবং যেকোনো সময় ফিরিয়ে আনুন।",
            "ইংরেজি ও বাংলা, লাইট ও ডার্ক থিম, এবং মোবাইলেও কাজ করে।",
        ],
        devTitle: "ডেভেলপার",
        developedBy: "তৈরি করেছেন",
        contact: "যোগাযোগ",
    },
};

const Section = ({ title, children }) => (
    <section className="bg-base-100 border border-base-300 rounded-box p-4 space-y-3">
        <h2 className="font-bold text-lg">{title}</h2>
        {children}
    </section>
);

// Two columns: name | explanation. Stacks on a phone.
const Pairs = ({ items }) => (
    <div className="divide-y divide-base-300">
        {items.map(([a, b]) => (
            <div key={a} className="py-2 grid grid-cols-1 sm:grid-cols-[14rem_1fr] gap-1 sm:gap-4">
                <div className="font-semibold">{a}</div>
                <div className="opacity-90">{b}</div>
            </div>
        ))}
    </div>
);

const About = () => {
    const { lang } = useSite();
    const c = CONTENT[lang] || CONTENT.en;

    return (
        <div className="max-w-4xl mx-auto space-y-3 min-w-0">
            <div className="bg-base-100 border border-base-300 rounded-box p-4">
                <h1 className="text-2xl font-bold mb-2">{c.title}</h1>
                <p className="opacity-90">{c.intro}</p>
            </div>

            <Section title={c.placesTitle}>
                <Pairs items={c.places}></Pairs>
            </Section>

            <Section title={c.entryTitle}>
                <p className="opacity-90">{c.entryIntro}</p>
                <Pairs items={c.types}></Pairs>
            </Section>

            <Section title={c.whenTitle}>
                <Pairs items={c.when}></Pairs>
            </Section>

            <Section title={c.summaryTitle}>
                <Pairs items={c.summary}></Pairs>
            </Section>

            <Section title={c.moreTitle}>
                <ul className="list-disc pl-5 space-y-1 opacity-90">
                    {c.more.map((m) => (
                        <li key={m}>{m}</li>
                    ))}
                </ul>
            </Section>

            <Section title={c.devTitle}>
                <div className="flex flex-col gap-2">
                    <div className="flex items-center gap-2">
                        <FaUserTie className="opacity-70"></FaUserTie>
                        <span className="opacity-70">{c.developedBy}:</span>
                        <b>{DEVELOPER}</b>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                        <FaEnvelope className="opacity-70"></FaEnvelope>
                        <span className="opacity-70">{c.contact}:</span>
                        <a className="link link-primary break-all" href={`mailto:${EMAIL}`}>
                            {EMAIL}
                        </a>
                    </div>
                </div>
            </Section>
        </div>
    );
};

export default About;
