import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import HeroPreview from "@/app/components/HeroPreview";
import { auth } from "@/app/lib/auth";
import { Button } from "@/components/ui/button";

// ── Site ─────────────────────────────────────────────────────────────────────
const SITE_NAME = "DataToVideo";
const COPYRIGHT_YEAR = 2025;

// ── Navigation ────────────────────────────────────────────────────────────────
const NAV_LINKS = [
	{ label: "How it works", href: "#how-it-works" },
	{ label: "Template", href: "#template" },
	{ label: "Pricing", href: "#pricing" },
	{ label: "FAQ", href: "#faq" },
];

// ── Hero ──────────────────────────────────────────────────────────────────────
const HERO = {
	badge: "⚡ Data Comparison Video Maker",
	headingLine1: "Turn Your Data Into a",
	headingHighlight: "Viral Comparison Video",
	headingLine2: "in Minutes",
	subtext1: "Upload a spreadsheet. Pick a template. Export your data comparison video.",
	subtext2:
		"Export a 1080p animated comparison video ready to publish on YouTube, Shorts, or Reels.",
	cta: "Make My Comparison Video →",
	trust: ["No watermark", "No editing software", "No installs"],
};

// ── Pain points ───────────────────────────────────────────────────────────────
const PAIN_SECTION = {
	eyebrow: "The problem",
	headingLine1: "You have the stats.",
	headingLine2: "Making the video is the pain.",
	lead: "Creators who want to make comparison videos hit the same walls:",
	ctaBoxText: "Now you upload a spreadsheet and get a",
	ctaBoxHighlight: "1080p animated comparison video in minutes.",
	ctaBoxSuffix: "No designer, no software, no watermark.",
};

const PAIN_POINTS = [
	{
		x: "✗",
		text: "You hire a motion designer: $500–$2,000 per video, week-long wait, revisions cost extra",
	},
	{
		x: "✗",
		text: "You try After Effects: 40-hour learning curve, still looks generic, local render takes forever",
	},
	{
		x: "✗",
		text: "You screen-record a template: blurry output, no real animations, immediately looks low-effort",
	},
	{
		x: "✗",
		text: 'You find a "free" online tool: 720p cap, watermark on export, you animate every stat by hand',
	},
];

// ── How it works ──────────────────────────────────────────────────────────────
const HOW_IT_WORKS_SECTION = {
	eyebrow: "Process",
	headingLine1: "Three steps.",
	headingLine2: "One comparison video.",
	lead: "No timeline scrubbing. No render farms. Data in, video out.",
};

const HOW_IT_WORKS_STEPS = [
	{
		n: "1",
		title: "Fill the spreadsheet",
		desc: "Download the starter .xlsx for your template. Fill in your stats: names, values, percentages, whatever your comparison needs.",
	},
	{
		n: "2",
		title: "Configure your video",
		desc: "Upload your sheet, choose a theme (dark, light, or neon), and pick aspect ratio: landscape for YouTube, portrait for Shorts.",
	},
	{
		n: "3",
		title: "Export MP4, done",
		desc: "Click Export MP4. Cloud render starts immediately. Your 1080p MP4 is ready in under 5 minutes. Download and publish anywhere.",
	},
];

// ── Template ──────────────────────────────────────────────────────────────────
const TEMPLATE_SECTION = {
	eyebrow: "Template",
	headingLine1: "The comparison video",
	headingLine2: "template.",
	lead: "Comes with a downloadable .xlsx starter. Fill in your stats, upload, and render.",
};

const TEMPLATE_DEMO = {
	cards: [
		{ num: "99.9%", sub: "OF PEOPLE", lbl: "Ultra Rare" },
		{ num: "1 in 100", sub: "WORLDWIDE", lbl: "Very Rare" },
		{ num: "37.2T", sub: "CELLS IN YOU", lbl: "Complexity" },
	],
	badge: "Comparison video",
	name: "Stats Cards",
	description:
		"Animated hexagon stat cards with count-up numbers. The exact format behind viral probability comparison videos: “How rare are you?”, survival odds, world records.",
	cta: "Use this template →",
};

// ── Features ──────────────────────────────────────────────────────────────────
const FEATURES_SECTION = {
	eyebrow: "What's included",
	headingLine1: "Everything you need.",
	headingLine2: "Nothing you don't.",
	lead: "Built for creators who have data and need a comparison video, not for motion designers.",
};

const FEATURES = [
	"1080p HD MP4 output",
	"16:9 or 9:16 aspect ratio",
	"Count-up number animations",
	"Dark, light, or neon theme",
	"No watermark on export",
	"Instant download after render",
	"Renders in under 5 minutes",
	"Commercial use included",
	"Customizable colors & fonts",
	"Cloud rendering, no installs",
];

// ── Pricing ───────────────────────────────────────────────────────────────────
const PRICING_SECTION = {
	eyebrow: "Pricing",
	headingLine1: "One plan.",
	headingLine2: "Unlimited videos.",
	lead: "Export as many videos as you want. Cancel any time.",
	plan: {
		badge: "Monthly",
		currency: "$",
		price: "10",
		period: "/ month",
		description: "Unlimited video exports. Cancel any time from your dashboard.",
		features: [
			"Unlimited video exports",
			"1080p HD MP4 output",
			"16:9 & 9:16 aspect ratio",
			"Stats Cards template",
			"Dark, light, or neon theme",
			"No watermark on export",
			"Instant download",
			"Renders in under 5 minutes",
			"Commercial use included",
			"Customizable colors & fonts",
		],
		cta: "Start Making Videos →",
		trust: "No watermark · Cancel any time",
	},
};

// ── FAQ ───────────────────────────────────────────────────────────────────────
const FAQ_SECTION = {
	eyebrow: "FAQ",
	heading: "Questions answered.",
	lead: "Everything you need to know before your first render.",
};

const FAQS = [
	{
		q: "How do I make a data comparison video?",
		a: "Download the .xlsx template, fill in your stats, upload it, pick a theme and aspect ratio, then export. DataToVideo renders the animated comparison video in the cloud — no editing software needed.",
	},
	{
		q: "What's the best software for making a data comparison video?",
		a: "General editors like After Effects or CapCut require manual animation work for every stat. DataToVideo is built specifically for spreadsheet-to-video: upload your data and get a rendered comparison video without touching a timeline.",
	},
	{
		q: "How much does a data comparison video cost?",
		a: "$10/month for unlimited exports — no per-video fee, no watermark. Cancel any time from your dashboard.",
	},
	{
		q: "What file format do I need?",
		a: "We use .xlsx (Excel) files only. Each template comes with a downloadable starter spreadsheet. Fill in your data and upload.",
	},
	{
		q: "How long does rendering take?",
		a: "Most videos render in under 5 minutes. We use Remotion Lambda for parallel cloud rendering that scales automatically with video length.",
	},
	{
		q: "Can I use the video commercially?",
		a: "Yes. Once you pay and download, the MP4 is yours. YouTube, Instagram, client decks, TV. No restrictions.",
	},
	{
		q: "What happens if the render fails?",
		a: "If a render fails you are not charged. Status shows FAILED and you can re-submit after fixing your data.",
	},
	{
		q: "Is there a subscription?",
		a: "$10/month gives you unlimited video exports. Cancel any time from your dashboard — no lock-in, no per-video fees.",
	},
	{
		q: "What aspect ratios are supported?",
		a: "Both 16:9 (1920×1080, landscape) and 9:16 (1080×1920, portrait). Choose when you configure your project.",
	},
	{
		q: "Do I need any software installed?",
		a: "Nothing. The entire tool is browser-based. Upload your spreadsheet, configure, pay, and download your MP4.",
	},
];

// ── Final CTA ─────────────────────────────────────────────────────────────────
const FINAL_CTA = {
	headingLine1: "Ready to make your",
	headingLine2: "comparison video?",
	subtext:
		"Spreadsheet to 1080p video in under 5 minutes. No design skills required.",
	cta: "Make My Video Now →",
};

// ── Logo ──────────────────────────────────────────────────────────────────────
const Logo = ({ size = 26, dim = false }: { size?: number; dim?: boolean }) => (
	<svg
		xmlns="http://www.w3.org/2000/svg"
		viewBox="0 0 32 32"
		width={size}
		height={size}
		className={`shrink-0${dim ? " opacity-60" : ""}`}
	>
		<rect width="32" height="32" rx="7" fill="#FF2020" />
		<path d="M5 6 L5 26 L10 26 L10 21 L25 16 L10 11 L10 6 Z" fill="white" />
	</svg>
);

// ── Layout helpers ────────────────────────────────────────────────────────────
const Eyebrow = ({
	children,
	center,
}: {
	children: React.ReactNode;
	center?: boolean;
}) => (
	<div
		className={`text-[11px] font-bold tracking-[0.12em] uppercase text-brand mb-3${center ? " text-center" : ""}`}
	>
		{children}
	</div>
);

const SectionHeading = ({
	children,
	center,
}: {
	children: React.ReactNode;
	center?: boolean;
}) => (
	<h2
		className={`text-[clamp(26px,3.5vw,36px)] font-extrabold leading-[1.18] tracking-[-0.03em] text-[#0A0A0A] mb-4${center ? " text-center" : ""}`}
	>
		{children}
	</h2>
);

const Lead = ({
	children,
	center,
}: {
	children: React.ReactNode;
	center?: boolean;
}) => (
	<p
		className={`text-base leading-[1.65] text-[#555]${center ? " text-center" : ""}`}
	>
		{children}
	</p>
);

// ── Stats Cards template preview (hexagon stat cards, brand red) ──────────────
const StatsCardsPreview = ({
	cards,
}: {
	cards: { num: string; sub: string; lbl: string }[];
}) => (
	<div className="bg-black">
		<div className="grid grid-cols-3 divide-x divide-white/10">
			{cards.map((c) => (
				<div
					key={c.lbl}
					className="relative flex flex-col items-center justify-center py-12 px-3 max-sm:py-8"
				>
					<div
						className="absolute w-20 h-20 rounded-full bg-brand/40 blur-2xl"
						aria-hidden
					/>
					<div
						className="relative w-[104px] h-[120px] flex flex-col items-center justify-center text-center shadow-[0_8px_24px_rgba(255,32,32,0.45)] max-sm:w-20 max-sm:h-[92px]"
						style={{
							clipPath:
								"polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%)",
							background:
								"linear-gradient(160deg, #FF7A7A 0%, #FF2020 45%, #8A0000 100%)",
						}}
					>
						<div className="text-[19px] font-extrabold text-white tracking-[-0.02em] max-sm:text-[15px]">
							{c.num}
						</div>
						<div className="mt-1 text-[9px] font-bold text-white/75 tracking-[0.08em] uppercase max-sm:text-[7px]">
							{c.sub}
						</div>
					</div>
				</div>
			))}
		</div>
		<div className="grid grid-cols-3 divide-x divide-[#222] border-t border-white/10 bg-white">
			{cards.map((c) => (
				<div
					key={c.lbl}
					className="py-4 text-center text-lg font-extrabold text-[#0A0A0A] tracking-[-0.02em] max-sm:text-sm max-sm:py-3"
				>
					{c.lbl}
				</div>
			))}
		</div>
		<div className="h-1.5 bg-black" />
	</div>
);

export default async function LandingPage() {
	const session = await auth.api.getSession({ headers: await headers() });
	if (session) redirect("/dashboard");
	const cta = "/sign-in";

	const footerLinks = [
		{ label: "Templates", href: "/templates" },
		{ label: "How it works", href: "#how-it-works" },
		{ label: "Pricing", href: "#pricing" },
		{ label: "FAQ", href: "#faq" },
		{ label: "Sign in", href: cta },
		{ label: "Privacy", href: "/privacy" },
		{ label: "Terms", href: "/terms" },
	];

	const faqJsonLd = {
		"@context": "https://schema.org",
		"@type": "FAQPage",
		mainEntity: FAQS.map(({ q, a }) => ({
			"@type": "Question",
			name: q,
			acceptedAnswer: { "@type": "Answer", text: a },
		})),
	};

	return (
		<div className="bg-white text-[#111] min-h-screen overflow-x-hidden antialiased">
			<script
				type="application/ld+json"
				dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
			/>
			{/* ── Nav ── */}
			<nav className="sticky top-0 z-[100] bg-white border-b border-[#EBEBEB] px-8 h-14 flex items-center justify-between max-sm:px-4">
				<Link
					href="/"
					className="flex items-center gap-[9px] font-extrabold text-base text-[#111] tracking-[-0.03em] no-underline"
				>
					<Logo />
					Data<span className="text-brand">To</span>Video
				</Link>
				<ul className="flex items-center gap-7 list-none max-sm:hidden">
					{NAV_LINKS.map(({ label, href }) => (
						<li key={label}>
							<Link
								href={href}
								className="text-[13.5px] font-medium text-[#555] hover:text-[#111] transition-colors no-underline"
							>
								{label}
							</Link>
						</li>
					))}
				</ul>
				<Button
					asChild
					size="sm"
					className="bg-brand hover:bg-brand-dark text-white font-bold text-[13.5px] max-[400px]:hidden"
				>
					<Link href={cta}>Make a video →</Link>
				</Button>
			</nav>

			{/* ── Hero ── */}
			<div className="py-20 pb-16 text-center max-sm:py-12 max-sm:pb-9">
				<div className="max-w-[700px] mx-auto px-6">
					<div className="inline-block px-[14px] py-[5px] bg-brand-muted border border-brand-border rounded-full text-xs font-bold text-brand tracking-[0.04em] uppercase mb-6">
						{HERO.badge}
					</div>
					<h1 className="text-[clamp(34px,5.5vw,52px)] font-extrabold leading-[1.12] tracking-[-0.03em] text-[#0A0A0A] mb-5 max-[400px]:text-[28px]">
						{HERO.headingLine1}
						<br />
						<em className="not-italic text-brand">{HERO.headingHighlight}</em>
						<br />
						{HERO.headingLine2}
					</h1>
					<p className="text-[17px] leading-[1.65] text-[#555] max-w-[540px] mx-auto mb-9 max-sm:text-[15px]">
						{HERO.subtext1}
						<br />
						{HERO.subtext2}
					</p>
					<Button
						asChild
						className="h-auto px-9 py-4 bg-brand hover:bg-brand-dark text-white text-base font-bold rounded-lg tracking-[-0.01em] shadow-[0_4px_16px_rgba(255,32,32,0.28)] hover:-translate-y-px hover:shadow-[0_6px_24px_rgba(255,32,32,0.36)] max-[400px]:w-full max-[400px]:justify-center max-[400px]:px-6 max-[400px]:text-[15px]"
					>
						<Link href={cta}>{HERO.cta}</Link>
					</Button>
					<p className="mt-8 text-[12.5px] text-[#999] tracking-[0.02em] max-sm:text-[11px]">
						{HERO.trust.map((item, i) => (
							<span key={item}>
								{item}
								{i < HERO.trust.length - 1 && (
									<span className="mx-2 max-sm:mx-1">·</span>
								)}
							</span>
						))}
					</p>
					<HeroPreview />
				</div>
			</div>

			<hr className="border-0 border-t border-[#EBEBEB]" />

			{/* ── Pain Points ── */}
			<div className="py-[72px] bg-[#F7F7F7] max-md:py-14 max-sm:py-12">
				<div className="max-w-[700px] mx-auto px-6">
					<Eyebrow>{PAIN_SECTION.eyebrow}</Eyebrow>
					<SectionHeading>
						{PAIN_SECTION.headingLine1}
						<br />
						{PAIN_SECTION.headingLine2}
					</SectionHeading>
					<Lead>{PAIN_SECTION.lead}</Lead>
					<ul className="mt-9 flex flex-col gap-4 list-none">
						{PAIN_POINTS.map(({ x, text }) => (
							<li
								key={text}
								className="flex gap-3.5 items-start px-5 py-4 bg-white border border-[#EBEBEB] [border-left:3px_solid_#FF2020] rounded-lg text-[14.5px] text-[#333] leading-[1.5]"
							>
								<span className="text-base text-brand font-bold shrink-0 mt-[1px]">
									{x}
								</span>
								{text}
							</li>
						))}
					</ul>
					<div className="mt-9 px-6 py-6 bg-white border-2 border-brand rounded-[10px] text-center max-sm:px-[18px]">
						<p className="text-base font-semibold text-[#111] leading-[1.5] max-sm:text-[14.5px]">
							{PAIN_SECTION.ctaBoxText}{" "}
							<strong className="text-brand">
								{PAIN_SECTION.ctaBoxHighlight}
							</strong>{" "}
							{PAIN_SECTION.ctaBoxSuffix}
						</p>
					</div>
				</div>
			</div>

			<hr className="border-0 border-t border-[#EBEBEB]" />

			{/* ── How it works ── */}
			<div
				id="how-it-works"
				className="py-[72px] max-md:py-14 max-sm:py-12"
			>
				<div className="max-w-[700px] mx-auto px-6">
					<Eyebrow>{HOW_IT_WORKS_SECTION.eyebrow}</Eyebrow>
					<SectionHeading>
						{HOW_IT_WORKS_SECTION.headingLine1}
						<br />
						{HOW_IT_WORKS_SECTION.headingLine2}
					</SectionHeading>
					<Lead>{HOW_IT_WORKS_SECTION.lead}</Lead>
					<div className="mt-12 flex flex-col">
						{HOW_IT_WORKS_STEPS.map(({ n, title, desc }) => (
							<div
								key={n}
								className="flex gap-6 items-start py-7 border-b border-[#EBEBEB] last:border-b-0 max-sm:gap-4 max-sm:py-[22px]"
							>
								<div className="w-11 h-11 rounded-full bg-brand text-white text-base font-extrabold flex items-center justify-center shrink-0 tracking-[-0.02em]">
									{n}
								</div>
								<div>
									<div className="text-[17px] font-bold text-[#111] mb-1.5 tracking-[-0.02em]">
										{title}
									</div>
									<p className="text-[14.5px] text-[#666] leading-[1.6]">
										{desc}
									</p>
								</div>
							</div>
						))}
					</div>
				</div>
			</div>

			<hr className="border-0 border-t border-[#EBEBEB]" />

			{/* ── Template ── */}
			<div
				id="template"
				className="py-[72px] bg-[#F7F7F7] max-md:py-14 max-sm:py-12"
			>
				<div className="max-w-[700px] mx-auto px-6">
					<Eyebrow>{TEMPLATE_SECTION.eyebrow}</Eyebrow>
					<SectionHeading>
						{TEMPLATE_SECTION.headingLine1}
						<br />
						{TEMPLATE_SECTION.headingLine2}
					</SectionHeading>
					<Lead>{TEMPLATE_SECTION.lead}</Lead>
					<Link
						href={cta}
						className="mt-10 border border-[#EBEBEB] rounded-xl overflow-hidden block transition-all duration-200 hover:shadow-[0_8px_32px_rgba(0,0,0,0.1)] hover:-translate-y-0.5 no-underline"
					>
						<StatsCardsPreview cards={TEMPLATE_DEMO.cards} />
						<div className="p-6 border-t border-[#EBEBEB]">
							<div className="inline-block px-2.5 py-[3px] bg-brand-muted border border-brand-border text-brand text-[11px] font-bold tracking-[0.06em] uppercase rounded mb-2.5">
								{TEMPLATE_DEMO.badge}
							</div>
							<div className="text-xl font-extrabold text-[#111] tracking-[-0.03em] mb-2">
								{TEMPLATE_DEMO.name}
							</div>
							<p className="text-sm text-[#666] leading-[1.6] mb-4">
								{TEMPLATE_DEMO.description}
							</p>
							<div className="text-sm font-bold text-brand flex items-center gap-1.5">
								{TEMPLATE_DEMO.cta}
							</div>
						</div>
					</Link>
				</div>
			</div>

			<hr className="border-0 border-t border-[#EBEBEB]" />

			{/* ── Features ── */}
			<div className="py-[72px] max-md:py-14 max-sm:py-12">
				<div className="max-w-[700px] mx-auto px-6">
					<Eyebrow>{FEATURES_SECTION.eyebrow}</Eyebrow>
					<SectionHeading>
						{FEATURES_SECTION.headingLine1}
						<br />
						{FEATURES_SECTION.headingLine2}
					</SectionHeading>
					<Lead>{FEATURES_SECTION.lead}</Lead>
					<ul className="mt-10 grid grid-cols-2 gap-y-3 gap-x-6 list-none max-sm:grid-cols-1">
						{FEATURES.map((f) => (
							<li
								key={f}
								className="flex items-center gap-2.5 text-[14.5px] text-[#333] font-medium"
							>
								<span className="w-5 h-5 rounded-full bg-brand text-white text-[10px] font-bold flex items-center justify-center shrink-0">
									✓
								</span>
								{f}
							</li>
						))}
					</ul>
				</div>
			</div>

			<hr className="border-0 border-t border-[#EBEBEB]" />

			{/* ── Pricing ── */}
			<div
				id="pricing"
				className="py-[72px] bg-[#F7F7F7] max-md:py-14 max-sm:py-12"
			>
				<div className="max-w-[700px] mx-auto px-6">
					<Eyebrow center>{PRICING_SECTION.eyebrow}</Eyebrow>
					<SectionHeading center>
						{PRICING_SECTION.headingLine1}
						<br />
						{PRICING_SECTION.headingLine2}
					</SectionHeading>
					<Lead center>{PRICING_SECTION.lead}</Lead>
					<div className="mt-10 border-2 border-brand rounded-2xl overflow-hidden max-w-[480px] mx-auto max-sm:rounded-xl">
						<div className="p-10 pb-8 border-b border-[#EBEBEB] max-sm:p-7 max-sm:pb-6 max-[400px]:p-6 max-[400px]:pb-5">
							<div className="inline-block px-3 py-1 bg-brand-muted border border-brand-border text-brand text-[11px] font-bold tracking-[0.08em] uppercase rounded-full mb-5">
								{PRICING_SECTION.plan.badge}
							</div>
							<div className="flex items-start gap-1 mb-2">
								<span className="text-[22px] font-extrabold text-[#111] mt-2 tracking-[-0.02em]">
									{PRICING_SECTION.plan.currency}
								</span>
								<span className="text-[72px] font-extrabold leading-none text-brand tracking-[-0.04em] max-sm:text-[56px]">
									{PRICING_SECTION.plan.price}
								</span>
								<span className="text-xs font-semibold text-[#999] tracking-[0.04em] uppercase self-end pb-2.5">
									{PRICING_SECTION.plan.period}
								</span>
							</div>
							<p className="text-sm text-[#666] leading-[1.6] mt-2">
								{PRICING_SECTION.plan.description}
							</p>
						</div>
						<ul className="px-10 py-7 border-b border-[#EBEBEB] list-none grid grid-cols-2 gap-3 max-md:grid-cols-1 max-sm:px-6 max-sm:py-5 max-[400px]:px-4">
							{PRICING_SECTION.plan.features.map((f) => (
								<li
									key={f}
									className="flex items-center gap-2 text-[13px] text-[#444] font-medium"
								>
									<span className="text-brand font-bold text-[13px] shrink-0">
										✓
									</span>
									{f}
								</li>
							))}
						</ul>
						<div className="px-10 py-7 max-sm:px-6 max-sm:py-5 max-[400px]:p-4">
							<Button
								asChild
								className="h-auto w-full py-4 bg-brand hover:bg-brand-dark text-white text-[15px] font-bold rounded-lg tracking-[-0.01em] shadow-[0_4px_16px_rgba(255,32,32,0.24)] hover:-translate-y-px"
							>
								<Link href={cta}>{PRICING_SECTION.plan.cta}</Link>
							</Button>
							<p className="text-center text-xs text-[#999] mt-3.5 tracking-[0.02em]">
								{PRICING_SECTION.plan.trust}
							</p>
						</div>
					</div>
				</div>
			</div>

			<hr className="border-0 border-t border-[#EBEBEB]" />

			{/* ── FAQ ── */}
			<div
				id="faq"
				className="py-[72px] max-md:py-14 max-sm:py-12"
			>
				<div className="max-w-[700px] mx-auto px-6">
					<Eyebrow>{FAQ_SECTION.eyebrow}</Eyebrow>
					<SectionHeading>{FAQ_SECTION.heading}</SectionHeading>
					<Lead>{FAQ_SECTION.lead}</Lead>
					<div className="mt-10">
						{FAQS.map(({ q, a }) => (
							<details
								key={q}
								className="group border-b border-[#EBEBEB] first:border-t first:border-[#EBEBEB]"
							>
								<summary className="flex items-start justify-between py-5 cursor-pointer list-none gap-6 [&::-webkit-details-marker]:hidden">
									<span className="text-[15px] font-semibold text-[#111] leading-[1.4]">
										{q}
									</span>
									<span className="text-xl text-[#999] shrink-0 font-light transition-all duration-200 mt-[1px] group-open:text-brand group-open:rotate-45">
										+
									</span>
								</summary>
								<div className="pb-5 text-sm text-[#666] leading-[1.72] max-w-[560px]">
									{a}
								</div>
							</details>
						))}
					</div>
				</div>
			</div>

			{/* ── Final CTA ── */}
			<div className="py-[72px] bg-brand max-sm:py-12">
				<div className="px-6 text-center">
					<h2 className="text-[clamp(28px,4vw,42px)] font-extrabold text-white tracking-[-0.03em] leading-[1.15] mb-4">
						{FINAL_CTA.headingLine1}
						<br />
						{FINAL_CTA.headingLine2}
					</h2>
					<p className="text-base text-white/75 mb-9 leading-[1.6]">
						{FINAL_CTA.subtext}
					</p>
					<Button
						asChild
						className="h-auto inline-flex px-10 py-4 bg-white text-brand hover:bg-brand-muted text-base font-extrabold rounded-lg tracking-[-0.02em] hover:-translate-y-px max-sm:px-7 max-sm:text-[15px]"
					>
						<Link href={cta}>{FINAL_CTA.cta}</Link>
					</Button>
				</div>
			</div>

			{/* ── Footer ── */}
			<footer className="px-8 py-7 border-t border-[#EBEBEB] flex items-center justify-between flex-wrap gap-4 bg-white max-sm:flex-col max-sm:items-start max-sm:gap-3 max-sm:px-4 max-sm:py-6">
				<Link
					href="/"
					className="flex items-center gap-[7px] text-[13px] font-bold text-[#999] tracking-[-0.01em] no-underline"
				>
					<Logo size={18} dim />
					Data<span className="text-brand">To</span>Video
				</Link>
				<div className="flex gap-6 flex-wrap max-sm:gap-3.5">
					{footerLinks.map(({ label, href }) => (
						<Link
							key={label}
							href={href}
							className="text-[12.5px] text-[#999] hover:text-[#555] transition-colors no-underline"
						>
							{label}
						</Link>
					))}
				</div>
				<span className="text-xs text-[#BBB]">
					© {COPYRIGHT_YEAR} {SITE_NAME}
				</span>
			</footer>
		</div>
	);
}
