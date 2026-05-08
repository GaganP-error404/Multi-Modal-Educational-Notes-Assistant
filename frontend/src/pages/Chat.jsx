import ChatBox from "../components/ChatBox.jsx";

export default function Chat() {
  return (
    <div className="page-shell space-y-6">
      <div>
        <h1 className="text-3xl font-black text-ink">Study with GPT-quality answers</h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-ink/65">
          Ask in plain English and get clear, teaching-style explanations that combine note retrieval with graph-powered context.
        </p>
      </div>
      <ChatBox />
    </div>
  );
}
