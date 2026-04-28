#!/usr/bin/env python3
import os
import sys
import requests
import anthropic
from datetime import datetime, timezone, timedelta


def get_earnings_report() -> str:
    client = anthropic.Anthropic()
    jst = timezone(timedelta(hours=9))
    today_jst = datetime.now(jst).strftime("%Y年%m月%d日")
    today_en = datetime.now(timezone.utc).strftime("%B %d, %Y")
    user_message = {
        "role": "user",
        "content": (
            f"今日（{today_jst} / {today_en}）に発表された米国株（外国株）の決算情報を調べてください。\n\n"
            "好決算（EPS・売上高ともに予想超え）の銘柄を以下のMarkdown形式でまとめてください：\n\n"
            "## 本日の好決算銘柄\n"
            "（表形式：銘柄名 | ティッカー | EPS実績 vs 予想 | 売上実績 vs 予想 | 株価反応 | ポイント）\n\n"
            "## 注意銘柄（好決算でも株価が下落したもの）\n\n"
            "## 今後の注目決算\n\n"
            "日本語で回答してください。"
        ),
    }
    messages = [user_message]
    for attempt in range(5):
        response = client.messages.create(
            model="claude-sonnet-4-6",
            max_tokens=4096,
            tools=[{"type": "web_search_20260209", "name": "web_search"}],
            messages=messages,
        )
        if response.stop_reason == "end_turn":
            return "".join(block.text for block in response.content if block.type == "text")
        if response.stop_reason == "pause_turn":
            messages = [user_message, {"role": "assistant", "content": response.content}]
            continue
        print(f"Unexpected stop_reason: {response.stop_reason}", file=sys.stderr)
        break
    return "⚠️ レポートの生成に失敗しました。"


def create_github_issue(report: str) -> str:
    token = os.environ["GITHUB_TOKEN"]
    repo = os.environ["GITHUB_REPOSITORY"]
    jst = timezone(timedelta(hours=9))
    today = datetime.now(jst).strftime("%Y年%m月%d日")
    body = (
        f"{report}\n\n"
        "---\n"
        "> *自動生成レポート（Claude `claude-sonnet-4-6` + Web検索）*\n"
        "> *投資判断は必ずご自身でご確認ください。*\n"
    )
    response = requests.post(
        f"https://api.github.com/repos/{repo}/issues",
        headers={
            "Authorization": f"Bearer {token}",
            "Accept": "application/vnd.github.v3+json",
            "X-GitHub-Api-Version": "2022-11-28",
        },
        json={"title": f"📊 外国株好決算レポート（{today}）", "body": body},
        timeout=30,
    )
    response.raise_for_status()
    return response.json()["html_url"]


def main() -> None:
    print("外国株好決算レポートを生成中...")
    report = get_earnings_report()
    print("GitHub Issueを作成中...")
    url = create_github_issue(report)
    print(f"完了: {url}")


if __name__ == "__main__":
    main()
