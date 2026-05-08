import { useCallback, useState } from "react";
import { FileAudio, FileImage, FileText, Loader2, UploadCloud } from "lucide-react";
import { uploadFile } from "../api.js";

const supported = ".txt,.md,.pdf,.png,.jpg,.jpeg,.webp,.mp3,.wav,.m4a,.ogg,.flac";

export default function FileUploader({ onUploaded }) {
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const processFile = useCallback(
    async (file) => {
      if (!file) return;
      setBusy(true);
      setMessage("");
      try {
        const result = await uploadFile(file);
        setMessage(`${result.filename} indexed with ${result.chunks_indexed} chunks.`);
        onUploaded?.(result);
      } catch (error) {
        setMessage(error.response?.data?.detail || error.message || "Upload failed.");
      } finally {
        setBusy(false);
      }
    },
    [onUploaded],
  );

  return (
    <section className="rounded-lg border border-dashed border-ocean/40 bg-white p-6 shadow-soft">
      <div
        className={`grid min-h-56 place-items-center rounded-lg border-2 border-dashed p-8 text-center transition ${
          dragging ? "border-clay bg-clay/5" : "border-ink/15 bg-paper/60"
        }`}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          processFile(event.dataTransfer.files?.[0]);
        }}
      >
        <div className="max-w-xl">
          <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-lg bg-mint text-white">
            {busy ? <Loader2 className="animate-spin" /> : <UploadCloud />}
          </div>
          <h2 className="text-2xl font-bold text-ink">Upload study material</h2>
          <p className="mt-2 text-sm leading-6 text-ink/65">
            Drop notes, PDFs, screenshots, slides, or lecture audio. The backend extracts text,
            chunks it, embeds it, and links concepts into the graph.
          </p>
          <label className="focus-ring mt-5 inline-flex cursor-pointer items-center justify-center rounded-md bg-ink px-4 py-2 text-sm font-bold text-white hover:bg-ocean">
            Choose file
            <input
              type="file"
              accept={supported}
              className="sr-only"
              disabled={busy}
              onChange={(event) => processFile(event.target.files?.[0])}
            />
          </label>
          <div className="mt-5 flex flex-wrap justify-center gap-3 text-xs font-semibold text-ink/60">
            <span className="flex items-center gap-1"><FileText size={15} /> Text/PDF</span>
            <span className="flex items-center gap-1"><FileImage size={15} /> OCR Images</span>
            <span className="flex items-center gap-1"><FileAudio size={15} /> Audio</span>
          </div>
          {message && <p className="mt-4 text-sm font-semibold text-ocean">{message}</p>}
        </div>
      </div>
    </section>
  );
}
