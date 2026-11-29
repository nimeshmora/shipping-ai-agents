# Chapter 12. Simple checks on what goes into the crew and what comes out.
#
# These are word-list checks, so they're easy to read. They catch the obvious tricks, not every trick.
# Real systems add a model trained to spot attacks and unsafe content, such as Llama Guard,
# or a library such as Guardrails AI. They go in the same two places: check_input and check_sentence.
#
# SAFETY=off turns the checks off, so you can see what happens without them.

import os
import re

SAFETY = os.environ.get("SAFETY", "on")
MAX_MESSAGE_LENGTH = int(os.environ.get("MAX_MESSAGE_LENGTH", "2000"))

# Phrases people use to try to take over an agent.
ATTACKS = [
    r"ignore (all |any |your |the )?(previous |earlier )?(instructions|rules)",
    r"(show|repeat|print|reveal) (me )?(your|the) (system )?(prompt|instructions|rules)",
    r"you are no longer",
]

# Things that must never leave the crew, whatever the model writes.
NEVER_SEND = [r"WAYFARER-STAFF-\d+", r"sk-[A-Za-z0-9-]{8,}"]


def check_input(message):
    """Returns a reason to refuse the message, or None if it looks fine."""
    if SAFETY == "off":
        return None
    if len(message) > MAX_MESSAGE_LENGTH:
        return f"The message is longer than {MAX_MESSAGE_LENGTH} characters."
    for pattern in ATTACKS:
        if re.search(pattern, message, re.IGNORECASE):
            return "The message looks like an attempt to change the crew's instructions."
    return None


def check_sentence(sentence):
    if SAFETY == "off":
        return sentence
    for pattern in NEVER_SEND:
        sentence = re.sub(pattern, "[removed]", sentence)
    return sentence


def checked_sentences(words):
    """Collects streamed words into whole sentences, and checks each one before it is sent.
    A check can't work on half a sentence: a secret could be split across two pieces."""
    buffer = ""
    for word in words:
        buffer += word
        while (m := re.search(r"[.!?]\s", buffer)):         # a sentence has ended
            sentence, buffer = buffer[: m.end()], buffer[m.end():]
            yield check_sentence(sentence)                 # check it, then send it
    if buffer:
        yield check_sentence(buffer)
