import { useState } from "react";
import "./App.css";

const API_URL = "https://translator-api.pages.dev/api/translate";

function App() {
  const [input, setInput] = useState("");
  const [output, setOutput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const translate = async () => {
    if (!input.trim()) return;
    setLoading(true);
    setError("");
    setOutput("");

    try {
      const res = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: input }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Translation failed");
      }

      setOutput(data.translation);
    } catch (e: any) {
      setError(e.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
      translate();
    }
  };

  return (
    <div className="app">
      <h1>EN &rarr; LV Translator</h1>
      <div className="translator">
        <div className="panel">
          <label>English</label>
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Enter English text..."
            rows={8}
          />
        </div>
        <div className="panel">
          <label>Latvian</label>
          <textarea
            value={output}
            readOnly
            placeholder="Translation will appear here..."
            rows={8}
          />
        </div>
      </div>
      <button onClick={translate} disabled={loading || !input.trim()}>
        {loading ? "Translating..." : "Translate"}
      </button>
      {error && <p className="error">{error}</p>}
      <p className="hint">Ctrl+Enter to translate</p>
    </div>
  );
}

export default App;
