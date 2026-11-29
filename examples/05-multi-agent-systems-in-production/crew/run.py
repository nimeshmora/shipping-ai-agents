# Chapter 1. Run the crew once, from the command line.
#
#   python run.py "Plan 3 days in Lisbon"
#
# It prints each step as it happens, then the plan, then what it cost.

import os
import sys

os.environ.setdefault("LOG_RUNS", "off")  # the server logs each request; here you can see it all anyway

from crew import tracing
from crew.agents import run_crew


def main():
    if len(sys.argv) < 2:
        print('Usage: python run.py "Plan 3 days in Lisbon"')
        sys.exit(1)
    message = " ".join(sys.argv[1:])

    for event in run_crew(message):
        kind = event["type"]
        if kind == "step":
            print(f"[{event['agent']}] {event['text']}")
        elif kind == "tool":
            print(f"[{event['agent']}] used {event['tool']} {event['input']}: found {event['found']}")
        elif kind == "needs_approval":
            print(f"[finder] wants to use {event['tool']} {event['input']}: waiting for a person")
        elif kind == "stopped":
            print(f"[stopped] {event['reason']}")
        elif kind == "text":
            print(event["text"], end="", flush=True)
        elif kind == "done":
            print(f"\n\n({event['steps']} finder steps, {event['tokens_in']} tokens in, "
                  f"{event['tokens_out']} out, ${event['cost_usd']:.4f}, {event['seconds']} s)")
    tracing.flush()


if __name__ == "__main__":
    main()
