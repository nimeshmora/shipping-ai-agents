#!/usr/bin/env python3
"""Write N made-up company handbooks (default 24), about 5,000 tokens each, into handbooks/.
Every handbook is different text, so a model can't reuse one handbook's cache for another."""
import os, random

COMPANIES = ["Blue Heron Freight", "Lotus Bakery Group", "Kelani Solar", "Mountain Pass Telecom",
             "Redwood Clinics", "Harbour Line Ferries", "Copperleaf Software", "Sapphire Tea Estates"]
TOPICS = ["annual leave", "sick leave", "parental leave", "remote work", "travel claims", "laptop refresh",
          "training budget", "night shift pay", "overtime", "probation", "notice period", "medical cover",
          "fuel allowance", "meal allowance", "conference travel", "home office budget", "phone allowance",
          "relocation support", "study leave", "volunteer days", "bonus review", "performance review",
          "security badges", "visitor policy", "data backups", "password changes", "incident reports",
          "expense approval", "client gifts", "uniforms"]
ROLES = ["engineers", "drivers", "nurses", "bakers", "support agents", "managers", "interns",
         "technicians", "sales staff", "warehouse staff", "analysts", "pilots"]
TEMPLATES = [
    "At {c}, {r} get {n} days of {t} each year, and unused days can roll over for {m} months.",
    "The {t} rule at {c} says {r} must ask their team lead at least {n} days before, and the answer comes within {m} working days.",
    "For {t}, {c} pays {r} up to {n}00 dollars a year, with receipts sent to finance within {m} weeks.",
    "If {r} at {c} need an exception to the {t} rule, they write to the people team, who reply within {n} days and keep the record for {m} years.",
    "New {r} at {c} can use {t} only after {n} months of service, and the limit doubles after {m} years.",
    "Floor {n} of the {c} head office handles {t} questions for {r}, open from {m} in the morning.",
    "In {y}, {c} changed the {t} policy for {r} from {m} days to {n} days after a staff survey.",
    "Managers at {c} review {t} requests from {r} every {n} weeks, and at most {m} people can be away at once.",
]

def handbook(i):
    rnd = random.Random(1000 + i)
    c = COMPANIES[i % 8] + ("" if i < 8 else f" branch {i // 8 + 1}")
    lines = [f"{c} staff handbook, edition {rnd.randint(3, 19)}.",
             f"This handbook is the only source of truth for {c} policies. Answer from it exactly."]
    sec = 0
    while sum(len(l.split()) for l in lines) < 3700:
        sec += 1
        t = rnd.choice(TOPICS)
        lines.append(f"\nSection {sec}: {t.title()}")
        for _ in range(rnd.randint(4, 7)):
            lines.append(rnd.choice(TEMPLATES).format(c=c, r=rnd.choice(ROLES), t=rnd.choice(TOPICS),
                         n=rnd.randint(2, 40), m=rnd.randint(2, 12), y=rnd.randint(2009, 2026)))
    return "\n".join(lines)

if __name__ == "__main__":
    import sys
    n = int(sys.argv[1]) if len(sys.argv) > 1 else 24
    os.makedirs("handbooks", exist_ok=True)
    for i in range(n):
        text = handbook(i)
        open(f"handbooks/{i}.txt", "w").write(text)
        print(i, text.splitlines()[0], len(text.split()), "words")
