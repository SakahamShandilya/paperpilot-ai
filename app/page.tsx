import Link from "next/link";

const features = [
  {
    number: "01",
    title: "AI Topic Generator",
    description:
      "Enter topics, chapters, class, and marks to generate structured question papers.",
    icon: "✦",
  },
  {
    number: "02",
    title: "Scan Paper to PDF",
    description:
      "Upload a photo of a printed or handwritten paper and convert it into a clean PDF.",
    icon: "📷",
  },
  {
    number: "03",
    title: "Print-Ready Formatting",
    description:
      "Clean headers, clear sections, and answer key toggle ready for printing.",
    icon: "▧",
  },
];

export default function Home() {
  return (
    <main className="min-h-screen bg-[#f8fafc] text-[#14213d]">
      <nav className="mx-auto flex max-w-7xl items-center justify-between px-6 py-6">
        <Link href="/" className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-700 text-xl font-bold text-white">
            P
          </div>
          <span className="text-xl font-bold tracking-tight">
            PaperPilot <span className="text-blue-700">AI</span>
          </span>
        </Link>

        <div className="hidden items-center gap-9 text-sm font-medium text-slate-600 md:flex">
          <a href="#features" className="hover:text-blue-700">
            Features
          </a>
          <a href="#how-it-works" className="hover:text-blue-700">
            How it works
          </a>
          <a href="#about" className="hover:text-blue-700">
            About
          </a>
        </div>

        <Link
          href="/create"
          className="rounded-xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-800"
        >
          Get Started →
        </Link>
      </nav>

      <section className="mx-auto grid max-w-7xl items-center gap-14 px-6 py-20 md:grid-cols-2 md:py-28">
        <div>
          <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-blue-100 bg-blue-50 px-4 py-2 text-sm font-medium text-blue-700">
            <span>✦</span> Smart AI for smarter teaching
          </div>

          <h1 className="text-5xl font-bold leading-tight tracking-tight md:text-6xl">
            Create Question Papers
            <span className="block text-blue-700">Without the Hard Work.</span>
          </h1>

          <p className="mt-7 max-w-xl text-lg leading-8 text-slate-600">
            Turn topics, questions and study materials into professional
            examination papers in minutes. No AI knowledge or complicated
            prompts required.
          </p>

          <div className="mt-9 flex flex-wrap gap-4">
            <Link
              href="/create"
              className="rounded-xl bg-blue-700 px-7 py-4 font-semibold text-white shadow-lg shadow-blue-200 hover:bg-blue-800"
            >
              Create Your First Paper →
            </Link>
            <a
              href="#how-it-works"
              className="rounded-xl border border-slate-300 bg-white px-7 py-4 font-semibold text-slate-700 hover:bg-slate-50"
            >
              Explore Features
            </a>
          </div>

          <p className="mt-7 text-sm text-slate-500">
            Built for school teachers across India.
          </p>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl shadow-slate-200/70">
          <div className="flex items-center justify-between border-b border-slate-100 pb-5">
            <div>
              <p className="font-bold">Paper Preview</p>
              <p className="mt-1 text-xs text-slate-500">
                AI generated examination
              </p>
            </div>
            <span className="rounded-lg bg-green-50 px-3 py-2 text-xs font-semibold text-green-700">
              Sample
            </span>
          </div>

          <div className="mx-auto my-7 max-w-sm border border-slate-200 p-6 shadow-sm">
            <p className="text-center text-xs font-bold tracking-widest text-blue-700">
              SCHOOL EXAMINATION
            </p>
            <h2 className="mt-3 text-center text-xl font-bold">Mathematics</h2>
            <p className="mt-2 text-center text-xs text-slate-500">
              Class VIII · Sample Paper
            </p>

            <div className="mt-6 flex justify-between border-y border-slate-200 py-3 text-xs font-semibold">
              <span>Time: 2 Hours</span>
              <span>Maximum Marks: 50</span>
            </div>

            <p className="mt-5 text-sm font-bold">Section A – MCQs</p>
            <div className="mt-4 space-y-4 text-xs leading-5 text-slate-600">
              <p>
                1. Solve: 2x + 5 = 15. <span className="float-right">[1]</span>
              </p>
              <p>
                2. What is the value of x² when x = 3?{" "}
                <span className="float-right">[1]</span>
              </p>
              <p>
                3. Define a linear equation.{" "}
                <span className="float-right">[2]</span>
              </p>
            </div>

            <div className="mt-7 rounded-lg bg-blue-50 p-3 text-center text-xs font-medium text-blue-700">
              ✦ Professionally structured by PaperPilot AI
            </div>
          </div>

          <p className="text-center text-xs text-slate-400">
            Illustrative preview · Not an actual generated paper
          </p>
        </div>
      </section>

      <section
        id="features"
        className="border-y border-slate-200 bg-white px-6 py-20"
      >
        <div className="mx-auto max-w-7xl">
          <div className="text-center">
            <p className="text-sm font-bold uppercase tracking-widest text-blue-700">
              Powerful Features
            </p>
            <h2 className="mt-3 text-3xl font-bold md:text-4xl">
              Everything a teacher needs
            </h2>
            <p className="mt-4 text-slate-500">
              Less time formatting. More time teaching.
            </p>
          </div>

          <div className="mt-14 grid gap-6 md:grid-cols-3">
            {features.map((feature) => (
              <div
                key={feature.number}
                className="rounded-2xl border border-slate-200 bg-[#f8fafc] p-8 transition hover:-translate-y-1 hover:shadow-lg"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-100 text-2xl text-blue-700">
                  {feature.icon}
                </div>
                <p className="mt-7 text-xs font-bold text-blue-700">
                  FEATURE {feature.number}
                </p>
                <h3 className="mt-3 text-xl font-bold">{feature.title}</h3>
                <p className="mt-3 leading-7 text-slate-500">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="how-it-works" className="px-6 py-20">
        <div className="mx-auto max-w-5xl text-center">
          <p className="text-sm font-bold uppercase tracking-widest text-blue-700">
            Simple Process
          </p>
          <h2 className="mt-3 text-3xl font-bold">
            Three steps. One professional paper.
          </h2>

          <div className="mt-12 grid gap-8 md:grid-cols-3">
            {[
              ["01", "Choose your mode", "AI topics, photo scan, or upcoming manual."],
              ["02", "Let AI do the work", "AI structures and formats your paper."],
              ["03", "Download and print", "Preview and save as a clean PDF."],
            ].map(([number, title, description]) => (
              <div key={number}>
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-blue-700 text-lg font-bold text-white">
                  {number}
                </div>
                <h3 className="mt-5 text-lg font-bold">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-500">
                  {description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="create" className="px-6 pb-20">
        <div className="mx-auto max-w-5xl rounded-3xl bg-blue-800 px-8 py-14 text-center text-white md:px-16">
          <h2 className="text-3xl font-bold md:text-4xl">
            Teaching is hard enough.
          </h2>
          <p className="mx-auto mt-4 max-w-xl leading-7 text-blue-100">
            Let AI simplify your question-paper creation process. Spend more time
            helping students learn.
          </p>
          <Link
            href="/create"
            className="mt-8 inline-block rounded-xl bg-white px-7 py-4 font-bold text-blue-800 hover:bg-blue-50"
          >
            Create Question Paper →
          </Link>
        </div>
      </section>

      <footer
        id="about"
        className="border-t border-slate-200 bg-white px-6 py-8"
      >
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4">
          <p className="font-bold">
            PaperPilot <span className="text-blue-700">AI</span>
          </p>
          <p className="text-sm text-slate-500">
            Making question-paper creation simpler.
          </p>
          <p className="text-xs text-slate-400">
            © 2026 PaperPilot AI. All rights reserved.
          </p>
        </div>
      </footer>
    </main>
  );
}