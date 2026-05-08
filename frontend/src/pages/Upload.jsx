import { useEffect, useState } from "react";
import FileUploader from "../components/FileUploader.jsx";
import { getDocuments } from "../api.js";

export default function Upload() {
  const [documents, setDocuments] = useState([]);

  async function refreshDocuments() {
    try {
      setDocuments(await getDocuments());
    } catch {
      setDocuments([]);
    }
  }

  useEffect(() => {
    refreshDocuments();
  }, []);

  return (
    <div className="page-shell space-y-6">
      <div>
        <h1 className="text-3xl font-black text-ink">Upload Knowledge</h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-ink/65">
          Each upload is processed into chunks, embeddings, metadata, and graph concepts.
        </p>
      </div>
      <FileUploader onUploaded={refreshDocuments} />
      <section className="rounded-lg bg-white p-5 shadow-soft">
        <h2 className="text-lg font-bold text-ink">Indexed documents</h2>
        <div className="mt-4 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {documents.length ? (
            documents.map((doc) => (
              <article key={doc.document_id} className="rounded-md border border-ink/10 p-4">
                <h3 className="truncate text-sm font-bold text-ink">{doc.filename}</h3>
                <p className="mt-2 text-xs font-bold uppercase text-ocean">{doc.modality}</p>
                <p className="mt-2 text-sm text-ink/60">{doc.chunks} chunks indexed</p>
              </article>
            ))
          ) : (
            <p className="text-sm text-ink/60">No documents indexed in this server session yet.</p>
          )}
        </div>
      </section>
    </div>
  );
}
