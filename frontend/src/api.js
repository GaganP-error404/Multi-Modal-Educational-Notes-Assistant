import axios from "axios";

const baseURL = import.meta.env.VITE_API_URL || "http://localhost:8000";

export const api = axios.create({
  baseURL,
  timeout: 120000,
});

export async function uploadFile(file) {
  const formData = new FormData();
  formData.append("file", file);
  const { data } = await api.post("/upload", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data;
}

export async function askQuestion(question, topK = 3) {
  const { data } = await api.post("/query", { question, top_k: topK });
  return data;
}

export async function transcribeAudio(audioBlob) {
  const formData = new FormData();
  formData.append("file", audioBlob, "voice_input.webm");
  const { data } = await api.post("/transcribe", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data;
}

export async function getDocuments() {
  const { data } = await api.get("/documents");
  return data;
}

export async function getGraph() {
  const { data } = await api.get("/graph");
  return data;
}

export async function getHealth() {
  const { data } = await api.get("/health");
  return data;
}
