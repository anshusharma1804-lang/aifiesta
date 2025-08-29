"use client";
import { useMemo, useState, useEffect } from "react";
import { useAuth } from "@/components/AuthProvider";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type ModelOption = {
  id: string;
  label: string;
};

const ALL_MODELS: ModelOption[] = [
  { id: "deepseek/deepseek-chat-v3.1", label: "DeepSeek V3.1" },
  { id: "meta-llama/llama-3.1-8b-instruct", label: "Llama 3.1 8B Instruct" },
];

export default function Home() {
  const { user, loading, signOut } = useAuth();
  const router = useRouter();
  
  const [selectedModelIds, setSelectedModelIds] = useState<string[]>([
    ALL_MODELS[0].id,
    ALL_MODELS[1].id,
  ]);
  const [prompt, setPrompt] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [results, setResults] = useState<Record<string, { output: string; error?: string }>>({});
  const [bestModelId, setBestModelId] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && !user) {
      router.push("/auth");
    }
  }, [user, loading, router]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0b0f14] flex items-center justify-center">
        <div className="text-white">Loading...</div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  // const selectedModels = useMemo(
  //   () => ALL_MODELS.filter((m) => selectedModelIds.includes(m.id)),
  //   [selectedModelIds]
  // );
  const selectedModels = ALL_MODELS.filter((m) =>
    selectedModelIds.includes(m.id)
  );
  
  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!prompt.trim() || selectedModels.length === 0) return;
    setIsLoading(true);
    setResults({});
    setBestModelId(null);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch("/api/compare", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "Authorization": `Bearer ${session?.access_token}`
        },
        body: JSON.stringify({ prompt, models: selectedModels.map((m) => m.id) }),
      });
      const data = await res.json().catch(() => ({}));
      const mapped: Record<string, { output: string; error?: string }> = {};

      if (!res.ok) {
        const errMessage = data?.error || `Request failed (${res.status})`;
        for (const m of selectedModels) {
          mapped[m.id] = { output: "", error: String(errMessage) };
        }
        setResults(mapped);
        return;
      }

      if (Array.isArray(data?.results) && data.results.length > 0) {
        for (const r of data.results) {
          mapped[r.model] = { output: r.output || "", error: r.error };
        }
        setResults(mapped);
      } else {
        const errMessage = data?.error || "Empty response from API";
        for (const m of selectedModels) {
          mapped[m.id] = { output: "", error: String(errMessage) };
        }
        setResults(mapped);
      }
    } catch (err) {
      const mapped: Record<string, { output: string; error?: string }> = {};
      for (const m of selectedModels) {
        mapped[m.id] = { output: "", error: err instanceof Error ? err.message : String(err) };
      }
      setResults(mapped);
    } finally {
      setIsLoading(false);
    }
  }

  function toggleModel(id: string) {
    setSelectedModelIds((prev) =>
      prev.includes(id) ? prev.filter((m) => m !== id) : [...prev, id]
    );
  }

  function handleCopy(text: string) {
    navigator.clipboard.writeText(text).catch(() => {});
  }

  return (
    <div className="min-h-dvh flex flex-col">
      <header className="px-4 py-[23px] border-b border-white/10">
        <div className="max-w-[1200px] mx-auto flex items-center gap-3">
          <div className="text-sm font-semibold tracking-wide">AI Fiesta</div>
          <div className="ml-auto flex items-center gap-4">
            <button
              onClick={() => router.push("/history")}
              className="text-sm text-white/70 hover:text-white"
            >
              History
            </button>
            <button
              onClick={() => signOut()}
              className="text-sm text-white/70 hover:text-white"
            >
              Sign Out
            </button>
            <div className="flex items-center gap-2">
              {ALL_MODELS.map((model, idx) => {
                const active = selectedModelIds.includes(model.id);
                const dotColors = ["bg-indigo-400","bg-emerald-400","bg-rose-400","bg-amber-400"];
                return (
                  <button
                    key={model.id}
                    onClick={() => toggleModel(model.id)}
                    className={`chip ${active ? "chip-active" : "chip-inactive"}`}
                  >
                    <span className={`inline-block w-2 h-2 rounded-full ${dotColors[idx % dotColors.length]}`} />
                    {model.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <div className="max-w-[1200px] mx-auto px-3 pt-6 pb-0">
          <div>
            <div
              className="grid gap-3"
              style={{ gridTemplateColumns: `repeat(${Math.min(Math.max(selectedModels.length, 1), 3)}, minmax(0, 1fr))` }}
            >
              {selectedModels.map((model, idx) => {
                const res = results[model.id];
                const isBest = bestModelId === model.id;
                const accents = [
                  "border-indigo-500/30",
                  "border-emerald-500/30",
                  "border-rose-500/30",
                  "border-amber-500/30",
                ];
                return (
                  <section
                    key={model.id}
                    className={`card px-3 py-2 min-h-[78vh] ${isBest ? accents[idx % accents.length] : ""}`}
                  >
                    <div className="flex items-center gap-2 mb-2">
                      <div className="card-header flex-1 opacity-90">{model.label}</div>
                      <button
                        className="text-[11px] border border-white/15 rounded px-2 py-1 hover:bg-white/10"
                        onClick={() => setBestModelId(model.id)}
                      >
                        Mark best
                      </button>
                      <button
                        className="text-[11px] border border-white/15 rounded px-2 py-1 hover:bg-white/10"
                        onClick={() => handleCopy(res?.output || "")}
                      >
                        Copy
                      </button>
                    </div>
                    <div className="text-sm whitespace-pre-wrap">
                      {res ? (res.error ? (
                        <span className="text-rose-400">{res.error}</span>
                      ) : (
                        res.output || <span className="opacity-60">No content</span>
                      )) : (
                        isLoading ? <span className="opacity-60">Waiting...</span> : <span className="opacity-60">No response yet</span>
                      )}
                    </div>
                  </section>
                );
              })}
              {selectedModels.length === 0 && (
                <div className="opacity-70 text-sm p-6">Select at least one model to begin.</div>
              )}
            </div>
          </div>
        </div>
      </main>

      <form onSubmit={handleSubmit}>
        <div className="sticky bottom-[88px] mt-0 mx-auto w-full max-w-3xl px-3">
          <div className="flex gap-2 rounded-full border border-white/10 bg-[rgba(17,21,27,0.8)] backdrop-blur px-3 py-2 shadow-[0_6px_24px_rgba(0,0,0,0.35)]">
            <input
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Search or ask..."
              className="flex-1 bg-transparent outline-none text-[15px]"
            />
            <button
              type="submit"
              disabled={isLoading || !prompt.trim() || selectedModels.length === 0}
              className="rounded-full px-4 py-2 bg-white/10 hover:bg-white/15 text-white disabled:opacity-50"
            >
              {isLoading ? "Generating" : "Send"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
