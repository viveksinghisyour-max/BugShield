import json
import os
import re
import httpx
from openai import OpenAI
from config import settings


DEFAULT_BASE_URL = "https://integrate.api.nvidia.com/v1"
DEFAULT_MODEL = "nvidia/nemotron-3-ultra-550b-a55b"


def _get_api_key() -> str:
    return (
        getattr(settings, "nvidia_api_key", None)
        or os.getenv("NVIDIA_API_KEY")
        or ""
    ).strip()


def _get_base_url() -> str:
    return (
        getattr(settings, "nvidia_base_url", None)
        or os.getenv("NVIDIA_BASE_URL")
        or DEFAULT_BASE_URL
    ).strip()


def _get_model() -> str:
    return (
        getattr(settings, "nvidia_model", None)
        or os.getenv("NVIDIA_MODEL")
        or DEFAULT_MODEL
    ).strip()


def _get_client() -> OpenAI:
    # Fast connect timeout (5s) prevents 90+ second UI hangs when the API host is unreachable,
    # while still allowing 25s read time for live streaming responses.
    return OpenAI(
        base_url=_get_base_url(),
        api_key=_get_api_key(),
        timeout=httpx.Timeout(connect=5.0, read=60.0, write=10.0, pool=5.0),
        max_retries=0,
    )


def _offline_security_reply(user_query: str, system_context: str = "", reason: str = "") -> str:
    """Provides accurate built-in cybersecurity guidance when the remote LLM endpoint is unreachable."""
    q = f"{user_query}\n{system_context}".lower()
    note = (
        f"\n\n---\n*Offline BugShield-AI advisor ({reason}). "
        f"Check your network/firewall access to `{_get_base_url()}` or configure `NVIDIA_BASE_URL` / `NVIDIA_API_KEY` for live cloud AI.*"
    )

    if "sql" in q or "sqli" in q:
        return (
            "**SQL Injection (OWASP A03: Injection)**\n\n"
            "SQL injection happens when untrusted user input is concatenated directly into a SQL query string, allowing attackers to alter the query logic, read private data, bypass login, or modify/delete records.\n\n"
            "**How to fix it:**\n"
            "- Always use **parameterized queries (prepared statements)**.\n"
            "- Use an ORM with bound parameters instead of f-strings or `+` concatenation.\n"
            "- Validate input types and apply least-privilege database accounts.\n\n"
            "**Vulnerable (Python):**\n"
            "```python\ncursor.execute(f\"SELECT * FROM users WHERE email = '{email}'\")\n```\n"
            "**Secure (Python):**\n"
            "```python\ncursor.execute(\"SELECT * FROM users WHERE email = ?\", (email,))\n```"
            + note
        )

    if "secret" in q or "api key" in q or "api_key" in q or "credential" in q or "password" in q or "hardcoded" in q:
        return (
            "**Storing API Keys & Secrets Safely**\n\n"
            "Hardcoding secrets in source code exposes them in Git history, logs, and build artifacts.\n\n"
            "**Best practices:**\n"
            "- Load secrets from **environment variables** (`.env` locally, excluded via `.gitignore`) or a secrets manager (Vault, AWS Secrets Manager, GCP Secret Manager).\n"
            "- Immediately **rotate** any key that was ever committed to Git.\n"
            "- Keep only empty placeholders in `.env.example`.\n\n"
            "**Secure (Python):**\n"
            "```python\nimport os\napi_key = os.environ[\"SERVICE_API_KEY\"]\n```"
            + note
        )

    if "jwt" in q or "token" in q or "auth" in q:
        return (
            "**Securing JWT Verification (OWASP A07: Auth Failures)**\n\n"
            "Common JWT bugs include weak secrets, missing expiration checks, or decoding with `verify_signature=False`.\n\n"
            "**How to fix it:**\n"
            "- Always enforce signature verification with an **explicit algorithm allowlist** (e.g., `[\"HS256\"]`).\n"
            "- Use a strong random secret stored in an environment variable (`>= 32` bytes).\n"
            "- Always set and validate `exp` (expiration) claims.\n\n"
            "**Secure (Python / PyJWT):**\n"
            "```python\npayload = jwt.decode(token, settings.jwt_secret, algorithms=[\"HS256\"])\n```"
            + note
        )

    if "xss" in q or "cross-site" in q or "script" in q or "innerhtml" in q:
        return (
            "**Cross-Site Scripting / XSS (OWASP A03)**\n\n"
            "XSS occurs when untrusted input is rendered directly into the DOM as executable HTML/JS.\n\n"
            "**How to fix it:**\n"
            "- Rely on framework auto-escaping (React JSX renders strings safely by default).\n"
            "- Avoid `dangerouslySetInnerHTML`, `innerHTML`, or `document.write()` with user data.\n"
            "- If raw HTML is required, sanitize it with **DOMPurify** and add a strict **Content-Security-Policy (CSP)**.\n\n"
            "**Secure (React):**\n"
            "```jsx\n<div>{userInput}</div>\n```"
            + note
        )

    if "command" in q or "shell" in q or "os.system" in q or "subprocess" in q or "exec" in q:
        return (
            "**OS Command Injection (OWASP A03)**\n\n"
            "Passing untrusted input to a shell interpreter (`shell=True`, `os.system`, `exec`) lets attackers run arbitrary OS commands.\n\n"
            "**How to fix it:**\n"
            "- Pass command arguments as a **list** with `shell=False`.\n"
            "- Strictly allowlist expected values.\n\n"
            "**Secure (Python):**\n"
            "```python\nsubprocess.run([\"ls\", \"-l\", safe_dir], shell=False, check=True)\n```"
            + note
        )

    if "path" in q or "traversal" in q or "lfi" in q or "../" in q:
        return (
            "**Path Traversal (OWASP A01: Broken Access Control)**\n\n"
            "Unvalidated file paths let attackers use `../` sequences to read or overwrite sensitive system files.\n\n"
            "**Secure (Python):**\n"
            "```python\nbase = Path(\"/safe/uploads\").resolve()\ntarget = (base / filename).resolve()\nif not target.is_relative_to(base):\n    raise ValueError(\"Invalid file path\")\n```"
            + note
        )

    if "md5" in q or "sha1" in q or "sha-1" in q or "hash" in q or "crypto" in q:
        return (
            "**Weak Cryptography & Hashing (OWASP A02)**\n\n"
            "MD5 and SHA-1 are broken for passwords and integrity checks.\n\n"
            "**How to fix it:**\n"
            "- Use **bcrypt** or **Argon2** for password hashing.\n"
            "- Use **SHA-256** or **SHA-512** for checksums and **secrets.token_urlsafe(32)** for tokens.\n\n"
            "**Secure (Python):**\n"
            "```python\nimport bcrypt\nhashed = bcrypt.hashpw(password.encode(), bcrypt.gensalt())\n```"
            + note
        )

    # Extract attached vulnerability context if available
    if system_context:
        cleaned = re.sub(r"\s+", " ", system_context).strip()
        return (
            "**Contextual Security Guidance**\n\n"
            f"Based on the attached finding:\n`{cleaned[:420]}`\n\n"
            "**Recommended next steps:**\n"
            "- Validate and sanitize all untrusted inputs entering the affected line.\n"
            "- Apply the principle of least privilege and avoid hardcoded secrets.\n"
            "- Re-run a **BugShield-AI** scan after patching to verify the score rises above your target gate."
            + note
        )

    return (
        "**BugShield-AI Security Assistant (Offline Mode)**\n\n"
        "I couldn't reach the remote NVIDIA AI endpoint right now, so I'm answering from built-in security playbooks.\n\n"
        "Ask me directly about any of these topics for instant fixes & code examples:\n"
        "- **SQL Injection** (parameterized queries)\n"
        "- **Hardcoded Secrets & API Keys** (`.env` & rotation)\n"
        "- **JWT Verification** (HS256, `exp`, secret handling)\n"
        "- **XSS**, **Command Injection**, **Path Traversal**, or **Weak Hashing**"
        + note
    )


def analyze_vulnerability(finding: dict) -> dict:
    """
    Calls NVIDIA AI to analyze a vulnerability finding and generate an explanation,
    fix, and secure code example. Fails fast when the endpoint is unreachable so scans stay fast.
    """
    if not _get_api_key():
        return {"explanation": "", "danger": "", "fix": "", "secure_example": ""}

    prompt = f"""You are a cybersecurity expert.

Analyze this vulnerability.

Type:
{finding.get('issue')}

Severity:
{finding.get('severity')}

Code Context:
File: {finding.get('file')}
Line: {finding.get('line')}

Return:
1. Simple explanation
2. Why dangerous
3. Fix suggestion
4. Secure code example

Keep response concise and beginner-friendly.

Return JSON only.
Format:
{{
  "explanation": "...",
  "danger": "...",
  "fix": "...",
  "secure_example": "..."
}}
"""
    try:
        client = _get_client()
        model = _get_model()
        completion = client.chat.completions.create(
            model=model,
            messages=[{"role": "user", "content": prompt}],
            temperature=0.2,
            top_p=0.95,
            max_tokens=16384,
            extra_body={"chat_template_kwargs": {"enable_thinking": True}},
            stream=True,
        )

        content_chunks = []
        for chunk in completion:
            if not chunk.choices:
                continue
            if chunk.choices[0].delta.content is not None:
                content_chunks.append(chunk.choices[0].delta.content)

        response_text = "".join(content_chunks).strip()
        response_text = re.sub(r"^```(?:json)?\s*", "", response_text)
        response_text = re.sub(r"\s*```$", "", response_text)

        return json.loads(response_text.strip())
    except Exception as e:
        print(f"AI Service Error: {e}")
        return {
            "explanation": "AI explanation unavailable.",
            "danger": "",
            "fix": "",
            "secure_example": "",
        }


def chat_with_ai(messages: list, system_context: str = "") -> str:
    """
    Handles a conversation with BugShield-AI using the configured OpenAI-compatible LLM endpoint.
    Falls back cleanly to built-in security guidance when the remote network times out or is blocked.
    """
    last_user_msg = next(
        (m.get("content", "") for m in reversed(messages) if m.get("role") == "user"),
        "",
    )

    if not _get_api_key():
        return _offline_security_reply(last_user_msg, system_context, reason="NVIDIA_API_KEY not configured")

    system_prompt = (
        "You are BugShield-AI, a highly specialized cybersecurity assistant. "
        "You ONLY answer questions related to vulnerabilities, secure coding, risk analysis, and fixes. "
        "If the user asks about anything else, politely decline and steer the conversation back to security.\n\n"
        f"{system_context}"
    )
    api_messages = [{"role": "system", "content": system_prompt.strip()}] + messages

    try:
        client = _get_client()
        model = _get_model()
        completion = client.chat.completions.create(
            model=model,
            messages=api_messages,
            temperature=1,
            top_p=0.95,
            max_tokens=16384,
            extra_body={"chat_template_kwargs": {"enable_thinking": True}},
            stream=True,
        )

        content_chunks = []
        for chunk in completion:
            if not chunk.choices:
                continue
            if chunk.choices[0].delta.content is not None:
                content_chunks.append(chunk.choices[0].delta.content)

        reply = "".join(content_chunks).strip()
        return reply or _offline_security_reply(last_user_msg, system_context, reason="empty model response")
    except Exception as e:
        err_str = str(e)
        print(f"AI Chat Error: {err_str}")
        if "429" in err_str or "Quota exceeded" in err_str or "ResourceExhausted" in err_str:
            return _offline_security_reply(last_user_msg, system_context, reason="API rate limit reached")
        if "401" in err_str or "403" in err_str or "API_KEY_INVALID" in err_str:
            return _offline_security_reply(last_user_msg, system_context, reason="invalid API key")
        if "timed out" in err_str.lower() or "timeout" in err_str.lower() or "connect" in err_str.lower():
            return _offline_security_reply(last_user_msg, system_context, reason="remote AI host timed out")
        return _offline_security_reply(last_user_msg, system_context, reason="remote AI unreachable")
