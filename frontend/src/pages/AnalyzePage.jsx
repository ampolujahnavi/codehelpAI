import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Code2,
  FileUp,
  Info,
  Play,
  RotateCcw,
  ShieldCheck,
  UploadCloud,
} from "lucide-react";
import AppLayout from "../layouts/AppLayout";
import { useToast } from "../context/ToastContext";
import { analysisApi, extractErrorMessage } from "../services/api";

const EXT_TO_LANG = {
  ".py": "Python",
  ".js": "JavaScript",
  ".jsx": "JavaScript",
  ".java": "Java",
  ".c": "C",
  ".cpp": "C++",
  ".cc": "C++",
  ".cxx": "C++",
};

const SAMPLE_SNIPPETS = {
  Python: `import subprocess\n\ndef greet(user_name):\n    subprocess.call("echo " + user_name, shell=True)\n    return eval("1 + 1")\n`,
  JavaScript: `function renderBio(el, bioHtml) {\n  el.innerHTML = bioHtml;\n  eval(bioHtml);\n  var count = 1;\n  if (count == "1") return true;\n}\n`,
  Java: `import java.sql.Statement;\npublic class Demo {\n    public void query(Statement st, String id) throws Exception {\n        st.executeQuery("SELECT * FROM users WHERE id=" + id);\n    }\n}\n`,
  C: `#include <stdio.h>\n#include <string.h>\nvoid copy_name(char *input) {\n    char buf[16];\n    strcpy(buf, input);\n    printf(input);\n}\n`,
  "C++": `#include <iostream>\n#include <cstring>\nusing namespace std;\nvoid logMsg(const char *msg) {\n    char buf[32];\n    strcpy(buf, msg);\n    system(msg);\n}\n`,
};

export default function AnalyzePage() {
  const navigate = useNavigate();
  const { addToast } = useToast();
  const fileInputRef = useRef(null);

  const [mode, setMode] = useState("upload"); // upload | paste
  const [languagesMeta, setLanguagesMeta] = useState([]);
  const [maxSizeBytes, setMaxSizeBytes] = useState(512 * 1024);

  // Upload state
  const [selectedFile, setSelectedFile] = useState(null);
  const [dragActive, setDragActive] = useState(false);

  // Paste state
  const [code, setCode] = useState("");
  const [customFilename, setCustomFilename] = useState("");

  // Shared
  const [language, setLanguage] = useState("");
  const [detectedLang, setDetectedLang] = useState("");
  const [error, setError] = useState("");
  const [analyzing, setAnalyzing] = useState(false);

  useEffect(() => {
    analysisApi
      .getLanguages()
      .then((res) => {
        setLanguagesMeta(res.data.languages || []);
        if (res.data.max_upload_size_bytes) {
          setMaxSizeBytes(res.data.max_upload_size_bytes);
        }
      })
      .catch(() => {});
  }, []);

  const handleFilePicked = (file) => {
    setError("");
    if (!file) return;

    const dotIdx = file.name.lastIndexOf(".");
    const ext = dotIdx >= 0 ? file.name.slice(dotIdx).toLowerCase() : "";
    const autoLang = EXT_TO_LANG[ext] || "";

    if (!autoLang) {
      setError(
        `Unsupported file extension "${ext || "none"}". Allowed extensions: ${Object.keys(
          EXT_TO_LANG
        ).join(", ")}.`
      );
      setSelectedFile(null);
      setDetectedLang("");
      return;
    }

    if (file.size === 0) {
      setError("The selected file is empty. Please choose a non-empty source file.");
      setSelectedFile(null);
      return;
    }

    if (file.size > maxSizeBytes) {
      setError(
        `File size (${Math.round(file.size / 1024)} KB) exceeds the ${Math.round(
          maxSizeBytes / 1024
        )} KB limit.`
      );
      setSelectedFile(null);
      return;
    }

    setSelectedFile(file);
    setDetectedLang(autoLang);
    setLanguage(autoLang);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    handleFilePicked(file);
  };

  const handleReset = () => {
    setSelectedFile(null);
    setDetectedLang("");
    setCode("");
    setCustomFilename("");
    setLanguage("");
    setError("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleLoadSample = (langName) => {
    setMode("paste");
    setLanguage(langName);
    setCode(SAMPLE_SNIPPETS[langName] || "");
    const ext = Object.keys(EXT_TO_LANG).find((k) => EXT_TO_LANG[k] === langName) || ".txt";
    setCustomFilename(`sample${ext}`);
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (mode === "upload") {
      if (!selectedFile) {
        setError("Please upload a source code file first.");
        return;
      }
      if (detectedLang && language && detectedLang !== language) {
        setError(
          `Language mismatch: file extension indicates ${detectedLang}, but ${language} is selected.`
        );
        return;
      }
    } else {
      if (!code.trim()) {
        setError("Please paste source code before running analysis.");
        return;
      }
      if (!language) {
        setError("Please select a programming language for your pasted code.");
        return;
      }
    }

    setAnalyzing(true);
    try {
      const res =
        mode === "upload"
          ? await analysisApi.submitFile(selectedFile, language)
          : await analysisApi.submitCode({
              code,
              language,
              filename: customFilename.trim() || undefined,
            });
      addToast("Static analysis completed and saved to MySQL.", "success");
      navigate(`/reports/${res.data.analysis_id}`);
    } catch (err) {
      setError(extractErrorMessage(err, "Analysis request failed."));
    } finally {
      setAnalyzing(false);
    }
  };

  const currentLangMeta = languagesMeta.find((l) => l.language === language);

  return (
    <AppLayout
      title="Analyze Source Code"
      subtitle="Upload a file or paste code directly — never executed, analyzed in isolation"
    >
      <div style={{ display: "grid", gap: "1.25rem" }}>
        {/* Method Tabs */}
        <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", gap: "0.6rem" }}>
            <button
              type="button"
              className={`btn ${mode === "upload" ? "btn-primary" : "btn-secondary"}`}
              onClick={() => {
                setMode("upload");
                setError("");
              }}
            >
              <FileUp size={16} /> Upload Source File
            </button>
            <button
              type="button"
              className={`btn ${mode === "paste" ? "btn-primary" : "btn-secondary"}`}
              onClick={() => {
                setMode("paste");
                setError("");
              }}
            >
              <Code2 size={16} /> Paste Source Code
            </button>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", flexWrap: "wrap" }}>
            <span style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>Try sample:</span>
            {Object.keys(SAMPLE_SNIPPETS).map((langName) => (
              <button
                key={langName}
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => handleLoadSample(langName)}
              >
                {langName}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="cg-card">
          {error && <div className="alert alert-error">{error}</div>}

          {mode === "upload" ? (
            <div style={{ marginBottom: "1.25rem" }}>
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                style={{
                  border: `2px dashed ${dragActive ? "#38bdf8" : "rgba(148,163,184,0.28)"}`,
                  borderRadius: "var(--radius-md)",
                  padding: "2.5rem 1.5rem",
                  textAlign: "center",
                  cursor: "pointer",
                  background: dragActive ? "rgba(56,189,248,0.06)" : "var(--bg-input)",
                  transition: "all 0.2s",
                }}
              >
                <UploadCloud size={38} color="#38bdf8" style={{ marginBottom: "0.65rem" }} />
                <div style={{ fontWeight: 600, fontSize: "1rem", marginBottom: "0.3rem" }}>
                  Drag &amp; drop a source file here, or click to browse
                </div>
                <div style={{ color: "var(--text-secondary)", fontSize: "0.85rem" }}>
                  Supported: .py, .js, .jsx, .java, .c, .cpp, .cc, .cxx (max {Math.round(maxSizeBytes / 1024)} KB)
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".py,.js,.jsx,.java,.c,.cpp,.cc,.cxx"
                  style={{ display: "none" }}
                  onChange={(e) => handleFilePicked(e.target.files?.[0])}
                />
              </div>

              {selectedFile && (
                <div
                  className="alert alert-info"
                  style={{ marginTop: "1rem", justifyContent: "space-between", alignItems: "center" }}
                >
                  <div>
                    <strong>Selected file:</strong>{" "}
                    <code style={{ fontFamily: "var(--font-mono)" }}>{selectedFile.name}</code> (
                    {(selectedFile.size / 1024).toFixed(1)} KB) — Auto-detected{" "}
                    <strong>{detectedLang}</strong>
                  </div>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={handleReset}>
                    Remove
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div>
              <div className="form-group">
                <label className="form-label" htmlFor="paste-filename">
                  Optional Virtual Filename (e.g. app.py, main.cpp)
                </label>
                <input
                  id="paste-filename"
                  type="text"
                  className="form-control"
                  placeholder="Leave blank to use default extension filename"
                  value={customFilename}
                  onChange={(e) => setCustomFilename(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="paste-code">
                  Source Code
                </label>
                <textarea
                  id="paste-code"
                  className="form-control code-editor"
                  placeholder="Paste your Python, JavaScript, Java, C, or C++ source code here..."
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                />
              </div>
            </div>
          )}

          {/* Language Selection */}
          <div className="grid-2" style={{ alignItems: "end", marginTop: "0.5rem" }}>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label" htmlFor="language-select">
                Programming Language
              </label>
              <select
                id="language-select"
                className="form-control"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
              >
                <option value="">-- Select Programming Language --</option>
                <option value="Python">Python (.py)</option>
                <option value="JavaScript">JavaScript (.js, .jsx)</option>
                <option value="Java">Java (.java)</option>
                <option value="C">C (.c)</option>
                <option value="C++">C++ (.cpp, .cc, .cxx)</option>
              </select>
            </div>

            <div style={{ display: "flex", gap: "0.75rem", justifyContent: "flex-end", flexWrap: "wrap" }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={handleReset}
                disabled={analyzing}
              >
                <RotateCcw size={16} /> Clear / Reset
              </button>
              <button type="submit" className="btn btn-primary" disabled={analyzing}>
                {analyzing ? (
                  <>
                    <div className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }} />
                    <span>Running Static Analyzers...</span>
                  </>
                ) : (
                  <>
                    <Play size={16} /> Analyze Code
                  </>
                )}
              </button>
            </div>
          </div>

          {currentLangMeta && (
            <div
              style={{
                marginTop: "1rem",
                padding: "0.85rem 1rem",
                borderRadius: "var(--radius-sm)",
                background: "var(--bg-secondary)",
                border: "1px solid var(--border-subtle)",
                display: "flex",
                alignItems: "center",
                gap: "0.65rem",
                fontSize: "0.86rem",
                color: "var(--text-secondary)",
              }}
            >
              <Info size={17} color="#38bdf8" />
              <span>
                <strong>Analyzers for {currentLangMeta.language}:</strong>{" "}
                {currentLangMeta.analyzers.join(", ")} — {currentLangMeta.coverage_note}
              </span>
            </div>
          )}

          <div
            style={{
              marginTop: "1rem",
              display: "flex",
              alignItems: "center",
              gap: "0.45rem",
              fontSize: "0.8rem",
              color: "var(--text-muted)",
            }}
          >
            <ShieldCheck size={15} color="#34d399" />
            Static-only inspection: your code is analyzed strictly as text data and never executed.
          </div>
        </form>
      </div>
    </AppLayout>
  );
}
