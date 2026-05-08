import { Link } from "react-router-dom";
import { Database, FileUp, GitFork, MessageSquareText } from "lucide-react";

const features = [
  { icon: FileUp, title: "Upload anything useful", text: "Text notes, PDFs, screenshots, slides, and lecture audio." },
  { icon: Database, title: "Better retrieval", text: "Vector search is reranked with question keywords for sharper answers." },
  { icon: GitFork, title: "Clear concept graph", text: "Documents, concepts, and related ideas are mapped visually." },
  { icon: MessageSquareText, title: "Teaching answers", text: "Answers include direct responses, details, takeaways, and citations." },
];

export default function Home() {
  return (
    <div className="page-shell">
      <section className="grid gap-8 py-10 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
        <div>
          <p className="text-sm font-bold uppercase tracking-wide text-clay">Student-ready Graph RAG</p>
          <h1 className="mt-3 text-4xl font-black leading-tight text-ink md:text-5xl">
            Multi-Modal Educational Notes Assistant
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-8 text-ink/70">
            Upload class material, ask exactly what you need, and get clearer explanations grounded in your own notes with citations.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link className="focus-ring rounded-md bg-ink px-5 py-3 text-sm font-bold text-white hover:bg-ocean" to="/upload">
              Start uploading
            </Link>
            <Link className="focus-ring rounded-md border border-ink/15 bg-white px-5 py-3 text-sm font-bold text-ink hover:border-ocean" to="/chat">
              Ask a question
            </Link>
          </div>
        </div>
        <div className="rounded-lg border border-ink/10 bg-white p-5 shadow-soft">
          <p className="text-xs font-bold uppercase tracking-wide text-ocean">Study pipeline</p>
          <p className="mt-2 text-sm leading-6 text-ink/70">
            File extraction to chunking to embeddings to hybrid retrieval to graph context to a cited teaching answer.
          </p>
          <div className="mt-5 grid gap-3">
            {features.map((feature) => {
              const Icon = feature.icon;
              return (
                <div key={feature.title} className="flex gap-3 rounded-md border border-ink/10 bg-cream p-4">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-md bg-mint/15 text-ocean">
                    <Icon size={20} />
                  </span>
                  <div>
                    <h2 className="text-sm font-bold text-ink">{feature.title}</h2>
                    <p className="mt-1 text-sm leading-6 text-ink/65">{feature.text}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
