from collections.abc import Callable
from concurrent.futures import ThreadPoolExecutor, as_completed

from services.ai_service import analyze_vulnerability


def _enrich_single(finding: dict) -> dict:
    try:
        ai_data = analyze_vulnerability(finding)
        if ai_data:
            explanation = ai_data.get("explanation")
            if explanation and explanation != "AI explanation unavailable.":
                finding["explanation"] = explanation

            danger = ai_data.get("danger", "")
            fix = ai_data.get("fix", "")
            if danger and fix:
                finding["recommendation"] = f"**Why it's dangerous:**\n{danger}\n\n**How to fix:**\n{fix}"
            elif fix:
                finding["recommendation"] = fix
            elif danger:
                finding["recommendation"] = f"**Why it's dangerous:**\n{danger}"

            if ai_data.get("secure_example"):
                finding["secure_example"] = ai_data["secure_example"]
    except Exception as exc:
        print(f"AI enrichment skipped for finding {finding.get('issue')}: {exc}")
    return finding


def enrich_findings(
    findings: list[dict],
    progress_callback: Callable[[int, int, dict], None] | None = None,
) -> list[dict]:
    """
    Takes raw findings from the scanner and enriches them concurrently
    with AI-generated explanations and secure examples.
    """
    if not findings:
        return []

    total = len(findings)
    results: list[dict | None] = [None] * total
    completed = 0

    with ThreadPoolExecutor(max_workers=min(4, total)) as executor:
        future_to_idx = {
            executor.submit(_enrich_single, dict(finding)): idx
            for idx, finding in enumerate(findings)
        }
        for future in as_completed(future_to_idx):
            idx = future_to_idx[future]
            enriched = future.result()
            results[idx] = enriched
            completed += 1
            if progress_callback:
                progress_callback(completed, total, enriched)

    return [r for r in results if r is not None]
