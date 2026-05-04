const JUDGE0_API = "https://ce.judge0.com/submissions?base64_encoded=true&wait=true";

export const LANGUAGE_VERSIONS: Record<string, { language: string; version: string; id: number }> = {
  javascript: { language: "javascript", version: "18.15.0", id: 63 },
  python: { language: "python", version: "3.10.0", id: 71 },
  java: { language: "java", version: "15.0.2", id: 62 },
  cpp: { language: "cpp", version: "10.2.0", id: 54 },
  c: { language: "c", version: "10.2.0", id: 50 },
  rust: { language: "rust", version: "1.56.1", id: 73 },
};

export interface ExecutionResult {
  success: boolean;
  output?: string;
  error?: string;
}

function encodeBase64(str: string): string {
  try {
    return btoa(unescape(encodeURIComponent(str)));
  } catch (e) {
    console.error("Base64 encoding failed", e);
    return btoa(str);
  }
}

function decodeBase64(str: string | null): string {
  if (!str) return "";
  try {
    return decodeURIComponent(escape(atob(str)));
  } catch (e) {
    console.error("Base64 decoding failed", e);
    return atob(str);
  }
}

export async function executeCode(language: string, code: string): Promise<ExecutionResult> {
  try {
    const languageConfig = LANGUAGE_VERSIONS[language];

    if (!languageConfig) {
      return {
        success: false,
        error: `Unsupported language: ${language}`,
      };
    }

    const response = await fetch(JUDGE0_API, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        source_code: encodeBase64(code),
        language_id: languageConfig.id,
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return {
          success: false,
          error: "Rate limit reached on public Judge0 instance. Please wait a moment or try again later.",
        };
      }
      return {
        success: false,
        error: `HTTP error! status: ${response.status}`,
      };
    }

    const data = await response.json();

    // With base64_encoded=true, the output fields are also base64 encoded
    const output = decodeBase64(data.stdout || "");
    const stderr = decodeBase64(data.stderr || data.compile_output || "");

    if (stderr) {
      return {
        success: false,
        output: output,
        error: stderr,
      };
    }

    return {
      success: true,
      output: output || "No output",
    };
  } catch (error: unknown) {
    return {
      success: false,
      error: `Failed to execute code: ${error instanceof Error ? error.message : String(error)}`,
    };
  }
}
