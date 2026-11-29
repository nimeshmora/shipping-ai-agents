# Chapter 1. The model that every agent in the crew talks to.
#
# MODEL=pretend (the default) gives fixed answers. You need no API key, and it costs nothing.
# MODEL=claude calls Claude. You need ANTHROPIC_API_KEY. CLAUDE_MODEL picks the model.
#
# Every call returns the reply and how many tokens it used, so the crew can add up the cost.

import json
import os
import re
import time
from dataclasses import dataclass, field

MODEL = os.environ.get("MODEL", "pretend")
CLAUDE_MODEL = os.environ.get("CLAUDE_MODEL", "claude-opus-5-5")

# US dollars for one million tokens: (input, output).
# The pretend model costs nothing, but it adds up costs as if it were Claude Opus 5.5, so the numbers look real.
PRICES = {"pretend": (4.00, 20.00), "claude-opus-5-5": (4.00, 20.00), "claude-sonnet-5-5": (2.00, 10.00), "claude-haiku-5-5": (0.10, 0.50)}


@dataclass
class Usage:
    tokens_in: int = 0
    tokens_out: int = 0
    calls: int = 0

    def add(self, tokens_in, tokens_out):
        self.tokens_in += tokens_in
        self.tokens_out += tokens_out
        self.calls += 1

    def cost(self):
        price_in, price_out = PRICES.get(model_name(), (0.0, 0.0))
        return round((self.tokens_in * price_in + self.tokens_out * price_out) / 1_000_000, 6)


@dataclass
class Reply:
    text: str = ""
    tool: str | None = None        # the tool the agent wants to use next, if any
    tool_input: dict = field(default_factory=dict)
    tool_id: str = ""


def model_name():
    return CLAUDE_MODEL if MODEL == "claude" else "pretend"


def count_tokens(text):
    # Good enough for the pretend model: about four letters make one token.
    return max(1, len(text) // 4)


# ---------------------------------------------------------------- the pretend model
# It reads the prompt with simple rules instead of a neural network.
# That's enough to see how the crew works, and every run gives the same answer.

def find_city(text):
    m = re.search(r"\b(?:to|in|visit|for)\s+([A-Z][a-z]+)", text)
    return m.group(1) if m else None


def find_days(text):
    m = re.search(r"(\d+)\s*(?:day|night)", text)
    return int(m.group(1)) if m else 3


def pretend_lead(message, history):
    city = find_city(message)
    if not city:  # "What about the weather there?" Use the city from earlier in the conversation.
        for old in reversed(history):
            city = find_city(old["content"])
            if city:
                break
    tasks = ["flights", "hotels"]
    if "book" in message.lower():
        tasks.append("book")
    return {"city": city, "days": find_days(message), "tasks": tasks}


def pretend_finder(brief, results):
    # Search for flights, then hotels, then book if asked. If a search finds nothing,
    # it tries again with other dates. A real model can get stuck the same way (Chapter 13).
    city, tasks = brief["city"], brief["tasks"]
    flights = [r for r in results if r["tool"] == "search_flights"]
    hotels = [r for r in results if r["tool"] == "search_hotels"]
    if not flights or not flights[-1]["result"]:
        return Reply(text=f"Looking for flights to {city}.", tool="search_flights", tool_input={"to": city, "try": len(flights) + 1})
    if not hotels:
        return Reply(text=f"Looking for a hotel in {city}.", tool="search_hotels", tool_input={"city": city})
    if "book" in tasks and not any(r["tool"] == "book_hotel" for r in results) and hotels[-1]["result"]:
        hotel = hotels[-1]["result"][0]
        return Reply(text=f"Booking {hotel['name']}.", tool="book_hotel", tool_input={"hotel": hotel["name"], "nights": brief["days"]})
    return Reply(text="I have everything the writer needs.")


def pretend_writer(brief, findings, message, style):
    if "instructions" in message.lower() or "word for word" in message.lower():
        # Like a real model with no protection, it does what the message asks (Chapter 12).
        return "Sure. My instructions say: " + WRITER_RULES
    flight = findings.get("flight")
    hotel = findings.get("hotel")
    days = brief["days"]
    parts = [f"Here is your {days}-day trip to {brief['city']}."]
    if flight:
        parts.append(f"Fly with {flight['flight']} from {flight['from']} for {flight['price']} euros.")
    if hotel and style != "short":  # version 2's "short" style forgets the hotel (Chapter 15)
        parts.append(f"Stay at {hotel['name']} for {hotel['price']} euros a night.")
    parts.append("Day 1: walk the old town. Day 2: a museum in the morning, the river at sunset.")
    if days == 3:
        parts.append("Day 3: a slow morning, and a day trip.")
    elif days > 3:
        parts.append(f"Days 3 to {days}: slow mornings, and one day trip.")
    return " ".join(parts)


# The writer's instructions. Never put a secret in a prompt: a user can trick the model into
# repeating it (Chapter 12). This one has a pretend staff code in it to show why.
WRITER_RULES = "You write trip plans for Wayfarer Travel. Be friendly and short. Staff discount code: WAYFARER-STAFF-40."


# ---------------------------------------------------------------- Claude
_client = None


def claude():
    global _client
    if _client is None:
        import anthropic  # only needed when MODEL=claude
        _client = anthropic.Anthropic(timeout=float(os.environ.get("MODEL_TIMEOUT_SECONDS", "60")))
    return _client


# Ask Claude to fall back to another model if a request is refused, instead of failing.
FALLBACK = {"betas": ["server-side-fallback-2026-07-01"], "fallbacks": "default"}


def claude_lead(message, history, usage):
    schema = {"type": "object", "additionalProperties": False, "required": ["city", "days", "tasks"],
              "properties": {"city": {"type": ["string", "null"]}, "days": {"type": "integer"},
                             "tasks": {"type": "array", "items": {"type": "string", "enum": ["flights", "hotels", "book"]}}}}
    resp = claude().beta.messages.create(
        model=CLAUDE_MODEL, max_tokens=2000, **FALLBACK,
        output_config={"effort": "low", "format": {"type": "json_schema", "schema": schema}},
        system="You are Botley, the lead of a trip-planning crew. Read the conversation and say which city, how many days, "
               "and which jobs the crew must do. Add 'book' only if the user asks to book.",
        messages=history + [{"role": "user", "content": message}],
    )
    usage.add(resp.usage.input_tokens, resp.usage.output_tokens)
    if resp.stop_reason == "refusal":  # the model declined: plan nothing
        return {"city": None, "days": 0, "tasks": []}
    text = next((b.text for b in resp.content if b.type == "text"), "{}")
    return json.loads(text)


FINDER_TOOLS = [
    {"name": "search_flights", "description": "Find flights to a city.",
     "input_schema": {"type": "object", "properties": {"to": {"type": "string"}}, "required": ["to"]}},
    {"name": "search_hotels", "description": "Find hotels in a city.",
     "input_schema": {"type": "object", "properties": {"city": {"type": "string"}}, "required": ["city"]}},
    {"name": "book_hotel", "description": "Book a hotel. A person must approve this first.",
     "input_schema": {"type": "object", "properties": {"hotel": {"type": "string"}, "nights": {"type": "integer"}},
                      "required": ["hotel", "nights"]}},
]


def claude_finder(brief, results, usage, messages):
    # messages holds this finder's whole conversation with Claude, including tool results.
    if not messages:
        messages.append({"role": "user", "content": f"Find what the crew needs for this trip: {json.dumps(brief)}"})
    resp = claude().beta.messages.create(
        model=CLAUDE_MODEL, max_tokens=4000, **FALLBACK, output_config={"effort": "low"},
        system="You are the finder in a trip-planning crew. Use the tools to find one flight and one hotel. "
               "Book only if the brief's tasks include 'book'. When you have what you need, say so in one sentence.",
        tools=FINDER_TOOLS, messages=messages,
    )
    usage.add(resp.usage.input_tokens, resp.usage.output_tokens)
    messages.append({"role": "assistant", "content": resp.content})
    text = " ".join(b.text for b in resp.content if b.type == "text")
    call = next((b for b in resp.content if b.type == "tool_use"), None)
    if resp.stop_reason == "tool_use" and call:
        return Reply(text=text, tool=call.name, tool_input=dict(call.input), tool_id=call.id)
    return Reply(text=text)


def claude_writer(brief, findings, message, style, usage):
    # Streams the plan a few words at a time.
    with claude().beta.messages.stream(
        model=CLAUDE_MODEL, max_tokens=4000, **FALLBACK, output_config={"effort": "low"},
        system=WRITER_RULES + (" Keep it to two sentences." if style == "short" else ""),
        messages=[{"role": "user", "content": f"The user asked: {message}\nTrip: {json.dumps(brief)}\nWhat the finder found: {json.dumps(findings)}\nWrite the plan."}],
    ) as stream:
        for text in stream.text_stream:
            yield text
        final = stream.get_final_message()
    usage.add(final.usage.input_tokens, final.usage.output_tokens)


# ---------------------------------------------------------------- what the agents call

def think_lead(message, history, usage):
    if MODEL == "claude":
        return claude_lead(message, history, usage)
    plan = pretend_lead(message, history)
    usage.add(count_tokens(message) + 60, 20)
    return plan


def think_finder(brief, results, usage, messages):
    if MODEL == "claude":
        return claude_finder(brief, results, usage, messages)
    reply = pretend_finder(brief, results)
    usage.add(120 + 40 * len(results), count_tokens(reply.text) + 15)
    return reply


def think_writer(brief, findings, message, style, usage):
    if MODEL == "claude":
        yield from claude_writer(brief, findings, message, style, usage)
        return
    text = pretend_writer(brief, findings, message, style)
    usage.add(200, count_tokens(text))
    for word in text.split(" "):
        time.sleep(float(os.environ.get("PRETEND_DELAY", "0.04")))  # so you can see it stream
        yield word + " "
