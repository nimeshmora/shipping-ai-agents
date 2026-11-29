# Chapter 14. Sends a trace of every crew run to Langfuse, if you've set it up.
#
# Set LANGFUSE_PUBLIC_KEY, LANGFUSE_SECRET_KEY and LANGFUSE_BASE_URL to turn it on.
# Without them, span() does nothing, and the crew works the same.
#
# A trace is the whole story of one request. Each span is one part of it:
# one agent's turn, one model call or one tool call.

import os
from contextlib import contextmanager

from . import brain

ON = bool(os.environ.get("LANGFUSE_PUBLIC_KEY") and os.environ.get("LANGFUSE_SECRET_KEY"))
_langfuse = None


def langfuse():
    global _langfuse
    if _langfuse is None:
        from langfuse import get_client  # reads the three LANGFUSE_ settings
        _langfuse = get_client()
    return _langfuse


class _Nothing:
    def update(self, **_):
        pass


@contextmanager
def span(name, kind, input=None, usage=None):
    """kind is "agent", "generation" (a model call) or "tool".
    For a generation, pass the request's brain.Usage, and the span records the tokens and cost of this call."""
    if not ON:
        yield _Nothing()
        return
    extra = {"model": brain.model_name()} if kind == "generation" else {}
    before = (usage.tokens_in, usage.tokens_out) if usage else None
    with langfuse().start_as_current_observation(name=name, as_type=kind, input=input, **extra) as s:
        yield s
        if usage:
            record_usage(s, usage.tokens_in - before[0], usage.tokens_out - before[1])


def flush():
    # Traces are sent in the background. Call this before a short program exits.
    if ON:
        langfuse().flush()


def record_usage(observation, tokens_in, tokens_out):
    price_in, price_out = brain.PRICES.get(brain.model_name(), (0.0, 0.0))
    observation.update(usage_details={"input": tokens_in, "output": tokens_out},
                       cost_details={"input": tokens_in * price_in / 1e6, "output": tokens_out * price_out / 1e6})
