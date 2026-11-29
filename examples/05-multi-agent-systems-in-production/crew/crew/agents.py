# Chapter 1. The crew: three agents that plan a trip together.
#
#   Botley (the lead)  reads the message and decides what the crew must do.
#   The finder         uses tools to find flights and hotels, one step at a time.
#   The writer         turns what the finder found into a trip plan, a few words at a time.
#
# run_crew() doesn't return one answer at the end. It yields small "events" as the work happens,
# so the command line, the API and the background worker can all show progress.

import json
import os
import time

from . import brain, safety, tools
from .tracing import span

VERSION = os.environ.get("CREW_VERSION", "1.0")

# Chapter 13. Limits that stop a crew that won't stop.
MAX_STEPS = int(os.environ.get("MAX_STEPS", "8"))              # finder steps for one request
MAX_COST_USD = float(os.environ.get("MAX_COST_USD", "0.50"))   # model spend for one request
MAX_SECONDS = float(os.environ.get("MAX_SECONDS", "120"))      # time for one request

# Chapter 14. LOG_RUNS=off stops the one-line JSON log of each request (run.py turns it off).
LOG_RUNS = os.environ.get("LOG_RUNS", "on")

# Chapter 15. Version 2 writes shorter plans.
WRITER_STYLE = os.environ.get("WRITER_STYLE", "full")


def run_crew(message, history=()):
    started = time.monotonic()
    usage = brain.Usage()
    history = list(history)

    with span("crew", "agent", {"message": message}) as trace:

        # Chapter 12. Check the message before any agent sees it.
        problem = safety.check_input(message)
        if problem:
            yield {"type": "stopped", "reason": problem}
            yield finish(trace, "", usage, 0, started, stopped=problem)
            return

        # 1. Botley, the lead, decides what to do.
        with span("botley", "generation", {"message": message}, usage) as s:
            brief = brain.think_lead(message, history, usage)
            s.update(output=brief)
        if not brief.get("city"):
            text = "Where would you like to go?"
            yield {"type": "text", "text": text}
            yield finish(trace, text, usage, 0, started)
            return
        yield {"type": "step", "agent": "botley",
               "text": f"Trip to {brief['city']}, {brief['days']} days. Jobs for the crew: {', '.join(brief['tasks'])}."}

        # 2. The finder uses tools until it has what the writer needs.
        results, finder_messages, steps = [], [], 0
        findings = {}
        while True:
            # Chapter 13. Check the limits before every step, not after.
            stop = over_a_limit(steps, usage, started)
            if stop:
                yield {"type": "stopped", "reason": stop}
                yield finish(trace, "", usage, steps, started, stopped=stop)
                return
            steps += 1
            with span(f"finder step {steps}", "generation", {"brief": brief}, usage) as s:
                reply = brain.think_finder(brief, results, usage, finder_messages)
                s.update(output={"text": reply.text, "tool": reply.tool, "input": reply.tool_input})
            if not reply.tool:
                break

            if reply.tool in tools.NEEDS_APPROVAL:
                # Chapter 13. Don't spend money without a person saying yes.
                result = {"status": "waiting for a person to approve"}
                findings["needs_approval"] = {"tool": reply.tool, "input": reply.tool_input}
                yield {"type": "needs_approval", "tool": reply.tool, "input": reply.tool_input}
            else:
                with span(reply.tool, "tool", reply.tool_input) as s:
                    result = tools.TOOLS[reply.tool](**reply.tool_input)
                    s.update(output=result)
                if reply.tool == "search_flights" and result:
                    findings["flight"] = result[0]
                if reply.tool == "search_hotels" and result:
                    findings["hotel"] = result[0]
                yield {"type": "tool", "agent": "finder", "tool": reply.tool, "input": reply.tool_input,
                       "found": len(result) if isinstance(result, list) else 1}
            results.append({"tool": reply.tool, "input": reply.tool_input, "result": result})
            if brain.MODEL == "claude":
                finder_messages.append({"role": "user", "content": [
                    {"type": "tool_result", "tool_use_id": reply.tool_id, "content": json.dumps(result)}]})

        # 3. The writer writes the plan. Each sentence is checked before it is sent (Chapter 12).
        plan = ""
        with span("writer", "generation", {"findings": findings}, usage) as s:
            for sentence in safety.checked_sentences(brain.think_writer(brief, findings, message, WRITER_STYLE, usage)):
                plan += sentence
                yield {"type": "text", "text": sentence}
            s.update(output=plan)
        if "needs_approval" in findings:
            note = "I've asked a person to approve the booking. "
            plan += note
            yield {"type": "text", "text": note}

        yield finish(trace, plan.strip(), usage, steps, started, findings=findings)


def over_a_limit(steps, usage, started):
    if steps >= MAX_STEPS:
        return f"The finder took {steps} steps, and the limit is {MAX_STEPS}."
    if usage.cost() >= MAX_COST_USD:
        return f"This request has cost ${usage.cost():.4f}, and the limit is ${MAX_COST_USD:.2f}."
    if time.monotonic() - started >= MAX_SECONDS:
        return f"This request has run for {time.monotonic() - started:.1f} seconds, and the limit is {MAX_SECONDS:g}."
    return None


def finish(trace, plan, usage, steps, started, stopped=None, findings=None):
    done = {
        "type": "done",
        "plan": plan,
        "crew_version": VERSION,
        "model": brain.model_name(),
        "steps": steps,
        "tokens_in": usage.tokens_in,
        "tokens_out": usage.tokens_out,
        "cost_usd": usage.cost(),
        "seconds": round(time.monotonic() - started, 2),
        "stopped": stopped,
        "needs_approval": (findings or {}).get("needs_approval"),
    }
    trace.update(output=done)
    # Chapter 14. One line of JSON for every request. Log tools like CloudWatch can search and count these.
    if LOG_RUNS == "on":
        print(json.dumps({"event": "crew_run", **{k: v for k, v in done.items() if k not in ("type", "plan", "needs_approval")}}), flush=True)
    return done
