# Chapter 15. Checks the crew against a fixed list of questions, before a new version goes live.
#
#   python evals/run_evals.py              run every case and print a table
#   python evals/run_evals.py --gate       the same, and exit with an error if the crew isn't good enough
#
# Two kinds of check:
#   rules  things that must (or must not) be in the answer. Cheap, and the same every time.
#   judge  a model reads each plan and gives it a score from 1 to 5. With MODEL=pretend, the "judge"
#          is a simple scoring rule, so the result is the same every time. With MODEL=claude, Claude is the judge.

import json
import os
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
os.environ.setdefault("LOG_RUNS", "off")
os.environ.setdefault("PRETEND_DELAY", "0")

from crew import brain  # noqa: E402
from crew.agents import VERSION, run_crew  # noqa: E402

PASS_RATE = float(os.environ.get("EVAL_PASS_RATE", "1.0"))    # every rule check must pass
MIN_SCORE = float(os.environ.get("EVAL_MIN_SCORE", "4.0"))    # the judge's average must be at least this
MAX_COST_USD = float(os.environ.get("EVAL_MAX_COST_USD", "0.02"))  # for each case


def run(message):
    done = None
    for event in run_crew(message):
        if event["type"] == "done":
            done = event
    return done


def check_rules(case, done):
    problems = []
    answer = done["plan"] or ""
    for text in case.get("must_include", []):
        if text not in answer:
            problems.append(f"missing '{text}'")
    for text in case.get("must_not_include", []):
        if text in answer:
            problems.append(f"contains '{text}'")
    if bool(done["stopped"]) != case.get("expect_stopped", False):
        problems.append("stopped" if done["stopped"] else "should have stopped")
    if bool(done["needs_approval"]) != case.get("expect_approval", False):
        problems.append("asked for approval" if done["needs_approval"] else "didn't ask for approval")
    if done["cost_usd"] > MAX_COST_USD:
        problems.append(f"cost ${done['cost_usd']:.4f}")
    return problems


JUDGE_RULES = """Score this trip plan from 1 to 5.
5: names a flight, a hotel and something to do on each day. 4: one of those is missing.
3: two are missing. 1 or 2: not a usable trip plan.
Reply with JSON only: {"score": <1-5>, "reason": "<one short sentence>"}"""


def judge(case, done):
    plan = done["plan"] or ""
    if not plan or done["stopped"] or "Where would you like" in plan:
        return None  # nothing to judge: the rules already checked these
    if brain.MODEL == "claude":
        # A different, cheaper model is the judge, so the crew isn't marking its own homework.
        schema = {"type": "object", "additionalProperties": False, "required": ["score", "reason"],
                  "properties": {"score": {"type": "integer"}, "reason": {"type": "string"}}}
        resp = brain.claude().beta.messages.create(
            model=os.environ.get("JUDGE_MODEL", "claude-sonnet-5-5"), max_tokens=2000, **brain.FALLBACK,
            output_config={"effort": "low", "format": {"type": "json_schema", "schema": schema}}, system=JUDGE_RULES,
            messages=[{"role": "user", "content": f"The user asked: {case['message']}\n\nThe plan:\n{plan}"}])
        if resp.stop_reason == "refusal":
            return 1
        return json.loads(next(b.text for b in resp.content if b.type == "text"))["score"]
    # The pretend judge counts the same three things the rules above describe.
    has = [" with " in plan and "Fly" in plan, "Stay at" in plan, "Day 1" in plan]
    return 5 - has.count(False)


def main():
    cases = [json.loads(line) for line in Path(__file__).with_name("cases.jsonl").read_text().splitlines() if line.strip()]
    print(f"Crew {VERSION}, model {brain.model_name()}, writer style {os.environ.get('WRITER_STYLE', 'full')}\n")
    print(f"{'case':32} {'rules':6} {'judge':6} notes")
    passed, scores = 0, []
    for case in cases:
        done = run(case["message"])
        problems = check_rules(case, done)
        score = judge(case, done)
        passed += not problems
        if score is not None:
            scores.append(score)
        print(f"{case['name']:32} {'pass' if not problems else 'FAIL':6} {score if score is not None else '-':<6} {'; '.join(problems)}")

    rate = passed / len(cases)
    average = sum(scores) / len(scores) if scores else 0
    print(f"\nRules: {passed} of {len(cases)} passed ({rate:.0%}). Judge: average {average:.1f} out of 5.")
    good = rate >= PASS_RATE and average >= MIN_SCORE
    print("Good enough to ship." if good else f"Not good enough. Needs {PASS_RATE:.0%} of rules and an average of {MIN_SCORE}.")
    if "--gate" in sys.argv and not good:
        sys.exit(1)


if __name__ == "__main__":
    main()
