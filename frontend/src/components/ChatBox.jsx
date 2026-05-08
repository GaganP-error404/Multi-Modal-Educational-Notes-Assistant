import { useEffect, useRef, useState } from "react";
import { Loader2, SendHorizontal, Mic, MicOff, Volume2 } from "lucide-react";
import { askQuestion, transcribeAudio } from "../api.js";
import SourceCard from "./SourceCard.jsx";

function AnswerText({ text }) {
  return (
    <div className="space-y-4 text-sm leading-7 text-ink/80">
      {text.split("\n\n").map((block) => {
        const [label, ...rest] = block.split(": ");
        const hasLabel = rest.length > 0 && label.length < 28;
        return (
          <div key={block} className="rounded-md bg-white/70 p-4">
            {hasLabel ? (
              <>
                <p className="mb-1 text-xs font-black uppercase tracking-wide text-ocean">{label}</p>
                <p className="whitespace-pre-wrap">{rest.join(": ")}</p>
              </>
            ) : (
              <p className="whitespace-pre-wrap">{block}</p>
            )}
          </div>
        );
      })}
    </div>
  );
}

export default function ChatBox() {
  const [question, setQuestion] = useState("");
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [listening, setListening] = useState(false);
  const [speechAvailable, setSpeechAvailable] = useState(false);
  const [recognitionAvailable, setRecognitionAvailable] = useState(false);
  const [recordingAvailable, setRecordingAvailable] = useState(false);
  const [recording, setRecording] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const recognitionRef = useRef(null);
  const mediaRecorderRef = useRef(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    setSpeechAvailable("speechSynthesis" in window);
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (navigator.mediaDevices?.getUserMedia && window.MediaRecorder) {
      setRecordingAvailable(true);
    }
    if (!SpeechRecognition) return;

    const recognition = new SpeechRecognition();
    recognition.lang = "en-US";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript || "";
      setQuestion((previous) => (previous ? `${previous} ${transcript}` : transcript));
      setListening(false);
    };
    recognition.onend = () => setListening(false);
    recognition.onerror = () => {
      setError("Voice recognition is unavailable.");
      setListening(false);
    };

    recognitionRef.current = recognition;
    setRecognitionAvailable(true);
  }, []);

  function speakAnswer(text) {
    if (!speechAvailable || typeof window === "undefined" || !text) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1;
    utterance.pitch = 1;
    utterance.lang = "en-US";
    utterance.onstart = () => setSpeaking(true);
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    window.speechSynthesis.speak(utterance);
  }

  function stopSpeech() {
    if (typeof window === "undefined" || !speechAvailable) return;
    window.speechSynthesis.cancel();
    setSpeaking(false);
  }

  async function toggleRecording() {
    if (!recordingAvailable) {
      setError("Audio recording is unavailable in this browser.");
      return;
    }

    if (recording) {
      if (mediaRecorderRef.current?.state === "recording") {
        mediaRecorderRef.current.stop();
      }
      return;
    }

    setError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const chunks = [];
      const mediaRecorder = new MediaRecorder(stream);

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunks.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        stream.getTracks().forEach((track) => track.stop());
        mediaRecorderRef.current = null;
        setRecording(false);
        if (!chunks.length) return;

        setTranscribing(true);
        try {
          const blob = new Blob(chunks, { type: "audio/webm" });
          const data = await transcribeAudio(blob);
          if (data?.transcription) {
            setQuestion((previous) => (previous ? `${previous} ${data.transcription}` : data.transcription));
          } else {
            setError("Could not transcribe voice input.");
          }
        } catch (err) {
          setError(err.response?.data?.detail || err.message || "Could not transcribe voice input.");
        } finally {
          setTranscribing(false);
        }
      };

      mediaRecorder.start();
      mediaRecorderRef.current = mediaRecorder;
      setRecording(true);
    } catch (err) {
      setError("Unable to start microphone capture.");
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!question.trim()) return;
    setBusy(true);
    setError("");
    try {
      const data = await askQuestion(question.trim(), 6);
      setResult(data);
      speakAnswer(data.answer);
    } catch (err) {
      setError(err.response?.data?.detail || err.message || "Could not query notes.");
    } finally {
      setBusy(false);
    }
  }

  function toggleListening() {
    if (!recognitionRef.current) return;
    if (listening) {
      recognitionRef.current.stop();
      return;
    }

    setError("");
    try {
      recognitionRef.current.start();
      setListening(true);
    } catch (err) {
      setError("Unable to start voice capture.");
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
      <section className="rounded-lg bg-white p-6 shadow-soft">
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              className="focus-ring min-w-0 flex-1 rounded-md border border-ink/10 bg-paper px-5 py-4 text-sm text-ink shadow-sm"
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              placeholder="Ask in plain English, e.g. explain the main idea like I'm studying."
            />
            <button
              type="submit"
              disabled={busy}
              className="focus-ring inline-flex h-full items-center justify-center gap-2 rounded-md bg-ocean px-5 py-4 text-sm font-bold text-white transition hover:bg-ink disabled:cursor-not-allowed disabled:opacity-70"
            >
              {busy ? <Loader2 className="animate-spin" size={18} /> : <SendHorizontal size={18} />}
              Ask
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-sm text-ink/70">
            {recognitionAvailable && (
              <button
                type="button"
                onClick={toggleListening}
                className={`focus-ring inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition ${
                  listening ? "border-clay bg-clay/10 text-clay" : "border-ink/10 bg-white text-ink hover:border-ocean hover:text-ocean"
                }`}
              >
                {listening ? <MicOff size={16} /> : <Mic size={16} />}
                {listening ? "Listening..." : "Voice input"}
              </button>
            )}
            {recordingAvailable && (
              <button
                type="button"
                onClick={toggleRecording}
                className={`focus-ring inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition ${
                  recording ? "border-clay bg-clay/10 text-clay" : "border-ink/10 bg-white text-ink hover:border-ocean hover:text-ocean"
                }`}
              >
                {recording ? <MicOff size={16} /> : <Mic size={16} />}
                {recording ? "Recording..." : transcribing ? "Transcribing..." : "Record voice"}
              </button>
            )}
            {speechAvailable && result && (
              <>
                <button
                  type="button"
                  onClick={() => speakAnswer(result.answer)}
                  className="focus-ring inline-flex items-center gap-2 rounded-full border border-ink/10 bg-paper px-4 py-2 text-sm font-semibold text-ink hover:border-ocean hover:text-ocean"
                >
                  <Volume2 size={16} /> Listen
                </button>
                <button
                  type="button"
                  onClick={stopSpeech}
                  className="focus-ring inline-flex items-center gap-2 rounded-full border border-clay/20 bg-clay/5 px-4 py-2 text-sm font-semibold text-clay hover:border-clay hover:bg-clay/10"
                >
                  Stop
                </button>
              </>
            )}
            <span className="text-xs text-ink/50">
              {recording ? "Speak clearly into your microphone." : listening ? "Speak clearly into your microphone." : "Tip: ask for examples, summaries, or step-by-step explanations."}
            </span>
          </div>

          {error && <p className="rounded-md bg-clay/10 p-4 text-sm font-semibold text-clay">{error}</p>}

          <div className="min-h-[18rem] rounded-lg bg-paper p-6">
            {result ? (
              <>
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-bold text-ink">Answer</h2>
                    <p className="mt-1 text-sm text-ink/60">ChatGPT-style explanation with citations and connected graph insight.</p>
                  </div>
                  <span className="rounded-md bg-mint/15 px-3 py-1 text-xs font-bold uppercase tracking-wide text-ocean">
                    {result.provider}
                  </span>
                </div>
                <AnswerText text={result.answer} />
              </>
            ) : (
              <div className="grid h-full place-items-center text-center text-ink/55">
                <p className="max-w-md text-sm leading-6">
                  Upload notes and then ask something like "What is the main idea in the uploaded material?"
                </p>
              </div>
            )}
          </div>
        </form>
      </section>

      <aside className="space-y-4">
        <div className="rounded-lg bg-ink p-5 text-white shadow-soft">
          <h2 className="text-base font-bold">Retrieved sources</h2>
          <p className="mt-2 text-sm leading-6 text-white/80">
            Top chunks are pulled from the indexed material and cited directly in your answer.
          </p>
        </div>
        {result?.sources?.length ? (
          result.sources.map((source, index) => <SourceCard key={source.chunk_id} source={source} index={index} />)
        ) : (
          <div className="rounded-lg border border-ink/10 bg-white p-5 text-sm text-ink/60 shadow-sm">
            Sources will appear after your question is answered.
          </div>
        )}
      </aside>
    </div>
  );
}
